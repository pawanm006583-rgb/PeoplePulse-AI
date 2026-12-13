import { generateRecruiterSummary } from '../services/recruiterSummaryService.js';
import { LlmProviderError } from '../services/llm/errors.js';
import { RequestValidationError } from '../validators/resumeExtractionValidator.js';
import { validateRecruiterSummaryRequest } from '../validators/recruiterSummaryValidator.js';

export function createSummarizeRecruiterHandler(
  summarizeImpl = generateRecruiterSummary
) {
  return async function handleSummarizeRecruiter(req, res) {
    try {
      const validated = validateRecruiterSummaryRequest(req.body);
      const result = await summarizeImpl(validated);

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
          message: 'An unexpected error occurred during recruiter summary generation.',
        },
      });
    }
  };
}
