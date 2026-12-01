import { admin, firebaseInitialized } from '../config/firebase.js';
import { query } from '../config/db.js';
import { config } from '../config/env.js';
export function determineRoleFromEmail(email) {
    const normalizedEmail = email.trim().toLowerCase();
    // Check admin overrides
    if (config.adminEmails.includes(normalizedEmail)) {
        return 'Admin';
    }
    // Institutional domain mapping
    if (normalizedEmail.endsWith('@vit.ac.in')) {
        return 'Teacher';
    }
    if (normalizedEmail.endsWith('@vitstudent.ac.in')) {
        return 'Student';
    }
    return null;
}
export async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
            success: false,
            error: 'Unauthorized: Missing or invalid Authorization header. Expected Bearer <token>',
        });
        return;
    }
    const token = authHeader.split('Bearer ')[1].trim();
    if (!token) {
        res.status(401).json({
            success: false,
            error: 'Unauthorized: Empty token provided',
        });
        return;
    }
    try {
        let uid = '';
        let email = '';
        let name = undefined;
        // Support dev test tokens when bypass is permitted (for rapid local developer verification)
        if (config.allowDevAuthBypass && token.startsWith('dev-token:')) {
            // Format: dev-token:<role>:<uid>:<email>:<name>
            const parts = token.split(':');
            const devRole = parts[1] || 'Student';
            uid = parts[2] || 'dev-uid-' + Date.now();
            email = parts[3] || (devRole.toLowerCase() === 'teacher' ? 'prof.sharma@vit.ac.in' : 'student.22bce1234@vitstudent.ac.in');
            name = parts[4] || (devRole.toLowerCase() === 'teacher' ? 'Prof. Sharma (CSE)' : 'Arjun K (Student)');
        }
        else {
            if (!firebaseInitialized) {
                res.status(503).json({
                    success: false,
                    error: 'Firebase Auth is not initialized. Please configure Firebase credentials in .env or enable dev mode.',
                });
                return;
            }
            // Real Firebase ID token verification
            const decodedToken = await admin.auth().verifyIdToken(token);
            uid = decodedToken.uid;
            email = decodedToken.email || '';
            name = decodedToken.name;
        }
        if (!email) {
            res.status(400).json({
                success: false,
                error: 'Authentication failed: Email address is missing from identity token',
            });
            return;
        }
        // Institutional Domain Validation
        const mappedRole = determineRoleFromEmail(email);
        if (!mappedRole) {
            res.status(403).json({
                success: false,
                error: 'Access Restricted: Only VIT institutional accounts (@vitstudent.ac.in or @vit.ac.in) are permitted.',
            });
            return;
        }
        // Check if user exists in PostgreSQL to fetch registration_number and confirmed role
        let registrationNumber = null;
        let finalRole = mappedRole;
        try {
            const userRes = await query('SELECT user_id, email, full_name, role, registration_number FROM users WHERE user_id = $1', [uid]);
            if (userRes.rows.length > 0) {
                const dbUser = userRes.rows[0];
                finalRole = dbUser.role;
                registrationNumber = dbUser.registration_number;
                if (!name && dbUser.full_name) {
                    name = dbUser.full_name;
                }
            }
        }
        catch (dbErr) {
            console.warn('[requireAuth] Database check note:', dbErr.message);
            // If DB is initializing, proceed with derived role
        }
        const authenticatedUser = {
            uid,
            email,
            name: name || null,
            role: finalRole,
            registration_number: registrationNumber,
        };
        req.user = authenticatedUser;
        next();
    }
    catch (err) {
        console.error('[requireAuth] Token verification failed:', err.message);
        res.status(401).json({
            success: false,
            error: 'Unauthorized: Invalid or expired authentication token',
            details: config.nodeEnv === 'development' ? err.message : undefined,
        });
    }
}
// Role-based authorization middleware
export function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({
                success: false,
                error: 'Unauthorized: Authentication required',
            });
            return;
        }
        if (!allowedRoles.includes(req.user.role)) {
            res.status(403).json({
                success: false,
                error: `Forbidden: This resource requires one of the following roles: [${allowedRoles.join(', ')}]. Current role: '${req.user.role}'.`,
            });
            return;
        }
        next();
    };
}
