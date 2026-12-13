import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { loadEnvConfig } from '../src/config/env.js';
import { matchCandidate } from '../src/services/matchingService.js';
import { generateRecruiterSummary } from '../src/services/recruiterSummaryService.js';
import { LlmProviderError } from '../src/services/llm/errors.js';
import { MAX_JSON_PAYLOAD_LENGTH } from '../src/validators/matchingValidator.js';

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

function makeValidMatchPayload(overrides = {}) {
  return {
    promptVersion: 'v1',
    jobId: 'JOB-01',
    resumeId: 'RES-001',
    blindEvaluation: true,
    overallScore: 84,
    requiredSkillsEvaluation: {
      score: 85,
      matched: ['Python', 'SQL'],
      missing: ['FastAPI'],
    },
    preferredSkillsEvaluation: {
      score: 50,
      matched: ['Git'],
      missing: ['Docker'],
    },
    educationEvaluation: {
      status: 'met',
      rationale: 'M.Tech in Data Science satisfies CS/AI degree requirement.',
    },
    experienceEvaluation: {
      status: 'uncertain',
      candidateYears: 2.8,
      rationale: 'Meets years, but FastAPI production depth is unclear.',
    },
    evidenceExplanations: ['2.8 years in Data & AI using Python and SQL.'],
    missingQualifications: ['FastAPI', 'Docker'],
    uncertainties: ['FastAPI production depth not specified.'],
    aiDecisionNotice: 'Advisory evaluation only; human recruiter makes all final hiring decisions.',
    ...overrides,
  };
}

function makeValidSummaryPayload(overrides = {}) {
  return {
    promptVersion: 'v1',
    resumeId: 'RES-001',
    jobId: 'JOB-01',
    executiveSummary: 'Strong Data & AI foundation with Python and SQL; missing FastAPI.',
    strengths: [
      {
        point: 'Relevant AI Evaluation Experience',
        evidence: 'Built counterfactual evaluation harness in Python.',
      },
    ],
    gaps: ['No FastAPI experience stated'],
    uncertainties: ['Scale of production SQL workloads not quantified'],
    followUpQuestions: ['Describe your experience building Python REST APIs.'],
    humanOversightNotice: 'Advisory summary only; the human recruiter makes the final hiring decision.',
    ...overrides,
  };
}

async function startTestServer(app) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

test('matchCandidate strips identity fields (blind evaluation), forwards schema, and handles missing qualifications', async () => {
  const cfg = makeTestEnv();
  let capturedBody = null;

  const result = await matchCandidate({
    candidateProfile: {
      fullName: 'Pooja Pawar',
      genderPresentation: 'female',
      pronouns: 'she/her',
      photo: 'https://example.com/photo.jpg',
      skills: ['Python', 'SQL', 'Git'],
      profileSummary: 'Pooja Pawar is an AI Engineer.',
    },
    jobDescription: {
      jobTitle: 'AI Engineer',
      requiredSkills: ['Python', 'SQL', 'FastAPI'],
      preferredSkills: ['Git', 'Docker'],
    },
    resumeId: 'RES-001',
    jobId: 'JOB-01',
    provider: 'ollama',
    llmOptions: {
      envConfig: cfg,
      fetchImpl: async (_url, init) => {
        capturedBody = JSON.parse(init.body);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            model: 'qwen2.5:7b',
            message: { content: JSON.stringify(makeValidMatchPayload()) },
          }),
        };
      },
    },
  });

  const sentPrompt = capturedBody.messages[1].content;
  assert.equal(sentPrompt.includes('Pooja Pawar'), false);
  assert.equal(sentPrompt.includes('she/her'), false);
  assert.equal(sentPrompt.includes('photo.jpg'), false);
  assert.equal(result.metadata.blindEvaluation, true);
  assert.ok(result.metadata.strippedIdentityFields.includes('fullName'));
  assert.deepEqual(result.match.missingQualifications, ['FastAPI', 'Docker']);
  assert.equal(typeof capturedBody.format, 'object');
});

test('generateRecruiterSummary validates output and rejects invalid schema or malformed JSON', async () => {
  const cfg = makeTestEnv();

  const okRes = await generateRecruiterSummary({
    candidateProfile: { fullName: 'Pooja Pawar', skills: ['Python', 'SQL'] },
    matchResult: makeValidMatchPayload(),
    resumeId: 'RES-001',
    jobId: 'JOB-01',
    provider: 'groq',
    llmOptions: {
      envConfig: cfg,
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify(makeValidSummaryPayload()) } }],
        }),
      }),
    },
  });

  assert.equal(okRes.summary.strengths.length, 1);
  assert.equal(okRes.metadata.requiresHumanDecision, true);

  // Invalid schema (missing humanOversightNotice)
  const badSummary = makeValidSummaryPayload({ humanOversightNotice: '' });
  await assert.rejects(
    () =>
      generateRecruiterSummary({
        candidateProfile: { skills: ['Python'] },
        matchResult: makeValidMatchPayload(),
        provider: 'gemini',
        llmOptions: {
          envConfig: cfg,
          fetchImpl: async () => ({
            ok: true,
            status: 200,
            json: async () => ({
              candidates: [{ content: { parts: [{ text: JSON.stringify(badSummary) }] } }],
            }),
          }),
        },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'SCHEMA_VALIDATION_ERROR'
  );

  // Malformed JSON
  await assert.rejects(
    () =>
      generateRecruiterSummary({
        candidateProfile: { skills: ['Python'] },
        matchResult: makeValidMatchPayload(),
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
      }),
    (err) => err instanceof LlmProviderError && err.code === 'INVALID_JSON_ERROR'
  );
});

test('POST /api/matching/run and POST /api/recruiter/summarize return proper 200/400/429 status codes', async () => {
  const app = createApp({
    matchCandidateImpl: async (input) => {
      if (input.resumeId === 'TRIGGER_429') {
        throw new LlmProviderError({
          code: 'RATE_LIMIT_ERROR',
          statusCode: 429,
          provider: 'gemini',
          message: 'Rate limit exceeded.',
        });
      }
      return {
        match: makeValidMatchPayload(),
        metadata: { provider: 'gemini', model: 'test-gemini', blindEvaluation: true },
      };
    },
    summarizeImpl: async () => ({
      summary: makeValidSummaryPayload(),
      metadata: { provider: 'groq', model: 'test-groq', requiresHumanDecision: true },
    }),
  });

  const { server, baseUrl } = await startTestServer(app);
  try {
    // Valid match -> 200
    const mOk = await fetch(`${baseUrl}/api/matching/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidateProfile: { skills: ['Python'] },
        jobDescription: { jobTitle: 'AI Engineer' },
      }),
    });
    assert.equal(mOk.status, 200);

    // Empty candidateProfile -> 400
    const mEmpty = await fetch(`${baseUrl}/api/matching/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidateProfile: {},
        jobDescription: { jobTitle: 'AI Engineer' },
      }),
    });
    assert.equal(mEmpty.status, 400);

    // Oversized candidateProfile -> 400
    const mOver = await fetch(`${baseUrl}/api/matching/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidateProfile: { blob: 'x'.repeat(MAX_JSON_PAYLOAD_LENGTH + 1) },
        jobDescription: { jobTitle: 'AI Engineer' },
      }),
    });
    assert.equal(mOver.status, 400);

    // Provider rate limit -> 429
    const m429 = await fetch(`${baseUrl}/api/matching/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidateProfile: { skills: ['Python'] },
        jobDescription: { jobTitle: 'AI Engineer' },
        resumeId: 'TRIGGER_429',
      }),
    });
    assert.equal(m429.status, 429);

    // Valid recruiter summary -> 200
    const sOk = await fetch(`${baseUrl}/api/recruiter/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidateProfile: { skills: ['Python'] },
        matchResult: { overallScore: 84 },
      }),
    });
    assert.equal(sOk.status, 200);

    // Missing matchResult -> 400
    const sBad = await fetch(`${baseUrl}/api/recruiter/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidateProfile: { skills: ['Python'] },
      }),
    });
    assert.equal(sBad.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
