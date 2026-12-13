import { Router } from 'express';
import {
  generatePrediction,
  getModelEvaluation,
  getPredictions,
  predictRequestSchema,
} from '../controllers/predictionController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.get('/', getPredictions);
router.get('/model-info', getModelEvaluation);
router.post('/predict', validateBody(predictRequestSchema), generatePrediction);

export default router;
