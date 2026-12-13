import { generateJobDescription } from '../services/jdService.js';
import { LlmProviderError } from '../services/llm/errors.js';
import { RequestValidationError } from '../validators/resumeExtractionValidator.js';
import { validateGenerateJobRequest } from '../validators/jobDescriptionValidator.js';

export function createGenerateJobHandler(generateJobImpl = generateJobDescription) {
  return async function handleGenerateJob(req, res) {
    try {
      const validatedInput = validateGenerateJobRequest(req.body);
      const result = await generateJobImpl(validatedInput);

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
          message: 'An unexpected error occurred during job description generation.',
        },
      });
    }
  };
}
