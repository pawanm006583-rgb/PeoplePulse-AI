import { Router } from 'express';
import {
  createExtractResumeHandler,
  createVerifyGroundingHandler,
} from '../controllers/resumeController.js';

export function createResumeRouter(options = {}) {
  const router = Router();
  router.post('/extract', createExtractResumeHandler(options.extractResumeImpl));
  router.post(
    '/verify-grounding',
    createVerifyGroundingHandler(options.verifyGroundingImpl)
  );
  return router;
}
