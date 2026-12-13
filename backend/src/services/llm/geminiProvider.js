import { LlmProviderError, mapFetchFailure, mapHttpError } from './errors.js';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export async function callGemini({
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
  const endpoint = `${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent`;

  const generationConfig = {
    temperature,
    maxOutputTokens: maxTokens,
  };
  if (jsonMode) {
    generationConfig.responseMimeType = 'application/json';
  }

  const body = {
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig,
  };

  if (systemPrompt) {
    body.systemInstruction = {
      parts: [{ text: systemPrompt }],
    };
  }

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      throw mapHttpError(response.status, 'gemini');
    }

    const payload = await response.json();
    const parts = payload?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
      ? parts.map((p) => p?.text || '').join('').trim()
      : '';

    if (!text) {
      throw new LlmProviderError({
        code: 'PROVIDER_ERROR',
        statusCode: 502,
        provider: 'gemini',
        message: 'Gemini returned an empty response payload.',
      });
    }

    const usageMeta = payload?.usageMetadata;
    const usage = usageMeta
      ? {
          promptTokens: usageMeta.promptTokenCount ?? null,
          completionTokens: usageMeta.candidatesTokenCount ?? null,
          totalTokens: usageMeta.totalTokenCount ?? null,
        }
      : null;

    return {
      provider: 'gemini',
      model,
      text,
      usage,
    };
  } catch (err) {
    throw mapFetchFailure(err, 'gemini', timeoutMs);
  }
}
