import { Router } from 'express';
import { createRunMatchingHandler } from '../controllers/matchingController.js';

export function createMatchingRouter(options = {}) {
  const router = Router();
  router.post('/run', createRunMatchingHandler(options.matchCandidateImpl));
  return router;
}
