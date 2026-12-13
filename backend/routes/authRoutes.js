import { Router } from 'express';
import {
  changePassword,
  changePasswordSchema,
  getMe,
  listUsers,
  login,
  loginSchema,
  register,
  registerSchema,
  updateProfile,
  updateUserRole,
  updateUserRoleSchema,
} from '../controllers/authController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.get('/me', requireAuth, getMe);
router.put('/profile', requireAuth, updateProfile);
router.put('/password', requireAuth, validateBody(changePasswordSchema), changePassword);
router.get('/users', requireAuth, requireRole('admin'), listUsers);
router.patch('/users/:id/role', requireAuth, requireRole('admin'), validateBody(updateUserRoleSchema), updateUserRole);

export default router;
