import { Router } from 'express';
import { registerRegistrationNumber, getCurrentUserProfile } from '../controllers/user.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// PUT /api/v1/users/me/register - Student appends registration number (e.g. '25BCE536')
router.put('/me/register', requireAuth, requireRole('Student'), registerRegistrationNumber);

// GET /api/v1/users/me - Get current user profile
router.get('/me', requireAuth, getCurrentUserProfile);

export default router;

