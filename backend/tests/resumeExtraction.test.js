import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { loadEnvConfig } from '../src/config/env.js';
import { extractResume } from '../src/services/extractionService.js';
import { LlmProviderError } from '../src/services/llm/errors.js';
import { MAX_RESUME_TEXT_LENGTH } from '../src/validators/resumeExtractionValidator.js';

function makeTestEnv() {
  return loadEnvConfig({
    PRIMARY_LLM_PROVIDER: 'gemini',
    PRIMARY_LLM_MODEL: 'test-gemini-model',
    GEMINI_API_KEY: 'mock-gemini-key',
    SECONDARY_LLM_PROVIDER: 'groq',
    SECONDARY_LLM_MODEL: 'test-groq-model',
    GROQ_API_KEY: 'mock-groq-key',
    LLM_TEMPERATURE: '0.1',
    LLM_MAX_TOKENS: '2048',
    LLM_TIMEOUT_MS: '5000',
  });
}

function makeValidExtractionPayload(overrides = {}) {
  return {
    promptVersion: 'v1',
    resumeId: 'RES-001',
    profileSummary: 'Backend engineer with Node.js and MongoDB experience.',
    education: [
      {
        degree: 'B.Tech in Computer Science',
        institution: 'PICT Pune',
        graduationYear: '2022',
        evidence: 'B.Tech in Computer Science, PICT Pune (2022)',
      },
    ],
    skills: ['Node.js', 'MongoDB'],
    workExperience: [
      {
        role: 'Backend Engineer',
        company: 'DeccanFin, Pune',
        duration: '2022 - Present',
        years: 3.0,
        highlights: ['Built REST APIs in Node.js'],
        evidence: 'Backend Engineer at DeccanFin, Pune (2022 - Present)',
      },
    ],
    projects: [
      {
        name: 'Audit Engine',
        description: 'Event logging service',
        evidence: 'Audit Engine: Event logging service',
      },
    ],
    certifications: [],
    evidenceQuotes: [
      {
        field: 'skills',
        claim: 'Node.js',
        quote: 'Built REST APIs in Node.js',
      },
    ],
    missingFields: ['certifications'],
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

test('extractResume validates valid schema, preserves missingFields/uncertainties, and sets groundingVerified=false', async () => {
  const cfg = makeTestEnv();
  const payload = makeValidExtractionPayload();

  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
      usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 80, totalTokenCount: 180 },
    }),
  });

  const result = await extractResume({
    resumeText: 'Sample resume text with Node.js and MongoDB.',
    resumeId: 'RES-001',
    provider: 'gemini',
    llmOptions: { envConfig: cfg, fetchImpl: mockFetch },
  });

  assert.equal(result.extraction.resumeId, 'RES-001');
  assert.deepEqual(result.extraction.missingFields, ['certifications']);
  assert.equal(result.metadata.provider, 'gemini');
  assert.equal(result.metadata.schemaValidated, true);
  assert.equal(result.metadata.groundingVerified, false);
});

test('extractResume rejects schema-invalid JSON with SCHEMA_VALIDATION_ERROR', async () => {
  const cfg = makeTestEnv();
  const incompletePayload = {
    promptVersion: 'v1',
    resumeId: 'RES-001',
    skills: ['Node.js'],
    // missing required fields like education, workExperience, etc.
  };

  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify(incompletePayload) } }],
    }),
  });

  await assert.rejects(
    () =>
      extractResume({
        resumeText: 'Sample resume text.',
        provider: 'groq',
        llmOptions: { envConfig: cfg, fetchImpl: mockFetch },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'SCHEMA_VALIDATION_ERROR' && err.statusCode === 502
  );
});

test('POST /api/resumes/extract returns 200 for valid request and 400/429/502 for validation or provider errors', async () => {
  const cfg = makeTestEnv();

  const app = createApp({
    extractResumeImpl: async ({ resumeText, resumeId, provider }) => {
      if (resumeText.includes('TRIGGER_RATE_LIMIT')) {
        throw new LlmProviderError({
          code: 'RATE_LIMIT_ERROR',
          statusCode: 429,
          provider: provider || 'gemini',
          message: 'Rate limit exceeded.',
        });
      }
      if (resumeText.includes('TRIGGER_INVALID_JSON')) {
        return extractResume({
          resumeText,
          resumeId,
          provider: 'groq',
          llmOptions: {
            envConfig: cfg,
            fetchImpl: async () => ({
              ok: true,
              status: 200,
              json: async () => ({
                choices: [{ message: { content: '{bad-json' } }],
              }),
            }),
          },
        });
      }
      return {
        extraction: makeValidExtractionPayload({ resumeId }),
        metadata: {
          provider: provider || 'gemini',
          model: 'test-gemini-model',
          promptVersion: 'v1',
          schemaValidated: true,
          groundingVerified: false,
          usage: null,
        },
      };
    },
  });

  const { server, baseUrl } = await startTestServer(app);
  try {
    // 1. Valid request -> 200
    const okRes = await fetch(`${baseUrl}/api/resumes/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeText: 'Aarav Sharma - Backend Engineer with Node.js and MongoDB.',
        resumeId: 'RES-001',
        provider: 'primary',
      }),
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.success, true);
    assert.equal(okBody.data.metadata.groundingVerified, false);

    // 2. Empty input -> 400
    const emptyRes = await fetch(`${baseUrl}/api/resumes/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeText: '   ' }),
    });
    assert.equal(emptyRes.status, 400);

    // 3. Oversized input -> 400
    const oversizedRes = await fetch(`${baseUrl}/api/resumes/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeText: 'a'.repeat(MAX_RESUME_TEXT_LENGTH + 1) }),
    });
    assert.equal(oversizedRes.status, 400);

    // 4. Invalid provider -> 400
    const badProvRes = await fetch(`${baseUrl}/api/resumes/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeText: 'Valid text', provider: 'openai' }),
    });
    assert.equal(badProvRes.status, 400);

    // 5. Provider rate limit -> 429
    const rateRes = await fetch(`${baseUrl}/api/resumes/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeText: 'TRIGGER_RATE_LIMIT' }),
    });
    assert.equal(rateRes.status, 429);

    // 6. Invalid JSON from LLM -> 502
    const invalidJsonRes = await fetch(`${baseUrl}/api/resumes/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeText: 'TRIGGER_INVALID_JSON' }),
    });
    assert.equal(invalidJsonRes.status, 502);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('extractResume forwards resume_extraction.schema.json to Ollama format and keeps post-validation strict', async () => {
  const cfg = makeTestEnv({
    OLLAMA_BASE_URL: 'http://localhost:11434',
    OLLAMA_MODEL: 'qwen2.5:7b',
  });

  let capturedBody = null;
  const validPayload = makeValidExtractionPayload();

  const mockFetch = async (_url, init) => {
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        model: 'qwen2.5:7b',
        message: { content: JSON.stringify(validPayload) },
        prompt_eval_count: 150,
        eval_count: 90,
      }),
    };
  };

  const result = await extractResume({
    resumeText: 'Sample resume text with Node.js and MongoDB.',
    resumeId: 'RES-001',
    provider: 'ollama',
    llmOptions: { envConfig: cfg, fetchImpl: mockFetch },
  });

  assert.equal(result.metadata.provider, 'ollama');
  assert.equal(result.metadata.schemaValidated, true);
  assert.equal(typeof capturedBody.format, 'object');
  assert.notEqual(capturedBody.format, 'json');
  assert.equal(capturedBody.format.title, 'ResumeExtractionV1');
  assert.equal(capturedBody.format.properties.certifications.type, 'array');
  assert.equal(capturedBody.format.properties.education.type, 'array');
  assert.ok(
    capturedBody.format.properties.workExperience.items.required.includes('role')
  );

  // Verify invalid Ollama output is still rejected by post-generation validator
  const invalidOllamaPayload = {
    ...validPayload,
    certifications: 'None',
    education: {},
    workExperience: [{ company: 'DeccanFin', duration: '2022', years: 3, highlights: [], evidence: 'x' }],
  };

  await assert.rejects(
    () =>
      extractResume({
        resumeText: 'Sample resume text.',
        resumeId: 'RES-001',
        provider: 'ollama',
        llmOptions: {
          envConfig: cfg,
          fetchImpl: async () => ({
            ok: true,
            status: 200,
            json: async () => ({
              model: 'qwen2.5:7b',
              message: { content: JSON.stringify(invalidOllamaPayload) },
            }),
          }),
        },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'SCHEMA_VALIDATION_ERROR'
  );
});
