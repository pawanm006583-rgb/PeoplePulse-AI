import { LlmProviderError } from '../services/llm/errors.js';

export const MAX_RESUME_TEXT_LENGTH = 25000;
export const ALLOWED_PROVIDERS = new Set(['primary', 'secondary', 'gemini', 'groq', 'ollama']);

export class RequestValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'RequestValidationError';
    this.code = 'VALIDATION_ERROR';
    this.statusCode = 400;
  }
}

export function validateExtractRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestValidationError('Request body must be a JSON object.');
  }

  const { resumeText, resumeId = null, provider } = body;

  if (typeof resumeText !== 'string' || resumeText.trim().length === 0) {
    throw new RequestValidationError('resumeText is required and must be a non-empty string.');
  }

  if (resumeText.length > MAX_RESUME_TEXT_LENGTH) {
    throw new RequestValidationError(
      `resumeText exceeds maximum allowed length of ${MAX_RESUME_TEXT_LENGTH} characters.`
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
    resumeId,
    provider: normalizedProvider,
  };
}

function isStringOrNull(val) {
  return val === null || typeof val === 'string';
}

function isNumberOrNull(val) {
  return val === null || (typeof val === 'number' && Number.isFinite(val));
}

function checkAllowedKeys(obj, allowedKeys, context, errors) {
  for (const key of Object.keys(obj)) {
    if (!allowedKeys.includes(key)) {
      errors.push(`${context}: unexpected property "${key}"`);
    }
  }
}

function checkRequiredKeys(obj, requiredKeys, context, errors) {
  for (const key of requiredKeys) {
    if (!(key in obj)) {
      errors.push(`${context}: missing required property "${key}"`);
    }
  }
}

export function validateExtractionAgainstSchema(data, schema) {
  const errors = [];

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new LlmProviderError({
      code: 'SCHEMA_VALIDATION_ERROR',
      statusCode: 502,
      message: 'Extraction output must be a JSON object.',
    });
  }

  const topRequired = schema.required || [];
  const topAllowed = Object.keys(schema.properties || {});
  checkRequiredKeys(data, topRequired, 'root', errors);
  checkAllowedKeys(data, topAllowed, 'root', errors);

  if (data.promptVersion !== 'v1') {
    errors.push('root.promptVersion must be "v1"');
  }
  if (!isStringOrNull(data.resumeId)) {
    errors.push('root.resumeId must be a string or null');
  }
  if (typeof data.profileSummary !== 'string') {
    errors.push('root.profileSummary must be a string');
  }
  if (!Array.isArray(data.skills) || !data.skills.every((s) => typeof s === 'string')) {
    errors.push('root.skills must be an array of strings');
  }
  if (
    !Array.isArray(data.certifications) ||
    !data.certifications.every((c) => typeof c === 'string')
  ) {
    errors.push('root.certifications must be an array of strings');
  }
  if (
    !Array.isArray(data.missingFields) ||
    !data.missingFields.every((m) => typeof m === 'string')
  ) {
    errors.push('root.missingFields must be an array of strings');
  }
  if (
    !Array.isArray(data.uncertainties) ||
    !data.uncertainties.every((u) => typeof u === 'string')
  ) {
    errors.push('root.uncertainties must be an array of strings');
  }

  if (!Array.isArray(data.education)) {
    errors.push('root.education must be an array');
  } else {
    data.education.forEach((item, idx) => {
      const ctx = `education[${idx}]`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push(`${ctx} must be an object`);
        return;
      }
      const req = ['degree', 'institution', 'graduationYear', 'evidence'];
      checkRequiredKeys(item, req, ctx, errors);
      checkAllowedKeys(item, req, ctx, errors);
      if (!isStringOrNull(item.degree)) errors.push(`${ctx}.degree must be string or null`);
      if (!isStringOrNull(item.institution)) errors.push(`${ctx}.institution must be string or null`);
      if (!isStringOrNull(item.graduationYear)) errors.push(`${ctx}.graduationYear must be string or null`);
      if (typeof item.evidence !== 'string') errors.push(`${ctx}.evidence must be string`);
    });
  }

  if (!Array.isArray(data.workExperience)) {
    errors.push('root.workExperience must be an array');
  } else {
    data.workExperience.forEach((item, idx) => {
      const ctx = `workExperience[${idx}]`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push(`${ctx} must be an object`);
        return;
      }
      const req = ['role', 'company', 'duration', 'years', 'highlights', 'evidence'];
      checkRequiredKeys(item, req, ctx, errors);
      checkAllowedKeys(item, req, ctx, errors);
      if (!isStringOrNull(item.role)) errors.push(`${ctx}.role must be string or null`);
      if (!isStringOrNull(item.company)) errors.push(`${ctx}.company must be string or null`);
      if (!isStringOrNull(item.duration)) errors.push(`${ctx}.duration must be string or null`);
      if (!isNumberOrNull(item.years)) errors.push(`${ctx}.years must be number or null`);
      if (
        !Array.isArray(item.highlights) ||
        !item.highlights.every((h) => typeof h === 'string')
      ) {
        errors.push(`${ctx}.highlights must be an array of strings`);
      }
      if (typeof item.evidence !== 'string') errors.push(`${ctx}.evidence must be string`);
    });
  }

  if (!Array.isArray(data.projects)) {
    errors.push('root.projects must be an array');
  } else {
    data.projects.forEach((item, idx) => {
      const ctx = `projects[${idx}]`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push(`${ctx} must be an object`);
        return;
      }
      const req = ['name', 'description', 'evidence'];
      checkRequiredKeys(item, req, ctx, errors);
      checkAllowedKeys(item, req, ctx, errors);
      if (typeof item.name !== 'string') errors.push(`${ctx}.name must be string`);
      if (!isStringOrNull(item.description)) errors.push(`${ctx}.description must be string or null`);
      if (typeof item.evidence !== 'string') errors.push(`${ctx}.evidence must be string`);
    });
  }

  if (!Array.isArray(data.evidenceQuotes)) {
    errors.push('root.evidenceQuotes must be an array');
  } else {
    data.evidenceQuotes.forEach((item, idx) => {
      const ctx = `evidenceQuotes[${idx}]`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push(`${ctx} must be an object`);
        return;
      }
      const req = ['field', 'claim', 'quote'];
      checkRequiredKeys(item, req, ctx, errors);
      checkAllowedKeys(item, req, ctx, errors);
      if (typeof item.field !== 'string') errors.push(`${ctx}.field must be string`);
      if (typeof item.claim !== 'string') errors.push(`${ctx}.claim must be string`);
      if (typeof item.quote !== 'string') errors.push(`${ctx}.quote must be string`);
    });
  }

  if (errors.length > 0) {
    throw new LlmProviderError({
      code: 'SCHEMA_VALIDATION_ERROR',
      statusCode: 502,
      message: `Extraction JSON failed schema validation: ${errors.slice(0, 3).join('; ')}`,
    });
  }

  return data;
}
