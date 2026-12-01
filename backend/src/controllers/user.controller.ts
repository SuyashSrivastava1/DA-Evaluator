import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { User } from '../types/index.js';

const registerNumberSchema = z.object({
  registration_number: z
    .string()
    .trim()
    .min(5, 'Registration number must be at least 5 characters')
    .max(20, 'Registration number must be at most 20 characters')
    .regex(/^[0-9]{2}[A-Za-z]{3}[0-9]{3,4}$|^[A-Za-z0-9-]+$/, 'Invalid VIT registration number format (e.g., 25BCE536 or 22BCI0123)'),
});

export async function registerRegistrationNumber(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authUser = req.user!;

    if (authUser.role !== 'Student') {
      res.status(403).json({
        success: false,
        error: 'Only students can register an institutional registration number',
      });
      return;
    }

    const { registration_number } = registerNumberSchema.parse(req.body);
    const formattedRegNo = registration_number.toUpperCase().trim();

    const updateRes = await query<User>(
      `UPDATE users
       SET registration_number = $1
       WHERE user_id = $2
       RETURNING user_id, email, full_name, role, registration_number, created_at`,
      [formattedRegNo, authUser.uid]
    );

    if (updateRes.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: 'User not found in system database',
      });
      return;
    }

    console.log(`[User] Student ${authUser.email} updated registration number to: ${formattedRegNo}`);

    res.json({
      success: true,
      message: 'Registration number updated successfully',
      user: updateRes.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

export async function getCurrentUserProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authUser = req.user!;

    const result = await query<User>(
      'SELECT user_id, email, full_name, role, registration_number, created_at FROM users WHERE user_id = $1',
      [authUser.uid]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: 'User profile not found',
      });
      return;
    }

    res.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

