import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { query } from '../config/db.js';
import { Class, ClassWithDetails, Enrollment, Assignment } from '../types/index.js';

const createClassSchema = z.object({
  subject_name: z.string().trim().min(3, 'Subject name must be at least 3 characters').max(255),
  subject_code: z.string().trim().min(2, 'Subject code must be at least 2 characters').max(50),
  department: z.string().trim().min(2, 'Department must be at least 2 characters').max(100),
});

const joinClassSchema = z.object({
  join_code: z.string().trim().min(4, 'Join code must be at least 4 characters').max(20),
});

const createAssignmentSchema = z.object({
  title: z.string().trim().min(3, 'Assignment title must be at least 3 characters').max(255),
  description: z.string().optional(),
  objectives: z.string().optional(),
  deadline: z.string().optional(),
});

// Helper to generate a unique readable join code (e.g., "CSE-98B2")
function generateJoinCode(subjectCode: string): string {
  const cleanCode = subjectCode.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || 'VIT';
  const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase(); // 6 chars
  return `${cleanCode}-${randomSuffix}`;
}

export async function createClass(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authUser = req.user!;

    if (authUser.role !== 'Teacher' && authUser.role !== 'Admin') {
      res.status(403).json({
        success: false,
        error: 'Forbidden: Only faculty/teachers can create new classes',
      });
      return;
    }

    const { subject_name, subject_code, department } = createClassSchema.parse(req.body);

    let joinCode = '';
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 5) {
      joinCode = generateJoinCode(subject_code);
      const existing = await query<Class>('SELECT class_id FROM classes WHERE join_code = $1', [joinCode]);
      if (existing.rows.length === 0) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      joinCode = `VIT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    }

    const result = await query<Class>(
      `INSERT INTO classes (teacher_id, department, subject_code, subject_name, join_code, status)
       VALUES ($1, $2, $3, $4, $5, 'Active')
       RETURNING class_id, teacher_id, department, subject_code, subject_name, status, join_code, created_at`,
      [authUser.uid, department, subject_code.toUpperCase(), subject_name, joinCode]
    );

    const newClass = result.rows[0];
    console.log(`[Class] Teacher ${authUser.email} created class '${newClass.subject_name}' (${newClass.join_code})`);

    res.status(201).json({
      success: true,
      message: 'Class created successfully',
      class: {
        ...newClass,
        enrolled_count: 0,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function joinClass(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authUser = req.user!;

    if (authUser.role !== 'Student') {
      res.status(403).json({
        success: false,
        error: 'Forbidden: Only students can join classes via join code',
      });
      return;
    }

    const { join_code } = joinClassSchema.parse(req.body);
    const normalizedCode = join_code.trim().toUpperCase();

    // 1. Find class by join code
    const classResult = await query<Class>(
      `SELECT class_id, teacher_id, department, subject_code, subject_name, status, join_code, created_at
       FROM classes
       WHERE UPPER(join_code) = $1 AND status = 'Active'`,
      [normalizedCode]
    );

    if (classResult.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: `No active class found matching join code '${normalizedCode}'`,
      });
      return;
    }

    const targetClass = classResult.rows[0];

    // 2. Check if already enrolled
    const existingEnrollment = await query<Enrollment>(
      'SELECT enrollment_id FROM enrollments WHERE class_id = $1 AND student_id = $2',
      [targetClass.class_id, authUser.uid]
    );

    if (existingEnrollment.rows.length > 0) {
      res.status(409).json({
        success: false,
        error: 'You are already enrolled in this class',
        class: targetClass,
      });
      return;
    }

    // 3. Create enrollment record
    const enrollResult = await query<Enrollment>(
      `INSERT INTO enrollments (class_id, student_id, status)
       VALUES ($1, $2, 'Active')
       RETURNING enrollment_id, class_id, student_id, status`,
      [targetClass.class_id, authUser.uid]
    );

    console.log(`[Class] Student ${authUser.email} joined class '${targetClass.subject_name}' (${targetClass.join_code})`);

    res.status(201).json({
      success: true,
      message: 'Successfully enrolled in class',
      enrollment: enrollResult.rows[0],
      class: targetClass,
    });
  } catch (error) {
    next(error);
  }
}

export async function getClasses(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authUser = req.user!;

    if (authUser.role === 'Teacher') {
      const result = await query<ClassWithDetails>(
        `SELECT 
           c.class_id,
           c.teacher_id,
           c.department,
           c.subject_code,
           c.subject_name,
           c.status,
           c.join_code,
           c.created_at,
           COUNT(e.enrollment_id)::int AS enrolled_count
         FROM classes c
         LEFT JOIN enrollments e ON c.class_id = e.class_id AND e.status = 'Active'
         WHERE c.teacher_id = $1
         GROUP BY c.class_id
         ORDER BY c.created_at DESC`,
        [authUser.uid]
      );

      res.json({
        success: true,
        classes: result.rows,
      });
      return;
    }

    if (authUser.role === 'Student') {
      const result = await query<ClassWithDetails>(
        `SELECT 
           c.class_id,
           c.teacher_id,
           c.department,
           c.subject_code,
           c.subject_name,
           c.status,
           c.join_code,
           c.created_at,
           u.full_name AS teacher_name,
           u.email AS teacher_email
         FROM enrollments e
         JOIN classes c ON e.class_id = c.class_id
         LEFT JOIN users u ON c.teacher_id = u.user_id
         WHERE e.student_id = $1 AND e.status = 'Active'
         ORDER BY c.created_at DESC`,
        [authUser.uid]
      );

      res.json({
        success: true,
        classes: result.rows,
      });
      return;
    }

    // Admin role
    const allResult = await query<ClassWithDetails>(
      `SELECT 
         c.class_id,
         c.teacher_id,
         c.department,
         c.subject_code,
         c.subject_name,
         c.status,
         c.join_code,
         c.created_at,
         u.full_name AS teacher_name,
         u.email AS teacher_email,
         COUNT(e.enrollment_id)::int AS enrolled_count
       FROM classes c
       LEFT JOIN users u ON c.teacher_id = u.user_id
       LEFT JOIN enrollments e ON c.class_id = e.class_id AND e.status = 'Active'
       GROUP BY c.class_id, u.full_name, u.email
       ORDER BY c.created_at DESC`
    );

    res.json({
      success: true,
      classes: allResult.rows,
    });
  } catch (error) {
    next(error);
  }
}

export async function getClassById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const result = await query<ClassWithDetails>(
      `SELECT 
         c.class_id,
         c.teacher_id,
         c.department,
         c.subject_code,
         c.subject_name,
         c.status,
         c.join_code,
         c.created_at,
         u.full_name AS teacher_name,
         u.email AS teacher_email,
         COUNT(e.enrollment_id)::int AS enrolled_count
       FROM classes c
       LEFT JOIN users u ON c.teacher_id = u.user_id
       LEFT JOIN enrollments e ON c.class_id = e.class_id AND e.status = 'Active'
       WHERE c.class_id = $1
       GROUP BY c.class_id, u.full_name, u.email`,
      [id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: 'Class not found',
      });
      return;
    }

    res.json({
      success: true,
      class: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

export async function getClassStudents(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT 
         u.user_id,
         u.email,
         u.full_name,
         u.registration_number,
         e.status,
         e.enrollment_id
       FROM enrollments e
       JOIN users u ON e.student_id = u.user_id
       WHERE e.class_id = $1 AND e.status = 'Active'`,
      [id]
    );

    res.json({
      success: true,
      students: result.rows,
    });
  } catch (error) {
    next(error);
  }
}

export async function getClassAssignments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const result = await query<Assignment>(
      `SELECT assignment_id, class_id, title, description, objectives, deadline, status, created_at
       FROM assignments
       WHERE class_id = $1
       ORDER BY created_at DESC`,
      [id]
    );

    res.json({
      success: true,
      assignments: result.rows,
    });
  } catch (error) {
    next(error);
  }
}

export async function createAssignment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const authUser = req.user!;

    if (authUser.role !== 'Teacher' && authUser.role !== 'Admin') {
      res.status(403).json({
        success: false,
        error: 'Only faculty can create assignments',
      });
      return;
    }

    const { title, description, objectives, deadline } = createAssignmentSchema.parse(req.body);

    const result = await query<Assignment>(
      `INSERT INTO assignments (class_id, title, description, objectives, deadline, status)
       VALUES ($1, $2, $3, $4, $5, 'Active')
       RETURNING assignment_id, class_id, title, description, objectives, deadline, status, created_at`,
      [id, title, description || null, objectives || null, deadline || null]
    );

    res.status(201).json({
      success: true,
      message: 'Assignment created successfully',
      assignment: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
}
