import { Router } from 'express';
import { verifyAuth } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// POST /api/v1/auth/verify - Takes Firebase ID token via Bearer header, creates/syncs user
router.post('/verify', requireAuth, verifyAuth);

export default router;

