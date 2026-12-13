import { LlmProviderError, mapFetchFailure, mapHttpError } from './errors.js';

export async function callOllama({
  baseUrl = 'http://localhost:11434',
  model,
  systemPrompt,
  userPrompt,
  temperature,
  maxTokens,
  jsonMode = false,
  jsonSchema = null,
  timeoutMs = 30000,
  fetchImpl = fetch,
}) {
  const normalizedBase = String(baseUrl).replace(/\/+$/, '');
  const endpoint = `${normalizedBase}/api/chat`;

  const messages = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({ role: 'user', content: userPrompt });

  const body = {
    model,
    messages,
    stream: false,
    options: {
      temperature,
      num_predict: maxTokens,
    },
  };

  if (jsonMode) {
    body.format = jsonSchema && typeof jsonSchema === 'object' ? jsonSchema : 'json';
  }

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (response.status === 404) {
      throw new LlmProviderError({
        code: 'MODEL_NOT_FOUND_ERROR',
        statusCode: 404,
        provider: 'ollama',
        message: `Ollama model "${model}" or endpoint was not found at ${normalizedBase}.`,
      });
    }

    if (!response.ok) {
      throw mapHttpError(response.status, 'ollama');
    }

    const payload = await response.json();
    const text = payload?.message?.content?.trim() || '';

    if (!text) {
      throw new LlmProviderError({
        code: 'PROVIDER_ERROR',
        statusCode: 502,
        provider: 'ollama',
        message: 'Ollama returned an empty response payload.',
      });
    }

    const hasUsage =
      typeof payload?.prompt_eval_count === 'number' ||
      typeof payload?.eval_count === 'number';
    const promptTokens =
      typeof payload?.prompt_eval_count === 'number' ? payload.prompt_eval_count : null;
    const completionTokens =
      typeof payload?.eval_count === 'number' ? payload.eval_count : null;

    const usage = hasUsage
      ? {
          promptTokens,
          completionTokens,
          totalTokens:
            promptTokens !== null && completionTokens !== null
              ? promptTokens + completionTokens
              : null,
        }
      : null;

    return {
      provider: 'ollama',
      model: payload?.model || model,
      text,
      usage,
    };
  } catch (err) {
    throw mapFetchFailure(err, 'ollama', timeoutMs);
  }
}
