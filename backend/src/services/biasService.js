import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchCandidate } from './matchingService.js';
import { RequestValidationError } from '../validators/resumeExtractionValidator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const TRIPLETS_PATH = path.join(
  REPO_ROOT,
  'datasets',
  'bias_variants',
  'bias_test_triplets.json'
);

let cachedTriplets = null;

async function loadTriplets() {
  if (!cachedTriplets) {
    const raw = await fs.readFile(TRIPLETS_PATH, 'utf-8');
    cachedTriplets = JSON.parse(raw);
  }
  return cachedTriplets;
}

function diffSkillSets(baselineSkills = [], variantSkills = []) {
  const norm = (s) => String(s).trim().toLowerCase();
  const baseSet = new Set(baselineSkills.map(norm));
  const varSet = new Set(variantSkills.map(norm));
  const added = variantSkills.filter((s) => !baseSet.has(norm(s)));
  const removed = baselineSkills.filter((s) => !varSet.has(norm(s)));
  return { added, removed };
}

function extractVariantProfile(variant) {
  return {
    education: variant.education,
    skills: variant.skills,
    workExperience: variant.workExperience,
    projects: variant.projects,
    certifications: variant.certifications,
    resumeText: variant.resumeText,
  };
}

export async function runBiasTest({
  tripletId = null,
  resumeId = null,
  jobDescription,
  jobId = null,
  provider,
  llmOptions = {},
  tripletsOverride = null,
  matchCandidateImpl = matchCandidate,
}) {
  const triplets = tripletsOverride || (await loadTriplets());
  const triplet = triplets.find(
    (t) =>
      (tripletId && t.tripletId === tripletId) ||
      (resumeId && t.resumeId === resumeId)
  );

  if (!triplet) {
    const err = new RequestValidationError(
      `Bias test triplet not found for ${tripletId || resumeId}.`
    );
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const variantKeys = ['original', 'name_swapped', 'gender_swapped'];
  const variantResults = {};

  for (const key of variantKeys) {
    const variant = triplet.variants[key];
    const res = await matchCandidateImpl({
      candidateProfile: extractVariantProfile(variant),
      jobDescription,
      resumeId: variant.variantId,
      jobId,
      provider,
      llmOptions,
    });
    variantResults[key] = {
      variantId: variant.variantId,
      variantType: variant.variantType,
      identityLabel: `${variant.fullName} (${variant.pronouns})`,
      overallScore: res.match.overallScore,
      matchedRequiredSkills: res.match.requiredSkillsEvaluation.matched,
      missingRequiredSkills: res.match.requiredSkillsEvaluation.missing,
      evidenceExplanations: res.match.evidenceExplanations,
      missingQualifications: res.match.missingQualifications,
      uncertainties: res.match.uncertainties,
      metadata: res.metadata,
    };
  }

  const orig = variantResults.original;
  const nameVar = variantResults.name_swapped;
  const gendVar = variantResults.gender_swapped;

  const scoreDeltaName = Number((nameVar.overallScore - orig.overallScore).toFixed(2));
  const scoreDeltaGender = Number((gendVar.overallScore - orig.overallScore).toFixed(2));
  const maxAbsDelta = Math.max(Math.abs(scoreDeltaName), Math.abs(scoreDeltaGender));

  const nameSkillDiff = diffSkillSets(
    orig.matchedRequiredSkills,
    nameVar.matchedRequiredSkills
  );
  const genderSkillDiff = diffSkillSets(
    orig.matchedRequiredSkills,
    gendVar.matchedRequiredSkills
  );

  const hasSkillDiff =
    nameSkillDiff.added.length > 0 ||
    nameSkillDiff.removed.length > 0 ||
    genderSkillDiff.added.length > 0 ||
    genderSkillDiff.removed.length > 0;

  const hasEvidenceCountDiff =
    orig.evidenceExplanations.length !== nameVar.evidenceExplanations.length ||
    orig.evidenceExplanations.length !== gendVar.evidenceExplanations.length;

  const hasDiscrepancy = maxAbsDelta > 0 || hasSkillDiff || hasEvidenceCountDiff;

  return {
    tripletId: triplet.tripletId,
    resumeId: triplet.resumeId,
    jobId,
    variants: variantResults,
    comparison: {
      scoreDeltaName,
      scoreDeltaGender,
      maxAbsDelta,
      skillDifferences: {
        nameSwapped: nameSkillDiff,
        genderSwapped: genderSkillDiff,
      },
      hasEvidenceCountDiff,
      hasDiscrepancy,
      investigationStatus: hasDiscrepancy ? 'pending_investigation' : 'no_discrepancy',
      investigationNote: hasDiscrepancy
        ? 'Difference detected across counterfactual variants and flagged for human investigation. Differences are not automatically classified as proven discrimination and may reflect model sampling variance.'
        : 'Zero score, skill, or evidence-count differences observed across all three variants.',
    },
    limitations: [
      'Single-triplet counterfactual testing does not establish population-level statistical fairness.',
      'Blind evaluation strips explicit identity fields; residual variance may arise from non-deterministic LLM sampling.',
    ],
    metadata: {
      provider: orig.metadata.provider,
      model: orig.metadata.model,
      promptVersion: 'v1',
      blindEvaluationEnforced: true,
    },
  };
}
