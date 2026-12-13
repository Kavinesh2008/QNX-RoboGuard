import { Router } from 'express';
import {
  clearSimulatorDemoData,
  getSimulatorStatus,
  pauseSimulator,
  resumeSimulator,
  setScenario,
  setSimulatorConfig,
  startSimulator,
  stopSimulator,
} from '../controllers/simulatorController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/status', getSimulatorStatus);
router.post('/start', requireRole('admin', 'operator'), startSimulator);
router.post('/pause', requireRole('admin', 'operator'), pauseSimulator);
router.post('/resume', requireRole('admin', 'operator'), resumeSimulator);
router.post('/stop', requireRole('admin', 'operator'), stopSimulator);
router.post('/scenario', requireRole('admin', 'operator'), setScenario);
router.post('/config', requireRole('admin'), setSimulatorConfig);
router.delete('/demo-data', requireRole('admin'), clearSimulatorDemoData);

export default router;
