import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateCompletion } from './llm/llmClient.js';
import { validateExtractionAgainstSchema } from '../validators/resumeExtractionValidator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const PROMPT_PATH = path.join(REPO_ROOT, 'prompts', 'v1', 'resume_extractor.md');
const SCHEMA_PATH = path.join(
  REPO_ROOT,
  'prompts',
  'schemas',
  'resume_extraction.schema.json'
);

let cachedPromptTemplate = null;
let cachedSchema = null;

async function loadPromptAndSchema() {
  if (!cachedPromptTemplate) {
    cachedPromptTemplate = await fs.readFile(PROMPT_PATH, 'utf-8');
  }
  if (!cachedSchema) {
    const raw = await fs.readFile(SCHEMA_PATH, 'utf-8');
    cachedSchema = JSON.parse(raw);
  }
  return { promptTemplate: cachedPromptTemplate, schema: cachedSchema };
}

function buildPrompts(promptTemplate, { resumeId, resumeText }) {
  const inputMarker = '# Input Data';
  const markerIdx = promptTemplate.indexOf(inputMarker);

  const systemPrompt =
    markerIdx >= 0
      ? promptTemplate.slice(0, markerIdx).trim()
      : 'Extract structured resume JSON strictly from the provided untrusted text.';

  const userTemplate =
    markerIdx >= 0
      ? promptTemplate.slice(markerIdx)
      : `Resume ID: {{resumeId}}\n\n<resume_text>\n{{resumeText}}\n</resume_text>`;

  const safeId = resumeId || 'UNASSIGNED';
  const userPrompt = userTemplate
    .replaceAll('{{resumeId}}', safeId)
    .replaceAll('{{resumeText}}', resumeText);

  return { systemPrompt, userPrompt };
}

export async function extractResume({
  resumeText,
  resumeId = null,
  provider,
  llmOptions = {},
}) {
  const { promptTemplate, schema } = await loadPromptAndSchema();
  const { systemPrompt, userPrompt } = buildPrompts(promptTemplate, {
    resumeId,
    resumeText,
  });

  const completion = await generateCompletion({
    provider,
    systemPrompt,
    userPrompt,
    options: {
      ...llmOptions,
      jsonMode: true,
      jsonSchema: schema,
    },
  });

  const validatedExtraction = validateExtractionAgainstSchema(
    completion.parsedJson,
    schema
  );

  return {
    extraction: validatedExtraction,
    metadata: {
      provider: completion.provider,
      model: completion.model,
      promptVersion: 'v1',
      schemaValidated: true,
      groundingVerified: false,
      usage: completion.usage,
    },
  };
}
