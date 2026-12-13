import { Router } from 'express';
import { createSummarizeRecruiterHandler } from '../controllers/recruiterController.js';

export function createRecruiterRouter(options = {}) {
  const router = Router();
  router.post('/summarize', createSummarizeRecruiterHandler(options.summarizeImpl));
  return router;
}
