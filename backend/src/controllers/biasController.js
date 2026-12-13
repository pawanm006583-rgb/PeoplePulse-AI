import { runBiasTest } from '../services/biasService.js';
import { LlmProviderError } from '../services/llm/errors.js';
import { RequestValidationError } from '../validators/resumeExtractionValidator.js';
import { validateBiasTestRequest } from '../validators/biasTestValidator.js';

export function createRunBiasTestHandler(runBiasTestImpl = runBiasTest) {
  return async function handleRunBiasTest(req, res) {
    try {
      const validated = validateBiasTestRequest(req.body);
      const result = await runBiasTestImpl(validated);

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
          message: 'An unexpected error occurred during bias testing.',
        },
      });
    }
  };
}
