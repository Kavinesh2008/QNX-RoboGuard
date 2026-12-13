import { Router } from 'express';
import {
  acknowledgeAlert,
  createAlert,
  createAlertSchema,
  getAlerts,
  resolveAlert,
} from '../controllers/alertController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.get('/', getAlerts);
router.post('/', validateBody(createAlertSchema), createAlert);
router.patch('/:id/acknowledge', acknowledgeAlert);
router.patch('/:id/resolve', resolveAlert);

export default router;
