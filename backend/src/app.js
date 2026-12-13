import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { createResumeRouter } from './routes/resumeRoutes.js';
import { createJobRouter } from './routes/jobRoutes.js';
import { createMatchingRouter } from './routes/matchingRoutes.js';
import { createRecruiterRouter } from './routes/recruiterRoutes.js';
import { createBiasRouter } from './routes/biasRoutes.js';

export function createApp(options = {}) {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin,
    })
  );
  app.use(express.json({ limit: '200kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        service: 'PeoplePulse AI Backend',
        status: 'ok',
        port: env.port,
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use(
    '/api/resumes',
    createResumeRouter({
      extractResumeImpl: options.extractResumeImpl,
      verifyGroundingImpl: options.verifyGroundingImpl,
    })
  );

  app.use(
    '/api/jobs',
    createJobRouter({
      generateJobImpl: options.generateJobImpl,
    })
  );

  app.use(
    '/api/matching',
    createMatchingRouter({
      matchCandidateImpl: options.matchCandidateImpl,
    })
  );

  app.use(
    '/api/recruiter',
    createRecruiterRouter({
      summarizeImpl: options.summarizeImpl,
    })
  );

  app.use(
    '/api/bias',
    createBiasRouter({
      runBiasTestImpl: options.runBiasTestImpl,
    })
  );

  return app;
}
