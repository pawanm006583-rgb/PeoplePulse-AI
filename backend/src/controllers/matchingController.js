import { matchCandidate } from '../services/matchingService.js';
import { LlmProviderError } from '../services/llm/errors.js';
import { RequestValidationError } from '../validators/resumeExtractionValidator.js';
import { validateMatchRequest } from '../validators/matchingValidator.js';

export function createRunMatchingHandler(matchCandidateImpl = matchCandidate) {
  return async function handleRunMatching(req, res) {
    try {
      const validated = validateMatchRequest(req.body);
      const result = await matchCandidateImpl(validated);

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      if (err instanceof RequestValidationError || err instanceof LlmProviderError) {
        return res.status(err.statusCode).json({
          success: false,
          error: {
            code: err.code,
            message: err.message,
          },
        });
      }

      return res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred during candidate matching.',
        },
      });
    }
  };
}
