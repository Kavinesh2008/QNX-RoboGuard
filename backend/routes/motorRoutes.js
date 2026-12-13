import { Router } from 'express';
import {
  createMotor,
  deleteMotor,
  getMotorById,
  getMotors,
  motorCreateSchema,
  motorUpdateSchema,
  updateMotor,
} from '../controllers/motorController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.get('/', getMotors);
router.get('/:motorId', getMotorById);
router.post('/', requireRole('admin'), validateBody(motorCreateSchema), createMotor);
router.put('/:motorId', requireRole('admin'), validateBody(motorUpdateSchema), updateMotor);
router.delete('/:motorId', requireRole('admin'), deleteMotor);

export default router;
