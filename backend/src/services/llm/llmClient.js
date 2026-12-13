import { env } from '../../config/env.js';
import {
  getPublicProviderMetadata,
  resolveProviderConfig,
} from '../../config/llmRegistry.js';
import { LlmProviderError } from './errors.js';
import { callGemini } from './geminiProvider.js';
import { callGroq } from './groqProvider.js';
import { callOllama } from './ollamaProvider.js';

export function parseJsonSafely(rawText, provider) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new LlmProviderError({
      code: 'INVALID_JSON_ERROR',
      statusCode: 502,
      provider,
      message: `Provider "${provider}" returned invalid JSON that could not be parsed.`,
    });
  }
}

export async function generateCompletion({
  provider,
  systemPrompt = '',
  userPrompt,
  options = {},
}) {
  if (!userPrompt || typeof userPrompt !== 'string' || !userPrompt.trim()) {
    throw new LlmProviderError({
      code: 'INVALID_INPUT_ERROR',
      statusCode: 400,
      provider: provider || null,
      message: 'userPrompt must be a non-empty string.',
    });
  }

  const config = options.envConfig || env;
  const {
    provider: resolvedProvider,
    model,
    apiKey,
    baseUrl,
  } = resolveProviderConfig(provider, config);

  const temperature =
    options.temperature !== undefined ? options.temperature : config.llmTemperature;
  const maxTokens = options.maxTokens || config.llmMaxTokens;
  const timeoutMs = options.timeoutMs || config.llmTimeoutMs;
  const jsonMode = Boolean(options.jsonMode);
  const jsonSchema = options.jsonSchema || null;
  const fetchImpl = options.fetchImpl || fetch;

  const adapterMap = {
    gemini: callGemini,
    groq: callGroq,
    ollama: callOllama,
  };
  const adapter = adapterMap[resolvedProvider];

  // Never silently switch providers when one fails; propagate errors directly.
  const result = await adapter({
    apiKey,
    baseUrl,
    model,
    systemPrompt,
    userPrompt,
    temperature,
    maxTokens,
    jsonMode,
    jsonSchema,
    timeoutMs,
    fetchImpl,
  });

  const parsedJson = jsonMode ? parseJsonSafely(result.text, resolvedProvider) : null;

  return {
    provider: result.provider,
    model: result.model,
    text: result.text,
    parsedJson,
    usage: result.usage,
  };
}

export { getPublicProviderMetadata, LlmProviderError };
