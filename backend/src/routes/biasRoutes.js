import { Router } from 'express';
import { createRunBiasTestHandler } from '../controllers/biasController.js';

export function createBiasRouter(options = {}) {
  const router = Router();
  router.post('/test', createRunBiasTestHandler(options.runBiasTestImpl));
  return router;
}
