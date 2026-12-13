import { Router } from 'express';
import {
  getAnalyticsTrends,
  getDashboardSummary,
  getSystemDiagnostics,
} from '../controllers/analyticsController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/dashboard', getDashboardSummary);
router.get('/trends', getAnalyticsTrends);
router.get('/diagnostics', requireRole('admin'), getSystemDiagnostics);

export default router;
