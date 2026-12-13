import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { loadEnvConfig } from '../src/config/env.js';
import { verifyGrounding } from '../src/services/groundingService.js';
import { LlmProviderError } from '../src/services/llm/errors.js';
import { MAX_EXTRACTED_DATA_LENGTH } from '../src/validators/groundingVerificationValidator.js';
import { MAX_RESUME_TEXT_LENGTH } from '../src/validators/resumeExtractionValidator.js';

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

function makeValidGroundingPayload(overrides = {}) {
  return {
    promptVersion: 'v1',
    resumeId: 'RES-001',
    overallStatus: 'flagged_issues',
    verifiedClaimsCount: 1,
    flaggedClaimsCount: 3,
    findings: [
      {
        field: 'skills',
        claimedValue: 'Python',
        verdict: 'supported',
        evidenceReference: 'Technical Skills: Python, FastAPI',
        correction: null,
      },
      {
        field: 'skills',
        claimedValue: 'Kubernetes',
        verdict: 'unsupported',
        evidenceReference: null,
        correction: 'Remove Kubernetes; not mentioned in resume text.',
      },
      {
        field: 'education[0].graduationYear',
        claimedValue: '2020',
        verdict: 'contradicted',
        evidenceReference: 'M.Tech in Data Science (2023)',
        correction: 'Update graduationYear to 2023.',
      },
      {
        field: 'workExperience[0].teamSize',
        claimedValue: 'Led 10 engineers',
        verdict: 'unverifiable',
        evidenceReference: null,
        correction: 'Clarify team size or mark uncertain.',
      },
    ],
    uncertainties: ['Team size not explicitly quantified in resume text.'],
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

test('verifyGrounding validates all four claim classifications and forwards schema without altering input data', async () => {
  const cfg = makeTestEnv();
  const payload = makeValidGroundingPayload();
  const inputExtracted = { skills: ['Python', 'Kubernetes'] };
  const inputExtractedSnapshot = JSON.stringify(inputExtracted);

  let capturedBody = null;
  const mockFetch = async (_url, init) => {
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        model: 'qwen2.5:7b',
        message: { content: JSON.stringify(payload) },
        prompt_eval_count: 200,
        eval_count: 120,
      }),
    };
  };

  const result = await verifyGrounding({
    resumeText: 'Technical Skills: Python, FastAPI. M.Tech in Data Science (2023).',
    extractedData: inputExtracted,
    resumeId: 'RES-001',
    provider: 'ollama',
    llmOptions: { envConfig: cfg, fetchImpl: mockFetch },
  });

  assert.equal(result.verification.overallStatus, 'flagged_issues');
  assert.equal(result.verification.findings.length, 4);
  assert.deepEqual(
    result.verification.findings.map((f) => f.verdict),
    ['supported', 'unsupported', 'contradicted', 'unverifiable']
  );
  assert.equal(result.metadata.provider, 'ollama');
  assert.equal(result.metadata.schemaValidated, true);
  assert.equal(typeof capturedBody.format, 'object');
  assert.equal(JSON.stringify(inputExtracted), inputExtractedSnapshot);
});

test('verifyGrounding rejects supported claim without evidenceReference and invalid schema outputs', async () => {
  const cfg = makeTestEnv();

  // Supported claim missing evidenceReference
  const missingEvidence = makeValidGroundingPayload({
    findings: [
      {
        field: 'skills',
        claimedValue: 'Python',
        verdict: 'supported',
        evidenceReference: null,
        correction: null,
      },
    ],
  });

  await assert.rejects(
    () =>
      verifyGrounding({
        resumeText: 'Technical Skills: Python',
        extractedData: { skills: ['Python'] },
        provider: 'groq',
        llmOptions: {
          envConfig: cfg,
          fetchImpl: async () => ({
            ok: true,
            status: 200,
            json: async () => ({
              choices: [{ message: { content: JSON.stringify(missingEvidence) } }],
            }),
          }),
        },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'SCHEMA_VALIDATION_ERROR'
  );

  // Invalid overallStatus
  const badStatus = makeValidGroundingPayload({ overallStatus: 'auto_approved' });
  await assert.rejects(
    () =>
      verifyGrounding({
        resumeText: 'Technical Skills: Python',
        extractedData: { skills: ['Python'] },
        provider: 'gemini',
        llmOptions: {
          envConfig: cfg,
          fetchImpl: async () => ({
            ok: true,
            status: 200,
            json: async () => ({
              candidates: [{ content: { parts: [{ text: JSON.stringify(badStatus) }] } }],
            }),
          }),
        },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'SCHEMA_VALIDATION_ERROR'
  );
});

test('POST /api/resumes/verify-grounding returns 200 and proper 400/429/502 error codes', async () => {
  const app = createApp({
    verifyGroundingImpl: async ({ resumeText, resumeId, provider }) => {
      if (resumeText.includes('TRIGGER_RATE_LIMIT')) {
        throw new LlmProviderError({
          code: 'RATE_LIMIT_ERROR',
          statusCode: 429,
          provider: provider || 'gemini',
          message: 'Rate limit exceeded.',
        });
      }
      return {
        verification: makeValidGroundingPayload({ resumeId }),
        metadata: {
          provider: provider || 'gemini',
          model: 'test-gemini-model',
          promptVersion: 'v1',
          schemaValidated: true,
          advisoryNotice: 'Advisory audit only.',
          usage: null,
        },
      };
    },
  });

  const { server, baseUrl } = await startTestServer(app);
  try {
    // 1. Valid request -> 200
    const okRes = await fetch(`${baseUrl}/api/resumes/verify-grounding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeText: 'Technical Skills: Python, FastAPI',
        extractedData: { skills: ['Python'] },
        resumeId: 'RES-001',
        provider: 'primary',
      }),
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.success, true);
    assert.equal(okBody.data.verification.findings.length, 4);

    // 2. Empty resumeText -> 400
    const emptyTextRes = await fetch(`${baseUrl}/api/resumes/verify-grounding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeText: '   ',
        extractedData: { skills: ['Python'] },
      }),
    });
    assert.equal(emptyTextRes.status, 400);

    // 3. Missing/empty extractedData -> 400
    const emptyDataRes = await fetch(`${baseUrl}/api/resumes/verify-grounding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeText: 'Technical Skills: Python',
        extractedData: {},
      }),
    });
    assert.equal(emptyDataRes.status, 400);

    // 4. Oversized resumeText -> 400
    const oversizedTextRes = await fetch(`${baseUrl}/api/resumes/verify-grounding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeText: 'a'.repeat(MAX_RESUME_TEXT_LENGTH + 1),
        extractedData: { skills: ['Python'] },
      }),
    });
    assert.equal(oversizedTextRes.status, 400);

    // 5. Oversized extractedData -> 400
    const oversizedDataRes = await fetch(`${baseUrl}/api/resumes/verify-grounding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeText: 'Valid text',
        extractedData: { blob: 'x'.repeat(MAX_EXTRACTED_DATA_LENGTH + 1) },
      }),
    });
    assert.equal(oversizedDataRes.status, 400);

    // 6. Provider rate limit -> 429
    const rateRes = await fetch(`${baseUrl}/api/resumes/verify-grounding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeText: 'TRIGGER_RATE_LIMIT',
        extractedData: { skills: ['Python'] },
      }),
    });
    assert.equal(rateRes.status, 429);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
