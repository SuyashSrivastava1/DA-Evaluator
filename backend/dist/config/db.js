import { Pool } from 'pg';
import crypto from 'crypto';
import { config } from './env.js';
export const pool = new Pool({
    connectionString: config.databaseUrl,
    ssl: config.databaseUrl.includes('supabase.co') || config.databaseUrl.includes('rds.amazonaws.com')
        ? { rejectUnauthorized: false }
        : undefined,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 3000,
});
pool.on('error', (err) => {
    console.error('[DB] Unexpected error on idle client:', err.message);
});
let isPgConnected = false;
const memStore = {
    users: new Map(),
    classes: new Map(),
    enrollments: new Map(),
    assignments: new Map(),
};
function executeInMemoryQuery(text, params = []) {
    const norm = text.replace(/\s+/g, ' ').trim();
    // 1. SELECT NOW()
    if (norm.toUpperCase().startsWith('SELECT NOW()')) {
        return {
            rows: [{ now: new Date().toISOString() }],
            command: 'SELECT',
            rowCount: 1,
            oid: 0,
            fields: [],
        };
    }
    // 2. SELECT users WHERE user_id = $1
    if (norm.includes('FROM users WHERE user_id = $1')) {
        const uid = params[0];
        const user = memStore.users.get(uid);
        return {
            rows: user ? [{ ...user }] : [],
            command: 'SELECT',
            rowCount: user ? 1 : 0,
            oid: 0,
            fields: [],
        };
    }
    // 3. INSERT INTO users
    if (norm.startsWith('INSERT INTO users')) {
        const [user_id, email, full_name, role, registration_number] = params;
        const user = {
            user_id,
            email,
            full_name: full_name || null,
            role,
            registration_number: registration_number || null,
            created_at: new Date(),
        };
        memStore.users.set(user_id, user);
        return {
            rows: [{ ...user }],
            command: 'INSERT',
            rowCount: 1,
            oid: 0,
            fields: [],
        };
    }
    // 4. UPDATE users SET full_name = $1 WHERE user_id = $2
    if (norm.includes('UPDATE users SET full_name = $1 WHERE user_id = $2')) {
        const [full_name, uid] = params;
        const user = memStore.users.get(uid);
        if (user) {
            user.full_name = full_name;
        }
        return {
            rows: user ? [{ ...user }] : [],
            command: 'UPDATE',
            rowCount: user ? 1 : 0,
            oid: 0,
            fields: [],
        };
    }
    // 5. UPDATE users SET registration_number = $1 WHERE user_id = $2
    if (norm.includes('UPDATE users SET registration_number = $1 WHERE user_id = $2')) {
        const [regNo, uid] = params;
        const user = memStore.users.get(uid);
        if (user) {
            user.registration_number = regNo;
        }
        return {
            rows: user ? [{ ...user }] : [],
            command: 'UPDATE',
            rowCount: user ? 1 : 0,
            oid: 0,
            fields: [],
        };
    }
    // 6. SELECT class_id FROM classes WHERE join_code = $1
    if (norm.includes('FROM classes WHERE join_code = $1')) {
        const code = params[0]?.toUpperCase();
        const found = Array.from(memStore.classes.values()).filter((c) => c.join_code.toUpperCase() === code);
        return {
            rows: found,
            command: 'SELECT',
            rowCount: found.length,
            oid: 0,
            fields: [],
        };
    }
    // 7. INSERT INTO classes
    if (norm.startsWith('INSERT INTO classes')) {
        const [teacher_id, department, subject_code, subject_name, join_code] = params;
        const newClass = {
            class_id: crypto.randomUUID(),
            teacher_id,
            department,
            subject_code,
            subject_name,
            status: 'Active',
            join_code,
            created_at: new Date(),
        };
        memStore.classes.set(newClass.class_id, newClass);
        return {
            rows: [{ ...newClass }],
            command: 'INSERT',
            rowCount: 1,
            oid: 0,
            fields: [],
        };
    }
    // 8. SELECT classes WHERE UPPER(join_code) = $1 AND status = 'Active'
    if (norm.includes('WHERE UPPER(join_code) = $1 AND status = \'Active\'')) {
        const code = params[0]?.toUpperCase();
        const found = Array.from(memStore.classes.values()).filter((c) => c.join_code.toUpperCase() === code && c.status === 'Active');
        return {
            rows: found,
            command: 'SELECT',
            rowCount: found.length,
            oid: 0,
            fields: [],
        };
    }
    // 9. SELECT enrollment_id FROM enrollments WHERE class_id = $1 AND student_id = $2
    if (norm.includes('FROM enrollments WHERE class_id = $1 AND student_id = $2')) {
        const [class_id, student_id] = params;
        const found = Array.from(memStore.enrollments.values()).filter((e) => e.class_id === class_id && e.student_id === student_id);
        return {
            rows: found,
            command: 'SELECT',
            rowCount: found.length,
            oid: 0,
            fields: [],
        };
    }
    // 10. INSERT INTO enrollments
    if (norm.startsWith('INSERT INTO enrollments')) {
        const [class_id, student_id] = params;
        const enrollment = {
            enrollment_id: crypto.randomUUID(),
            class_id,
            student_id,
            status: 'Active',
        };
        memStore.enrollments.set(enrollment.enrollment_id, enrollment);
        return {
            rows: [{ ...enrollment }],
            command: 'INSERT',
            rowCount: 1,
            oid: 0,
            fields: [],
        };
    }
    // 11. SELECT single class by ID: WHERE c.class_id = $1
    if (norm.includes('WHERE c.class_id = $1') || norm.includes('WHERE class_id = $1')) {
        const classId = params[0];
        const c = memStore.classes.get(classId);
        if (!c) {
            return { rows: [], command: 'SELECT', rowCount: 0, oid: 0, fields: [] };
        }
        const teacher = memStore.users.get(c.teacher_id);
        const count = Array.from(memStore.enrollments.values()).filter((e) => e.class_id === c.class_id && e.status === 'Active').length;
        return {
            rows: [
                {
                    ...c,
                    teacher_name: teacher?.full_name || 'VIT Faculty',
                    teacher_email: teacher?.email || 'faculty@vit.ac.in',
                    enrolled_count: count,
                },
            ],
            command: 'SELECT',
            rowCount: 1,
            oid: 0,
            fields: [],
        };
    }
    // 12. GET enrolled students for a class: FROM enrollments e ... WHERE e.class_id = $1
    if (norm.includes('FROM enrollments e') && norm.includes('WHERE e.class_id = $1')) {
        const classId = params[0];
        const enrs = Array.from(memStore.enrollments.values()).filter((e) => e.class_id === classId && e.status === 'Active');
        const students = enrs.map((e) => {
            const u = memStore.users.get(e.student_id);
            return {
                enrollment_id: e.enrollment_id,
                user_id: e.student_id,
                email: u?.email || 'student@vitstudent.ac.in',
                full_name: u?.full_name || 'Student',
                registration_number: u?.registration_number || null,
                status: e.status,
            };
        });
        return {
            rows: students,
            command: 'SELECT',
            rowCount: students.length,
            oid: 0,
            fields: [],
        };
    }
    // 13. GET assignments for class: FROM assignments WHERE class_id = $1
    if (norm.includes('FROM assignments WHERE class_id = $1')) {
        const classId = params[0];
        const items = Array.from(memStore.assignments.values())
            .filter((a) => a.class_id === classId)
            .sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
        return {
            rows: items,
            command: 'SELECT',
            rowCount: items.length,
            oid: 0,
            fields: [],
        };
    }
    // 14. INSERT INTO assignments
    if (norm.startsWith('INSERT INTO assignments')) {
        const [class_id, title, description, objectives, deadline] = params;
        const assignment = {
            assignment_id: crypto.randomUUID(),
            class_id,
            title,
            description: description || null,
            objectives: objectives || null,
            deadline: deadline ? new Date(deadline) : null,
            status: 'Active',
            created_at: new Date(),
        };
        memStore.assignments.set(assignment.assignment_id, assignment);
        return {
            rows: [{ ...assignment }],
            command: 'INSERT',
            rowCount: 1,
            oid: 0,
            fields: [],
        };
    }
    // 15. GET classes for Teacher: WHERE c.teacher_id = $1
    if (norm.includes('WHERE c.teacher_id = $1')) {
        const teacher_id = params[0];
        const teacherClasses = Array.from(memStore.classes.values())
            .filter((c) => c.teacher_id === teacher_id)
            .map((c) => {
            const count = Array.from(memStore.enrollments.values()).filter((e) => e.class_id === c.class_id && e.status === 'Active').length;
            return {
                ...c,
                enrolled_count: count,
            };
        })
            .sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
        return {
            rows: teacherClasses,
            command: 'SELECT',
            rowCount: teacherClasses.length,
            oid: 0,
            fields: [],
        };
    }
    // 16. GET classes for Student: WHERE e.student_id = $1 AND e.status = 'Active'
    if (norm.includes('WHERE e.student_id = $1 AND e.status = \'Active\'')) {
        const student_id = params[0];
        const studentEnrollments = Array.from(memStore.enrollments.values()).filter((e) => e.student_id === student_id && e.status === 'Active');
        const studentClasses = studentEnrollments
            .map((e) => {
            const c = memStore.classes.get(e.class_id);
            if (!c)
                return null;
            const teacher = memStore.users.get(c.teacher_id);
            return {
                ...c,
                enrollment_id: e.enrollment_id,
                teacher_name: teacher?.full_name || 'VIT Faculty',
                teacher_email: teacher?.email || 'faculty@vit.ac.in',
            };
        })
            .filter(Boolean)
            .sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
        return {
            rows: studentClasses,
            command: 'SELECT',
            rowCount: studentClasses.length,
            oid: 0,
            fields: [],
        };
    }
    // Fallback for generic SELECT on classes
    const allClasses = Array.from(memStore.classes.values()).map((c) => {
        const teacher = memStore.users.get(c.teacher_id);
        const count = Array.from(memStore.enrollments.values()).filter((e) => e.class_id === c.class_id).length;
        return {
            ...c,
            teacher_name: teacher?.full_name || null,
            teacher_email: teacher?.email || undefined,
            enrolled_count: count,
        };
    });
    return {
        rows: allClasses,
        command: 'SELECT',
        rowCount: allClasses.length,
        oid: 0,
        fields: [],
    };
}
export async function query(text, params) {
    if (isPgConnected) {
        return pool.query(text, params);
    }
    // If PG is not connected and dev bypass is active, use memory store
    if (config.allowDevAuthBypass || config.nodeEnv !== 'production') {
        return executeInMemoryQuery(text, params);
    }
    // Production requirement
    return pool.query(text, params);
}
export async function checkDbConnection() {
    try {
        const res = await pool.query('SELECT NOW()');
        console.log(`[DB] PostgreSQL connected successfully at ${res.rows[0].now}`);
        isPgConnected = true;
        return true;
    }
    catch (err) {
        isPgConnected = false;
        console.warn(`[DB] PostgreSQL is not currently running or reachable at ${config.databaseUrl.replace(/:[^:@]*@/, ':****@')}`);
        if (config.allowDevAuthBypass || config.nodeEnv !== 'production') {
            console.log(`[DB] ⚡ Active fallback: In-memory development data store enabled for instant testing.`);
        }
        return false;
    }
}
