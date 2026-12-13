import { Router } from 'express';
import { createGenerateJobHandler } from '../controllers/jobController.js';

export function createJobRouter(options = {}) {
  const router = Router();
  router.post('/generate', createGenerateJobHandler(options.generateJobImpl));
  return router;
}
