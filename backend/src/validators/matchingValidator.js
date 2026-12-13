import { LlmProviderError } from '../services/llm/errors.js';
import {
  ALLOWED_PROVIDERS,
  RequestValidationError,
} from './resumeExtractionValidator.js';

export const MAX_JSON_PAYLOAD_LENGTH = 50000;
const VALID_DIM_STATUSES = new Set(['met', 'partial', 'not_met', 'uncertain']);

export function validateMatchRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestValidationError('Request body must be a JSON object.');
  }

  const {
    candidateProfile,
    jobDescription,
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
    jobDescription,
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

function validateSkillEval(obj, name, errors) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    errors.push(`${name} must be an object`);
    return;
  }
  const keys = ['score', 'matched', 'missing'];
  for (const k of keys) {
    if (!(k in obj)) errors.push(`${name}: missing "${k}"`);
  }
  for (const k of Object.keys(obj)) {
    if (!keys.includes(k)) errors.push(`${name}: unexpected "${k}"`);
  }
  if (typeof obj.score !== 'number' || obj.score < 0 || obj.score > 100) {
    errors.push(`${name}.score must be a number between 0 and 100`);
  }
  if (!isStringArray(obj.matched)) errors.push(`${name}.matched must be string[]`);
  if (!isStringArray(obj.missing)) errors.push(`${name}.missing must be string[]`);
}

export function validateMatchAgainstSchema(data, schema) {
  const errors = [];

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new LlmProviderError({
      code: 'SCHEMA_VALIDATION_ERROR',
      statusCode: 502,
      message: 'Candidate match output must be a JSON object.',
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
  if (!isStringOrNull(data.jobId)) errors.push('root.jobId must be string or null');
  if (!isStringOrNull(data.resumeId)) errors.push('root.resumeId must be string or null');
  if (data.blindEvaluation !== true) errors.push('root.blindEvaluation must be true');
  if (typeof data.overallScore !== 'number' || data.overallScore < 0 || data.overallScore > 100) {
    errors.push('root.overallScore must be a number between 0 and 100');
  }

  validateSkillEval(data.requiredSkillsEvaluation, 'requiredSkillsEvaluation', errors);
  validateSkillEval(data.preferredSkillsEvaluation, 'preferredSkillsEvaluation', errors);

  if (!data.educationEvaluation || typeof data.educationEvaluation !== 'object' || Array.isArray(data.educationEvaluation)) {
    errors.push('educationEvaluation must be an object');
  } else {
    const allowed = ['status', 'rationale'];
    for (const k of allowed) {
      if (!(k in data.educationEvaluation)) errors.push(`educationEvaluation: missing "${k}"`);
    }
    for (const k of Object.keys(data.educationEvaluation)) {
      if (!allowed.includes(k)) errors.push(`educationEvaluation: unexpected "${k}"`);
    }
    if (!VALID_DIM_STATUSES.has(data.educationEvaluation.status)) {
      errors.push('educationEvaluation.status invalid');
    }
    if (typeof data.educationEvaluation.rationale !== 'string') {
      errors.push('educationEvaluation.rationale must be string');
    }
  }

  if (!data.experienceEvaluation || typeof data.experienceEvaluation !== 'object' || Array.isArray(data.experienceEvaluation)) {
    errors.push('experienceEvaluation must be an object');
  } else {
    const allowed = ['status', 'candidateYears', 'rationale'];
    for (const k of allowed) {
      if (!(k in data.experienceEvaluation)) errors.push(`experienceEvaluation: missing "${k}"`);
    }
    for (const k of Object.keys(data.experienceEvaluation)) {
      if (!allowed.includes(k)) errors.push(`experienceEvaluation: unexpected "${k}"`);
    }
    if (!VALID_DIM_STATUSES.has(data.experienceEvaluation.status)) {
      errors.push('experienceEvaluation.status invalid');
    }
    if (
      data.experienceEvaluation.candidateYears !== null &&
      typeof data.experienceEvaluation.candidateYears !== 'number'
    ) {
      errors.push('experienceEvaluation.candidateYears must be number or null');
    }
    if (typeof data.experienceEvaluation.rationale !== 'string') {
      errors.push('experienceEvaluation.rationale must be string');
    }
  }

  if (!isStringArray(data.evidenceExplanations)) {
    errors.push('root.evidenceExplanations must be string[]');
  }
  if (!isStringArray(data.missingQualifications)) {
    errors.push('root.missingQualifications must be string[]');
  }
  if (!isStringArray(data.uncertainties)) {
    errors.push('root.uncertainties must be string[]');
  }
  if (typeof data.aiDecisionNotice !== 'string' || data.aiDecisionNotice.trim().length === 0) {
    errors.push('root.aiDecisionNotice must be a non-empty string');
  }

  if (errors.length > 0) {
    throw new LlmProviderError({
      code: 'SCHEMA_VALIDATION_ERROR',
      statusCode: 502,
      message: `Candidate match JSON failed schema validation: ${errors.slice(0, 3).join('; ')}`,
    });
  }

  return data;
}
