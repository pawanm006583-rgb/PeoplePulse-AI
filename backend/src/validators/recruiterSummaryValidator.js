import { LlmProviderError } from '../services/llm/errors.js';
import {
  ALLOWED_PROVIDERS,
  RequestValidationError,
} from './resumeExtractionValidator.js';
import { MAX_JSON_PAYLOAD_LENGTH } from './matchingValidator.js';

export function validateRecruiterSummaryRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestValidationError('Request body must be a JSON object.');
  }

  const {
    candidateProfile,
    matchResult,
    resumeId = null,
    jobId = null,
    provider,
  } = body;

  if (
    !candidateProfile ||
    typeof candidateProfile !== 'object' ||
    Array.isArray(candidateProfile) ||
    Object.keys(candidateProfile).length === 0
  ) {
    throw new RequestValidationError(
      'candidateProfile is required and must be a non-empty JSON object.'
    );
  }

  if (JSON.stringify(candidateProfile).length > MAX_JSON_PAYLOAD_LENGTH) {
    throw new RequestValidationError(
      `candidateProfile exceeds maximum allowed serialized length of ${MAX_JSON_PAYLOAD_LENGTH} characters.`
    );
  }

  if (
    !matchResult ||
    typeof matchResult !== 'object' ||
    Array.isArray(matchResult) ||
    Object.keys(matchResult).length === 0
  ) {
    throw new RequestValidationError(
      'matchResult is required and must be a non-empty JSON object.'
    );
  }

  if (JSON.stringify(matchResult).length > MAX_JSON_PAYLOAD_LENGTH) {
    throw new RequestValidationError(
      `matchResult exceeds maximum allowed serialized length of ${MAX_JSON_PAYLOAD_LENGTH} characters.`
    );
  }

  if (resumeId !== null && typeof resumeId !== 'string') {
    throw new RequestValidationError('resumeId must be a string or null when provided.');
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
    candidateProfile,
    matchResult,
    resumeId,
    jobId,
    provider: normalizedProvider,
  };
}

function isStringOrNull(val) {
  return val === null || typeof val === 'string';
}

function isStringArray(val) {
  return Array.isArray(val) && val.every((x) => typeof x === 'string');
}

export function validateRecruiterSummaryAgainstSchema(data, schema) {
  const errors = [];

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new LlmProviderError({
      code: 'SCHEMA_VALIDATION_ERROR',
      statusCode: 502,
      message: 'Recruiter summary output must be a JSON object.',
    });
  }

  const requiredKeys = schema.required || [];
  const allowedKeys = Object.keys(schema.properties || {});
  for (const k of requiredKeys) {
    if (!(k in data)) errors.push(`root: missing required property "${k}"`);
  }
  for (const k of Object.keys(data)) {
    if (!allowedKeys.includes(k)) errors.push(`root: unexpected property "${k}"`);
  }

  if (data.promptVersion !== 'v1') errors.push('root.promptVersion must be "v1"');
  if (!isStringOrNull(data.resumeId)) errors.push('root.resumeId must be string or null');
  if (!isStringOrNull(data.jobId)) errors.push('root.jobId must be string or null');
  if (typeof data.executiveSummary !== 'string' || data.executiveSummary.trim().length === 0) {
    errors.push('root.executiveSummary must be a non-empty string');
  }

  if (!Array.isArray(data.strengths)) {
    errors.push('root.strengths must be an array');
  } else {
    data.strengths.forEach((item, idx) => {
      const ctx = `strengths[${idx}]`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push(`${ctx} must be an object`);
        return;
      }
      const keys = ['point', 'evidence'];
      for (const k of keys) {
        if (!(k in item)) errors.push(`${ctx}: missing "${k}"`);
      }
      for (const k of Object.keys(item)) {
        if (!keys.includes(k)) errors.push(`${ctx}: unexpected "${k}"`);
      }
      if (typeof item.point !== 'string') errors.push(`${ctx}.point must be string`);
      if (typeof item.evidence !== 'string') errors.push(`${ctx}.evidence must be string`);
    });
  }

  if (!isStringArray(data.gaps)) errors.push('root.gaps must be string[]');
  if (!isStringArray(data.uncertainties)) errors.push('root.uncertainties must be string[]');
  if (!isStringArray(data.followUpQuestions)) errors.push('root.followUpQuestions must be string[]');
  if (
    typeof data.humanOversightNotice !== 'string' ||
    data.humanOversightNotice.trim().length === 0
  ) {
    errors.push('root.humanOversightNotice must be a non-empty string');
  }

  if (errors.length > 0) {
    throw new LlmProviderError({
      code: 'SCHEMA_VALIDATION_ERROR',
      statusCode: 502,
      message: `Recruiter summary JSON failed schema validation: ${errors.slice(0, 3).join('; ')}`,
    });
  }

  return data;
}
