import { LlmProviderError, mapFetchFailure, mapHttpError } from './errors.js';

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';

export async function callGroq({
  apiKey,
  model,
  systemPrompt,
  userPrompt,
  temperature,
  maxTokens,
  jsonMode = false,
  timeoutMs = 30000,
  fetchImpl = fetch,
}) {
  const messages = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({ role: 'user', content: userPrompt });

  const body = {
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
  };

  if (jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  try {
    const response = await fetchImpl(GROQ_CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      throw mapHttpError(response.status, 'groq');
    }

    const payload = await response.json();
    const text = payload?.choices?.[0]?.message?.content?.trim() || '';

    if (!text) {
      throw new LlmProviderError({
        code: 'PROVIDER_ERROR',
        statusCode: 502,
        provider: 'groq',
        message: 'Groq returned an empty response payload.',
      });
    }

    const usageMeta = payload?.usage;
    const usage = usageMeta
      ? {
          promptTokens: usageMeta.prompt_tokens ?? null,
          completionTokens: usageMeta.completion_tokens ?? null,
          totalTokens: usageMeta.total_tokens ?? null,
        }
      : null;

    return {
      provider: 'groq',
      model,
      text,
      usage,
    };
  } catch (err) {
    throw mapFetchFailure(err, 'groq', timeoutMs);
  }
}
