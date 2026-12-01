import { Request, Response, NextFunction } from 'express';
import { query } from '../config/db.js';
import { User } from '../types/index.js';

export async function verifyAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authUser = req.user!;

    // Check if user already exists in PostgreSQL
    const existing = await query<User>(
      'SELECT user_id, email, full_name, role, registration_number, created_at FROM users WHERE user_id = $1',
      [authUser.uid]
    );

    if (existing.rows.length > 0) {
      const user = existing.rows[0];

      // Update name if changed on Google account and current DB value is null
      if (!user.full_name && authUser.name) {
        const updated = await query<User>(
          'UPDATE users SET full_name = $1 WHERE user_id = $2 RETURNING user_id, email, full_name, role, registration_number, created_at',
          [authUser.name, authUser.uid]
        );
        res.json({
          success: true,
          message: 'User verified and synchronized',
          user: updated.rows[0],
        });
        return;
      }

      res.json({
        success: true,
        message: 'User verified',
        user,
      });
      return;
    }

    // Insert new user mapped to institutional role
    const insertRes = await query<User>(
      `INSERT INTO users (user_id, email, full_name, role, registration_number)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING user_id, email, full_name, role, registration_number, created_at`,
      [authUser.uid, authUser.email, authUser.name || null, authUser.role, null]
    );

    console.log(`[Auth] New user registered: ${authUser.email} with role '${authUser.role}'`);

    res.status(201).json({
      success: true,
      message: 'New user created successfully',
      user: insertRes.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

