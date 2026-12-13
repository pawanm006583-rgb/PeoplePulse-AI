import { LlmProviderError } from '../services/llm/errors.js';
import {
  ALLOWED_PROVIDERS,
  RequestValidationError,
} from './resumeExtractionValidator.js';

export const ALLOWED_WORK_ARRANGEMENTS = new Set(['On-site', 'Hybrid', 'Remote']);
export const MAX_SHORT_FIELD_LENGTH = 200;
export const MAX_SKILLS_COUNT = 30;
export const MAX_SKILL_LENGTH = 80;
export const MAX_ADDITIONAL_REQUIREMENTS_LENGTH = 2000;

function validateStringField(value, fieldName, { required = true, maxLength = MAX_SHORT_FIELD_LENGTH } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw new RequestValidationError(`${fieldName} is required and must be a non-empty string.`);
    }
    return '';
  }
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new RequestValidationError(`${fieldName} must be a non-empty string.`);
  }
  if (value.length > maxLength) {
    throw new RequestValidationError(
      `${fieldName} exceeds maximum allowed length of ${maxLength} characters.`
    );
  }
  return value.trim();
}

function validateSkillsArray(value, fieldName, { required = true } = {}) {
  if (value === undefined || value === null) {
    if (required) {
      throw new RequestValidationError(`${fieldName} is required and must be a non-empty array of strings.`);
    }
    return [];
  }
  if (!Array.isArray(value)) {
    throw new RequestValidationError(`${fieldName} must be an array of strings.`);
  }
  if (required && value.length === 0) {
    throw new RequestValidationError(`${fieldName} must contain at least one skill.`);
  }
  if (value.length > MAX_SKILLS_COUNT) {
    throw new RequestValidationError(`${fieldName} cannot exceed ${MAX_SKILLS_COUNT} items.`);
  }
  return value.map((item, idx) => {
    if (typeof item !== 'string' || item.trim().length === 0) {
      throw new RequestValidationError(`${fieldName}[${idx}] must be a non-empty string.`);
    }
    if (item.length > MAX_SKILL_LENGTH) {
      throw new RequestValidationError(
        `${fieldName}[${idx}] exceeds maximum length of ${MAX_SKILL_LENGTH} characters.`
      );
    }
    return item.trim();
  });
}

export function validateGenerateJobRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestValidationError('Request body must be a JSON object.');
  }

  const jobTitle = validateStringField(body.jobTitle, 'jobTitle', { required: true });
  const department = validateStringField(body.department, 'department', { required: true });

  const rawExp = body.experienceRange !== undefined ? body.experienceRange : body.experienceLevel;
  const experienceRange = validateStringField(rawExp, 'experienceRange', { required: true });

  const requiredSkills = validateSkillsArray(body.requiredSkills, 'requiredSkills', { required: true });
  const preferredSkills = validateSkillsArray(body.preferredSkills, 'preferredSkills', { required: false });

  const location =
    body.location === undefined || body.location === null || body.location === ''
      ? 'Pune'
      : validateStringField(body.location, 'location', { required: true });

  const workArrangement =
    body.workArrangement === undefined || body.workArrangement === null || body.workArrangement === ''
      ? 'Hybrid'
      : body.workArrangement;

  if (typeof workArrangement !== 'string' || !ALLOWED_WORK_ARRANGEMENTS.has(workArrangement)) {
    throw new RequestValidationError(
      'workArrangement must be one of: On-site, Hybrid, Remote.'
    );
  }

  const additionalRequirements = validateStringField(
    body.additionalRequirements,
    'additionalRequirements',
    { required: false, maxLength: MAX_ADDITIONAL_REQUIREMENTS_LENGTH }
  );

  let normalizedProvider;
  if (body.provider !== undefined && body.provider !== null && body.provider !== '') {
    if (typeof body.provider !== 'string' || !ALLOWED_PROVIDERS.has(body.provider.toLowerCase())) {
      throw new RequestValidationError(
        'provider must be one of: primary, secondary, gemini, groq, ollama.'
      );
    }
    normalizedProvider = body.provider.toLowerCase();
  }

  return {
    jobTitle,
    department,
    experienceRange,
    requiredSkills,
    preferredSkills,
    location,
    workArrangement,
    additionalRequirements,
    provider: normalizedProvider,
  };
}

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function isStringArray(val, { minItems = 0 } = {}) {
  return (
    Array.isArray(val) &&
    val.length >= minItems &&
    val.every((item) => typeof item === 'string')
  );
}

export function validateJobDescriptionAgainstSchema(data, schema) {
  const errors = [];

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new LlmProviderError({
      code: 'SCHEMA_VALIDATION_ERROR',
      statusCode: 502,
      message: 'Job description output must be a JSON object.',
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

  if (data.promptVersion !== 'v1') errors.push('root.promptVersion must be "v1"');
  if (!isNonEmptyString(data.jobTitle)) errors.push('root.jobTitle must be a non-empty string');
  if (!isNonEmptyString(data.department)) errors.push('root.department must be a non-empty string');
  if (!isNonEmptyString(data.location)) errors.push('root.location must be a non-empty string');
  if (!ALLOWED_WORK_ARRANGEMENTS.has(data.workArrangement)) {
    errors.push('root.workArrangement must be On-site, Hybrid, or Remote');
  }
  if (!isNonEmptyString(data.experienceRange)) {
    errors.push('root.experienceRange must be a non-empty string');
  }
  if (!isNonEmptyString(data.jobOverview)) {
    errors.push('root.jobOverview must be a non-empty string');
  }
  if (!isStringArray(data.responsibilities, { minItems: 1 })) {
    errors.push('root.responsibilities must be a non-empty array of strings');
  }
  if (!isStringArray(data.requiredSkills, { minItems: 1 })) {
    errors.push('root.requiredSkills must be a non-empty array of strings');
  }
  if (!isStringArray(data.preferredSkills)) {
    errors.push('root.preferredSkills must be an array of strings');
  }
  if (!isStringArray(data.qualifications, { minItems: 1 })) {
    errors.push('root.qualifications must be a non-empty array of strings');
  }
  if (!isNonEmptyString(data.experienceRequirements)) {
    errors.push('root.experienceRequirements must be a non-empty string');
  }
  if (!isStringArray(data.missingInputs)) {
    errors.push('root.missingInputs must be an array of strings');
  }
  if (!isStringArray(data.uncertainties)) {
    errors.push('root.uncertainties must be an array of strings');
  }

  if (errors.length > 0) {
    throw new LlmProviderError({
      code: 'SCHEMA_VALIDATION_ERROR',
      statusCode: 502,
      message: `Job description JSON failed schema validation: ${errors.slice(0, 3).join('; ')}`,
    });
  }

  return data;
}
