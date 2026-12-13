import { Router } from 'express';
import {
  evaluateSafety,
  getSafetyDecisions,
  safetyEvaluateSchema,
} from '../controllers/safetyController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.get('/decisions', getSafetyDecisions);
router.post('/evaluate', validateBody(safetyEvaluateSchema), evaluateSafety);

export default router;
