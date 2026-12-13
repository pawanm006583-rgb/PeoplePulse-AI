import { extractResume } from '../services/extractionService.js';
import { verifyGrounding } from '../services/groundingService.js';
import { LlmProviderError } from '../services/llm/errors.js';
import {
  RequestValidationError,
  validateExtractRequest,
} from '../validators/resumeExtractionValidator.js';
import { validateVerifyGroundingRequest } from '../validators/groundingVerificationValidator.js';

function handleControllerError(err, res, fallbackMessage) {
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
      message: fallbackMessage,
    },
  });
}

export function createExtractResumeHandler(extractResumeImpl = extractResume) {
  return async function handleExtractResume(req, res) {
    try {
      const { resumeText, resumeId, provider } = validateExtractRequest(req.body);
      const result = await extractResumeImpl({
        resumeText,
        resumeId,
        provider,
      });

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      return handleControllerError(
        err,
        res,
        'An unexpected error occurred during resume extraction.'
      );
    }
  };
}

export function createVerifyGroundingHandler(verifyGroundingImpl = verifyGrounding) {
  return async function handleVerifyGrounding(req, res) {
    try {
      const { resumeText, extractedData, resumeId, provider } =
        validateVerifyGroundingRequest(req.body);
      const result = await verifyGroundingImpl({
        resumeText,
        extractedData,
        resumeId,
        provider,
      });

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      return handleControllerError(
        err,
        res,
        'An unexpected error occurred during grounding verification.'
      );
    }
  };
}
