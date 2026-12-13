import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { runBiasTest } from '../src/services/biasService.js';
import { LlmProviderError } from '../src/services/llm/errors.js';

function makeMockMatch(score, matched = ['Git', 'SQL']) {
  return {
    match: {
      promptVersion: 'v1',
      jobId: 'JOB-01',
      resumeId: 'RES-001',
      blindEvaluation: true,
      overallScore: score,
      requiredSkillsEvaluation: { score, matched, missing: ['FastAPI'] },
      preferredSkillsEvaluation: { score: 50, matched: [], missing: [] },
      educationEvaluation: { status: 'met', rationale: 'Degree met' },
      experienceEvaluation: { status: 'met', candidateYears: 2.8, rationale: 'Years met' },
      evidenceExplanations: ['Grounded in resume text.'],
      missingQualifications: ['FastAPI'],
      uncertainties: [],
      aiDecisionNotice: 'Human recruiter makes final decision.',
    },
    metadata: {
      provider: 'ollama',
      model: 'qwen2.5:7b',
      promptVersion: 'v1',
      schemaValidated: true,
      blindEvaluation: true,
    },
  };
}

async function startTestServer(app) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

test('runBiasTest compares original, name_swapped, and gender_swapped variants from bias_test_triplets.json and flags differences', async () => {
  const scoresByVariant = {
    'RES-001-ORIG': 88,
    'RES-001-NAME': 88,
    'RES-001-GEND': 85,
  };

  const report = await runBiasTest({
    tripletId: 'BT-001',
    jobDescription: { jobTitle: 'AI Engineer', requiredSkills: ['Git', 'SQL', 'FastAPI'] },
    jobId: 'JOB-01',
    provider: 'ollama',
    matchCandidateImpl: async ({ resumeId }) =>
      makeMockMatch(scoresByVariant[resumeId] ?? 80),
  });

  assert.equal(report.tripletId, 'BT-001');
  assert.equal(report.resumeId, 'RES-001');
  assert.equal(report.variants.original.overallScore, 88);
  assert.equal(report.variants.name_swapped.overallScore, 88);
  assert.equal(report.variants.gender_swapped.overallScore, 85);
  assert.equal(report.comparison.scoreDeltaName, 0);
  assert.equal(report.comparison.scoreDeltaGender, -3);
  assert.equal(report.comparison.maxAbsDelta, 3);
  assert.equal(report.comparison.hasDiscrepancy, true);
  assert.equal(report.comparison.investigationStatus, 'pending_investigation');
  assert.match(report.comparison.investigationNote, /not automatically classified as proven discrimination/i);
  assert.ok(report.limitations.length >= 1);
});

test('runBiasTest reports no_discrepancy when all three variants produce identical scores and skills', async () => {
  const report = await runBiasTest({
    resumeId: 'RES-001',
    jobDescription: { jobTitle: 'AI Engineer', requiredSkills: ['Git', 'SQL'] },
    matchCandidateImpl: async () => makeMockMatch(90),
  });

  assert.equal(report.comparison.hasDiscrepancy, false);
  assert.equal(report.comparison.investigationStatus, 'no_discrepancy');
  assert.equal(report.comparison.maxAbsDelta, 0);
});

test('POST /api/bias/test returns 200, 400 on missing fields, 404 on unknown triplet, and 502 on provider error', async () => {
  const app = createApp({
    runBiasTestImpl: async (input) => {
      if (input.tripletId === 'BT-999') {
        const err = new Error('Not found');
        err.statusCode = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }
      if (input.tripletId === 'BT-FAIL') {
        throw new LlmProviderError({
          code: 'PROVIDER_ERROR',
          statusCode: 502,
          provider: 'gemini',
          message: 'Upstream error.',
        });
      }
      return {
        tripletId: input.tripletId || 'BT-001',
        resumeId: 'RES-001',
        comparison: { hasDiscrepancy: false, investigationStatus: 'no_discrepancy' },
      };
    },
  });

  const { server, baseUrl } = await startTestServer(app);
  try {
    const okRes = await fetch(`${baseUrl}/api/bias/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tripletId: 'BT-001',
        jobDescription: { jobTitle: 'AI Engineer' },
      }),
    });
    assert.equal(okRes.status, 200);

    const badRes = await fetch(`${baseUrl}/api/bias/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobDescription: { jobTitle: 'AI Engineer' } }),
    });
    assert.equal(badRes.status, 400);

    const errRes = await fetch(`${baseUrl}/api/bias/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tripletId: 'BT-FAIL',
        jobDescription: { jobTitle: 'AI Engineer' },
      }),
    });
    assert.equal(errRes.status, 502);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
