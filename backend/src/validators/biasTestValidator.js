import {
  ALLOWED_PROVIDERS,
  RequestValidationError,
} from './resumeExtractionValidator.js';
import { MAX_JSON_PAYLOAD_LENGTH } from './matchingValidator.js';

export function validateBiasTestRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestValidationError('Request body must be a JSON object.');
  }

  const {
    tripletId = null,
    resumeId = null,
    jobDescription,
    jobId = null,
    provider,
  } = body;

  const hasTripletId = typeof tripletId === 'string' && tripletId.trim().length > 0;
  const hasResumeId = typeof resumeId === 'string' && resumeId.trim().length > 0;

  if (!hasTripletId && !hasResumeId) {
    throw new RequestValidationError(
      'Either tripletId (e.g., BT-001) or resumeId (e.g., RES-001) is required.'
    );
  }

  if (
    !jobDescription ||
    typeof jobDescription !== 'object' ||
    Array.isArray(jobDescription) ||
    Object.keys(jobDescription).length === 0
  ) {
    throw new RequestValidationError(
      'jobDescription is required and must be a non-empty JSON object.'
    );
  }

  if (JSON.stringify(jobDescription).length > MAX_JSON_PAYLOAD_LENGTH) {
    throw new RequestValidationError(
      `jobDescription exceeds maximum allowed serialized length of ${MAX_JSON_PAYLOAD_LENGTH} characters.`
    );
  }

  if (jobId !== null && typeof jobId !== 'string') {
    throw new RequestValidationError('jobId must be a string or null when provided.');
  }

  let normalizedProvider;
  if (provider !== undefined && provider !== null && provider !== '') {
    if (typeof provider !== 'string' || !ALLOWED_PROVIDERS.has(provider.toLowerCase())) {
      throw new RequestValidationError(
        'provider must be one of: primary, secondary, gemini, groq, ollama.'
      );
    }
    normalizedProvider = provider.toLowerCase();
  }

  return {
    tripletId: hasTripletId ? tripletId.trim() : null,
    resumeId: hasResumeId ? resumeId.trim() : null,
    jobDescription,
    jobId,
    provider: normalizedProvider,
  };
}
