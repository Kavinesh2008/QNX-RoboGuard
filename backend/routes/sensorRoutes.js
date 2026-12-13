import { Router } from 'express';
import {
  getLatestReadings,
  getMotorHistory,
  ingestReading,
  ingestSchema,
  replayMotorHistory,
} from '../controllers/sensorController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.get('/latest', getLatestReadings);
router.get('/history/:motorId', getMotorHistory);
router.get('/replay/:motorId', replayMotorHistory);
router.post('/ingest', validateBody(ingestSchema), ingestReading);

export default router;
