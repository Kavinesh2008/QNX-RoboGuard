import { Router } from 'express';
import { z } from 'zod';
import { getQnxLogs, getQnxStatus, pingQnx, setQnxMode } from '../controllers/qnxController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const qnxModeSchema = z.object({
  mode: z.enum(['SIMULATION', 'QNX_LIVE']),
});

const router = Router();

router.use(requireAuth, requireRole('admin'));
router.get('/status', getQnxStatus);
router.get('/logs', getQnxLogs);
router.post('/mode', validateBody(qnxModeSchema), setQnxMode);
router.post('/ping', pingQnx);

export default router;
