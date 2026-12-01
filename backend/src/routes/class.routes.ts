import { Router } from 'express';
import {
  createClass,
  joinClass,
  getClasses,
  getClassById,
  getClassStudents,
  getClassAssignments,
  createAssignment,
} from '../controllers/class.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/v1/classes - Returns classes user is teaching or enrolled in
router.get('/', requireAuth, getClasses);

// POST /api/v1/classes - (Teacher only) Create new class with generated join code
router.post('/', requireAuth, requireRole('Teacher', 'Admin'), createClass);

// POST /api/v1/classes/join - (Student only) Join a class via join code
router.post('/join', requireAuth, requireRole('Student'), joinClass);

// GET /api/v1/classes/:id - Get specific class details
router.get('/:id', requireAuth, getClassById);

// GET /api/v1/classes/:id/students - Enrolled students roster
router.get('/:id/students', requireAuth, getClassStudents);

// GET /api/v1/classes/:id/assignments - Class assignments
router.get('/:id/assignments', requireAuth, getClassAssignments);

// POST /api/v1/classes/:id/assignments - (Teacher only) Create new assignment
router.post('/:id/assignments', requireAuth, requireRole('Teacher', 'Admin'), createAssignment);

export default router;
