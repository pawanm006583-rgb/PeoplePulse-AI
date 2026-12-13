export class LlmProviderError extends Error {
  constructor({ code, message, statusCode = 500, provider = null }) {
    super(message);
    this.name = 'LlmProviderError';
    this.code = code;
    this.statusCode = statusCode;
    this.provider = provider;
  }
}

export function mapHttpError(status, provider) {
  if (status === 401 || status === 403) {
    return new LlmProviderError({
      code: 'AUTHENTICATION_ERROR',
      statusCode: 401,
      provider,
      message: `Authentication failed for provider "${provider}" (HTTP ${status}). Verify backend environment credentials.`,
    });
  }
  if (status === 429) {
    return new LlmProviderError({
      code: 'RATE_LIMIT_ERROR',
      statusCode: 429,
      provider,
      message: `Rate limit exceeded for provider "${provider}" (HTTP 429).`,
    });
  }
  return new LlmProviderError({
    code: 'PROVIDER_ERROR',
    statusCode: 502,
    provider,
    message: `Provider "${provider}" returned an upstream error (HTTP ${status}).`,
  });
}

export function mapFetchFailure(err, provider, timeoutMs) {
  if (err instanceof LlmProviderError) {
    return err;
  }
  if (err?.name === 'AbortError' || err?.name === 'TimeoutError') {
    return new LlmProviderError({
      code: 'TIMEOUT_ERROR',
      statusCode: 504,
      provider,
      message: `Request to provider "${provider}" timed out after ${timeoutMs}ms.`,
    });
  }
  return new LlmProviderError({
    code: 'NETWORK_ERROR',
    statusCode: 502,
    provider,
    message: `Network error communicating with provider "${provider}".`,
  });
}
