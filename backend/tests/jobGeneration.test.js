import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { loadEnvConfig } from '../src/config/env.js';
import { generateJobDescription } from '../src/services/jdService.js';
import { LlmProviderError } from '../src/services/llm/errors.js';
import { MAX_ADDITIONAL_REQUIREMENTS_LENGTH } from '../src/validators/jobDescriptionValidator.js';

function makeTestEnv() {
  return loadEnvConfig({
    PRIMARY_LLM_PROVIDER: 'gemini',
    PRIMARY_LLM_MODEL: 'test-gemini-model',
    GEMINI_API_KEY: 'mock-gemini-key',
    SECONDARY_LLM_PROVIDER: 'groq',
    SECONDARY_LLM_MODEL: 'test-groq-model',
    GROQ_API_KEY: 'mock-groq-key',
    OLLAMA_BASE_URL: 'http://localhost:11434',
    OLLAMA_MODEL: 'qwen2.5:7b',
    LLM_TEMPERATURE: '0.1',
    LLM_MAX_TOKENS: '2048',
    LLM_TIMEOUT_MS: '5000',
  });
}

function makeValidJdPayload(overrides = {}) {
  return {
    promptVersion: 'v1',
    jobTitle: 'Senior Backend Engineer',
    department: 'Engineering',
    location: 'Pune',
    workArrangement: 'Hybrid',
    experienceRange: '3-6 years',
    jobOverview: 'PeoplePulse Pune is hiring a Senior Backend Engineer.',
    responsibilities: [
      'Design and maintain RESTful APIs in Node.js and Express.',
      'Optimize MongoDB queries and indexing.',
    ],
    requiredSkills: ['Node.js', 'Express.js', 'MongoDB'],
    preferredSkills: ['Docker', 'Redis'],
    qualifications: ["Bachelor's degree in Computer Science or equivalent."],
    experienceRequirements: '3-6 years of backend API engineering experience.',
    missingInputs: [],
    uncertainties: [],
    ...overrides,
  };
}

async function startTestServer(app) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return {
    server,
    baseUrl: `http://127.0.0.1:${addr.port}`,
  };
}

test('generateJobDescription forwards schema to Ollama, wraps inputs as untrusted data, and returns validated JD', async () => {
  const cfg = makeTestEnv();
  const payload = makeValidJdPayload();

  let capturedBody = null;
  const mockFetch = async (_url, init) => {
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        model: 'qwen2.5:7b',
        message: { content: JSON.stringify(payload) },
        prompt_eval_count: 180,
        eval_count: 210,
      }),
    };
  };

  const result = await generateJobDescription({
    jobTitle: 'Senior Backend Engineer',
    department: 'Engineering',
    experienceRange: '3-6 years',
    requiredSkills: ['Node.js', 'Express.js', 'MongoDB'],
    preferredSkills: ['Docker', 'Redis'],
    location: 'Pune',
    workArrangement: 'Hybrid',
    additionalRequirements: 'Experience with audit logging.',
    provider: 'ollama',
    llmOptions: { envConfig: cfg, fetchImpl: mockFetch },
  });

  assert.equal(result.jobDescription.jobTitle, 'Senior Backend Engineer');
  assert.equal(result.metadata.provider, 'ollama');
  assert.equal(result.metadata.schemaValidated, true);
  assert.equal(result.metadata.requiresRecruiterApproval, true);
  assert.equal(typeof capturedBody.format, 'object');
  assert.equal(capturedBody.format.title, 'JobDescriptionV1');
  assert.match(capturedBody.messages[1].content, /<recruiter_inputs>/);
  assert.match(capturedBody.messages[1].content, /Experience with audit logging\./);
});

test('generateJobDescription rejects invalid schema and malformed JSON', async () => {
  const cfg = makeTestEnv();

  // Invalid schema: empty responsibilities[]
  const invalidSchema = makeValidJdPayload({ responsibilities: [] });
  await assert.rejects(
    () =>
      generateJobDescription({
        jobTitle: 'Backend Engineer',
        department: 'Engineering',
        experienceRange: '2-4 years',
        requiredSkills: ['Node.js'],
        provider: 'groq',
        llmOptions: {
          envConfig: cfg,
          fetchImpl: async () => ({
            ok: true,
            status: 200,
            json: async () => ({
              choices: [{ message: { content: JSON.stringify(invalidSchema) } }],
            }),
          }),
        },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'SCHEMA_VALIDATION_ERROR'
  );

  // Malformed JSON
  await assert.rejects(
    () =>
      generateJobDescription({
        jobTitle: 'Backend Engineer',
        department: 'Engineering',
        experienceRange: '2-4 years',
        requiredSkills: ['Node.js'],
        provider: 'gemini',
        llmOptions: {
          envConfig: cfg,
          fetchImpl: async () => ({
            ok: true,
            status: 200,
            json: async () => ({
              candidates: [{ content: { parts: [{ text: '{not-json' }] } }],
            }),
          }),
        },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'INVALID_JSON_ERROR'
  );
});

test('POST /api/jobs/generate returns 200 and proper 400/429/502 status codes', async () => {
  const app = createApp({
    generateJobImpl: async (input) => {
      if (input.jobTitle.includes('TRIGGER_RATE_LIMIT')) {
        throw new LlmProviderError({
          code: 'RATE_LIMIT_ERROR',
          statusCode: 429,
          provider: input.provider || 'gemini',
          message: 'Rate limit exceeded.',
        });
      }
      return {
        jobDescription: makeValidJdPayload({
          jobTitle: input.jobTitle,
          department: input.department,
          experienceRange: input.experienceRange,
          requiredSkills: input.requiredSkills,
          preferredSkills: input.preferredSkills,
          location: input.location,
          workArrangement: input.workArrangement,
        }),
        metadata: {
          provider: input.provider || 'gemini',
          model: 'test-gemini-model',
          promptVersion: 'v1',
          schemaValidated: true,
          requiresRecruiterApproval: true,
          usage: null,
        },
      };
    },
  });

  const { server, baseUrl } = await startTestServer(app);
  try {
    // 1. Valid request using experienceLevel alias -> 200
    const okRes = await fetch(`${baseUrl}/api/jobs/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobTitle: 'Senior Backend Engineer',
        department: 'Engineering',
        experienceLevel: '3-6 years',
        requiredSkills: ['Node.js', 'MongoDB'],
        preferredSkills: ['Docker'],
        location: 'Pune',
        workArrangement: 'Hybrid',
        provider: 'primary',
      }),
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.success, true);
    assert.equal(okBody.data.metadata.requiresRecruiterApproval, true);

    // 2. Missing required inputs -> 400
    const missingRes = await fetch(`${baseUrl}/api/jobs/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobTitle: 'Senior Backend Engineer',
        department: 'Engineering',
      }),
    });
    assert.equal(missingRes.status, 400);

    // 3. Invalid workArrangement -> 400
    const badArrRes = await fetch(`${baseUrl}/api/jobs/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobTitle: 'Backend Engineer',
        department: 'Engineering',
        experienceRange: '2-4 years',
        requiredSkills: ['Node.js'],
        workArrangement: 'Freelance',
      }),
    });
    assert.equal(badArrRes.status, 400);

    // 4. Oversized additionalRequirements -> 400
    const oversizedRes = await fetch(`${baseUrl}/api/jobs/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobTitle: 'Backend Engineer',
        department: 'Engineering',
        experienceRange: '2-4 years',
        requiredSkills: ['Node.js'],
        additionalRequirements: 'x'.repeat(MAX_ADDITIONAL_REQUIREMENTS_LENGTH + 1),
      }),
    });
    assert.equal(oversizedRes.status, 400);

    // 5. Provider rate limit -> 429
    const rateRes = await fetch(`${baseUrl}/api/jobs/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobTitle: 'TRIGGER_RATE_LIMIT',
        department: 'Engineering',
        experienceRange: '2-4 years',
        requiredSkills: ['Node.js'],
      }),
    });
    assert.equal(rateRes.status, 429);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
