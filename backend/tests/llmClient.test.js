import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEnvConfig } from '../src/config/env.js';
import {
  getPublicProviderMetadata,
  resolveProviderConfig,
} from '../src/config/llmRegistry.js';
import {
  generateCompletion,
  LlmProviderError,
} from '../src/services/llm/llmClient.js';

function makeTestEnv(overrides = {}) {
  return loadEnvConfig({
    PRIMARY_LLM_PROVIDER: 'gemini',
    PRIMARY_LLM_MODEL: 'test-gemini-model',
    PRIMARY_LLM_LABEL: 'Test Gemini',
    GEMINI_API_KEY: 'mock-gemini-key',
    SECONDARY_LLM_PROVIDER: 'groq',
    SECONDARY_LLM_MODEL: 'test-groq-model',
    SECONDARY_LLM_LABEL: 'Test Groq',
    GROQ_API_KEY: 'mock-groq-key',
    LLM_TEMPERATURE: '0.1',
    LLM_MAX_TOKENS: '1024',
    LLM_TIMEOUT_MS: '5000',
    ...overrides,
  });
}

test('getPublicProviderMetadata returns configured providers without exposing API keys', () => {
  const cfg = makeTestEnv();
  const meta = getPublicProviderMetadata(cfg);

  assert.equal(meta.primary.provider, 'gemini');
  assert.equal(meta.primary.model, 'test-gemini-model');
  assert.equal(meta.primary.isConfigured, true);
  assert.equal(meta.secondary.provider, 'groq');
  assert.equal(meta.secondary.model, 'test-groq-model');
  assert.equal(meta.secondary.isConfigured, true);

  const serialized = JSON.stringify(meta);
  assert.equal(serialized.includes('mock-gemini-key'), false);
  assert.equal(serialized.includes('mock-groq-key'), false);
});

test('resolveProviderConfig supports primary/secondary aliases and rejects missing keys or unknown providers', () => {
  const cfg = makeTestEnv();
  assert.equal(resolveProviderConfig('primary', cfg).provider, 'gemini');
  assert.equal(resolveProviderConfig('secondary', cfg).provider, 'groq');

  assert.throws(
    () => resolveProviderConfig('unknown-llm', cfg),
    (err) => err instanceof LlmProviderError && err.code === 'CONFIGURATION_ERROR'
  );

  const missingKeyCfg = makeTestEnv({ GEMINI_API_KEY: '' });
  assert.throws(
    () => resolveProviderConfig('gemini', missingKeyCfg),
    (err) => err instanceof LlmProviderError && err.code === 'CONFIGURATION_ERROR'
  );
});

test('generateCompletion parses Gemini JSON response and usage metadata', async () => {
  const cfg = makeTestEnv();
  let capturedUrl = '';
  let capturedHeaders = {};

  const mockFetch = async (url, init) => {
    capturedUrl = url;
    capturedHeaders = init.headers;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: '{"status":"ok","skills":["Node.js"]}' }],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 25,
          candidatesTokenCount: 12,
          totalTokenCount: 37,
        },
      }),
    };
  };

  const result = await generateCompletion({
    provider: 'gemini',
    systemPrompt: 'Return JSON only.',
    userPrompt: 'Extract skills.',
    options: { jsonMode: true, envConfig: cfg, fetchImpl: mockFetch },
  });

  assert.match(capturedUrl, /test-gemini-model:generateContent$/);
  assert.equal(capturedHeaders['x-goog-api-key'], 'mock-gemini-key');
  assert.equal(result.provider, 'gemini');
  assert.equal(result.model, 'test-gemini-model');
  assert.deepEqual(result.parsedJson, { status: 'ok', skills: ['Node.js'] });
  assert.deepEqual(result.usage, {
    promptTokens: 25,
    completionTokens: 12,
    totalTokens: 37,
  });
});

test('generateCompletion parses Groq JSON response and usage metadata', async () => {
  const cfg = makeTestEnv();
  let capturedHeaders = {};
  let capturedBody = {};

  const mockFetch = async (_url, init) => {
    capturedHeaders = init.headers;
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        choices: [
          {
            message: {
              content: '{"status":"ok","provider":"groq"}',
            },
          },
        ],
        usage: {
          prompt_tokens: 30,
          completion_tokens: 10,
          total_tokens: 40,
        },
      }),
    };
  };

  const result = await generateCompletion({
    provider: 'groq',
    systemPrompt: 'Return JSON only.',
    userPrompt: 'Ping.',
    options: { jsonMode: true, envConfig: cfg, fetchImpl: mockFetch },
  });

  assert.equal(capturedHeaders.Authorization, 'Bearer mock-groq-key');
  assert.deepEqual(capturedBody.response_format, { type: 'json_object' });
  assert.equal(result.provider, 'groq');
  assert.deepEqual(result.parsedJson, { status: 'ok', provider: 'groq' });
  assert.deepEqual(result.usage, {
    promptTokens: 30,
    completionTokens: 10,
    totalTokens: 40,
  });
});

test('generateCompletion throws INVALID_JSON_ERROR when jsonMode receives malformed JSON', async () => {
  const cfg = makeTestEnv();
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'not valid json {' } }],
    }),
  });

  await assert.rejects(
    () =>
      generateCompletion({
        provider: 'groq',
        userPrompt: 'Return JSON.',
        options: { jsonMode: true, envConfig: cfg, fetchImpl: mockFetch },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'INVALID_JSON_ERROR'
  );
});

test('generateCompletion maps 401, 429, network, and timeout errors without silent provider fallback', async () => {
  const cfg = makeTestEnv();
  let callCount = 0;

  const authFailFetch = async () => {
    callCount += 1;
    return { ok: false, status: 401 };
  };

  await assert.rejects(
    () =>
      generateCompletion({
        provider: 'gemini',
        userPrompt: 'Hello',
        options: { envConfig: cfg, fetchImpl: authFailFetch },
      }),
    (err) =>
      err instanceof LlmProviderError &&
      err.code === 'AUTHENTICATION_ERROR' &&
      err.provider === 'gemini'
  );
  // Ensure no silent fallback to secondary provider occurred
  assert.equal(callCount, 1);

  const rateLimitFetch = async () => ({ ok: false, status: 429 });
  await assert.rejects(
    () =>
      generateCompletion({
        provider: 'groq',
        userPrompt: 'Hello',
        options: { envConfig: cfg, fetchImpl: rateLimitFetch },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'RATE_LIMIT_ERROR'
  );

  const networkFailFetch = async () => {
    throw new Error('ECONNREFUSED');
  };
  await assert.rejects(
    () =>
      generateCompletion({
        provider: 'gemini',
        userPrompt: 'Hello',
        options: { envConfig: cfg, fetchImpl: networkFailFetch },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'NETWORK_ERROR'
  );

  const timeoutFetch = async () => {
    const err = new Error('Timed out');
    err.name = 'TimeoutError';
    throw err;
  };
  await assert.rejects(
    () =>
      generateCompletion({
        provider: 'groq',
        userPrompt: 'Hello',
        options: { envConfig: cfg, fetchImpl: timeoutFetch },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'TIMEOUT_ERROR'
  );
});

test('resolveProviderConfig supports ollama with env-configured baseUrl and model without requiring API key', () => {
  const cfg = makeTestEnv({
    OLLAMA_BASE_URL: 'http://localhost:11434',
    OLLAMA_MODEL: 'qwen2.5:7b',
  });

  const resolved = resolveProviderConfig('ollama', cfg);
  assert.equal(resolved.provider, 'ollama');
  assert.equal(resolved.model, 'qwen2.5:7b');
  assert.equal(resolved.baseUrl, 'http://localhost:11434');
  assert.equal(resolved.apiKey, null);

  const primaryOllamaCfg = makeTestEnv({
    PRIMARY_LLM_PROVIDER: 'ollama',
    PRIMARY_LLM_MODEL: 'qwen2.5:7b',
    PRIMARY_LLM_LABEL: 'Local Ollama',
    OLLAMA_BASE_URL: 'http://localhost:11434',
  });
  const meta = getPublicProviderMetadata(primaryOllamaCfg);
  assert.equal(meta.primary.provider, 'ollama');
  assert.equal(meta.primary.model, 'qwen2.5:7b');
  assert.equal(meta.primary.isConfigured, true);
});

test('generateCompletion parses Ollama /api/chat JSON and schema format with usage metadata', async () => {
  const cfg = makeTestEnv({
    OLLAMA_BASE_URL: 'http://localhost:11434',
    OLLAMA_MODEL: 'qwen2.5:7b',
  });

  let capturedUrl = '';
  let capturedBody = {};

  const sampleSchema = {
    type: 'object',
    properties: { status: { type: 'string' } },
    required: ['status'],
  };

  const mockFetch = async (url, init) => {
    capturedUrl = url;
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        model: 'qwen2.5:7b',
        message: {
          role: 'assistant',
          content: '{"status":"ok","skills":["Python"]}',
        },
        prompt_eval_count: 42,
        eval_count: 18,
      }),
    };
  };

  const result = await generateCompletion({
    provider: 'ollama',
    systemPrompt: 'Return JSON only.',
    userPrompt: 'Extract skills.',
    options: {
      jsonMode: true,
      jsonSchema: sampleSchema,
      envConfig: cfg,
      fetchImpl: mockFetch,
    },
  });

  assert.equal(capturedUrl, 'http://localhost:11434/api/chat');
  assert.equal(capturedBody.model, 'qwen2.5:7b');
  assert.equal(capturedBody.stream, false);
  assert.deepEqual(capturedBody.format, sampleSchema);
  assert.equal(result.provider, 'ollama');
  assert.equal(result.model, 'qwen2.5:7b');
  assert.deepEqual(result.parsedJson, { status: 'ok', skills: ['Python'] });
  assert.deepEqual(result.usage, {
    promptTokens: 42,
    completionTokens: 18,
    totalTokens: 60,
  });
});

test('generateCompletion handles Ollama invalid JSON, connection failure, timeout, and 404 without fallback', async () => {
  const cfg = makeTestEnv({
    OLLAMA_BASE_URL: 'http://localhost:11434',
    OLLAMA_MODEL: 'qwen2.5:7b',
  });

  // Invalid JSON
  await assert.rejects(
    () =>
      generateCompletion({
        provider: 'ollama',
        userPrompt: 'Return JSON.',
        options: {
          jsonMode: true,
          envConfig: cfg,
          fetchImpl: async () => ({
            ok: true,
            status: 200,
            json: async () => ({
              message: { content: 'not-valid-json' },
            }),
          }),
        },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'INVALID_JSON_ERROR' && err.provider === 'ollama'
  );

  // Connection failure (e.g. Ollama daemon not running) — must not fall back
  let callCount = 0;
  await assert.rejects(
    () =>
      generateCompletion({
        provider: 'ollama',
        userPrompt: 'Ping',
        options: {
          envConfig: cfg,
          fetchImpl: async () => {
            callCount += 1;
            throw new Error('connect ECONNREFUSED 127.0.0.1:11434');
          },
        },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'NETWORK_ERROR' && err.provider === 'ollama'
  );
  assert.equal(callCount, 1);

  // Timeout
  await assert.rejects(
    () =>
      generateCompletion({
        provider: 'ollama',
        userPrompt: 'Ping',
        options: {
          envConfig: cfg,
          fetchImpl: async () => {
            const err = new Error('Timed out');
            err.name = 'TimeoutError';
            throw err;
          },
        },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'TIMEOUT_ERROR' && err.provider === 'ollama'
  );

  // Model not found (404)
  await assert.rejects(
    () =>
      generateCompletion({
        provider: 'ollama',
        userPrompt: 'Ping',
        options: {
          envConfig: cfg,
          fetchImpl: async () => ({ ok: false, status: 404 }),
        },
      }),
    (err) => err instanceof LlmProviderError && err.code === 'MODEL_NOT_FOUND_ERROR' && err.provider === 'ollama'
  );
});
