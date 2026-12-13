import { LlmProviderError } from '../services/llm/errors.js';
import {
  ALLOWED_PROVIDERS,
  MAX_RESUME_TEXT_LENGTH,
  RequestValidationError,
} from './resumeExtractionValidator.js';

export const MAX_EXTRACTED_DATA_LENGTH = 50000;
const VALID_OVERALL_STATUSES = new Set(['verified', 'flagged_issues', 'unverifiable']);
const VALID_VERDICTS = new Set(['supported', 'unsupported', 'contradicted', 'unverifiable']);

export function validateVerifyGroundingRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestValidationError('Request body must be a JSON object.');
  }

  const { resumeText, extractedData, resumeId = null, provider } = body;

  if (typeof resumeText !== 'string' || resumeText.trim().length === 0) {
    throw new RequestValidationError('resumeText is required and must be a non-empty string.');
  }

  if (resumeText.length > MAX_RESUME_TEXT_LENGTH) {
    throw new RequestValidationError(
      `resumeText exceeds maximum allowed length of ${MAX_RESUME_TEXT_LENGTH} characters.`
    );
  }

  if (
    !extractedData ||
    typeof extractedData !== 'object' ||
    Array.isArray(extractedData) ||
    Object.keys(extractedData).length === 0
  ) {
    throw new RequestValidationError(
      'extractedData is required and must be a non-empty JSON object.'
    );
  }

  const serializedExtracted = JSON.stringify(extractedData);
  if (serializedExtracted.length > MAX_EXTRACTED_DATA_LENGTH) {
    throw new RequestValidationError(
      `extractedData exceeds maximum allowed serialized length of ${MAX_EXTRACTED_DATA_LENGTH} characters.`
    );
  }

  if (resumeId !== null && typeof resumeId !== 'string') {
    throw new RequestValidationError('resumeId must be a string or null when provided.');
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
    resumeText,
    extractedData,
    resumeId,
    provider: normalizedProvider,
  };
}

function isStringOrNull(val) {
  return val === null || typeof val === 'string';
}

export function validateGroundingAgainstSchema(data, schema) {
  const errors = [];

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new LlmProviderError({
      code: 'SCHEMA_VALIDATION_ERROR',
      statusCode: 502,
      message: 'Grounding verification output must be a JSON object.',
    });
  }

  const requiredKeys = schema.required || [];
  const allowedKeys = Object.keys(schema.properties || {});

  for (const key of requiredKeys) {
    if (!(key in data)) {
      errors.push(`root: missing required property "${key}"`);
    }
  }
  for (const key of Object.keys(data)) {
    if (!allowedKeys.includes(key)) {
      errors.push(`root: unexpected property "${key}"`);
    }
  }

  if (data.promptVersion !== 'v1') {
    errors.push('root.promptVersion must be "v1"');
  }
  if (!isStringOrNull(data.resumeId)) {
    errors.push('root.resumeId must be a string or null');
  }
  if (!VALID_OVERALL_STATUSES.has(data.overallStatus)) {
    errors.push('root.overallStatus must be verified, flagged_issues, or unverifiable');
  }
  if (!Number.isInteger(data.verifiedClaimsCount) || data.verifiedClaimsCount < 0) {
    errors.push('root.verifiedClaimsCount must be a non-negative integer');
  }
  if (!Number.isInteger(data.flaggedClaimsCount) || data.flaggedClaimsCount < 0) {
    errors.push('root.flaggedClaimsCount must be a non-negative integer');
  }
  if (
    !Array.isArray(data.uncertainties) ||
    !data.uncertainties.every((u) => typeof u === 'string')
  ) {
    errors.push('root.uncertainties must be an array of strings');
  }

  if (!Array.isArray(data.findings)) {
    errors.push('root.findings must be an array');
  } else {
    const itemRequired = ['field', 'claimedValue', 'verdict', 'evidenceReference', 'correction'];
    data.findings.forEach((item, idx) => {
      const ctx = `findings[${idx}]`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push(`${ctx} must be an object`);
        return;
      }
      for (const key of itemRequired) {
        if (!(key in item)) errors.push(`${ctx}: missing required property "${key}"`);
      }
      for (const key of Object.keys(item)) {
        if (!itemRequired.includes(key)) errors.push(`${ctx}: unexpected property "${key}"`);
      }
      if (typeof item.field !== 'string') errors.push(`${ctx}.field must be a string`);
      if (typeof item.claimedValue !== 'string') errors.push(`${ctx}.claimedValue must be a string`);
      if (!VALID_VERDICTS.has(item.verdict)) {
        errors.push(`${ctx}.verdict must be supported, unsupported, contradicted, or unverifiable`);
      }
      if (!isStringOrNull(item.evidenceReference)) {
        errors.push(`${ctx}.evidenceReference must be a string or null`);
      }
      if (!isStringOrNull(item.correction)) {
        errors.push(`${ctx}.correction must be a string or null`);
      }
      if (
        item.verdict === 'supported' &&
        (typeof item.evidenceReference !== 'string' || item.evidenceReference.trim().length === 0)
      ) {
        errors.push(`${ctx}.evidenceReference is required for supported claims`);
      }
    });
  }

  if (errors.length > 0) {
    throw new LlmProviderError({
      code: 'SCHEMA_VALIDATION_ERROR',
      statusCode: 502,
      message: `Grounding verification JSON failed schema validation: ${errors.slice(0, 3).join('; ')}`,
    });
  }

  return data;
}
