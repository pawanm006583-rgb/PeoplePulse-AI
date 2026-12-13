const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001').replace(/\/+$/, '');
const API_BASE_URL = RAW_BASE_URL.endsWith('/api') ? RAW_BASE_URL : `${RAW_BASE_URL}/api`;

const DEFAULT_TIMEOUT_MS = 125000;

export class ApiClientError extends Error {
  constructor({ message, status = 0, code = 'NETWORK_ERROR' }) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function request(path, { method = 'GET', body, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok || !payload?.success) {
      throw new ApiClientError({
        message:
          payload?.error?.message ||
          `Request failed with HTTP ${response.status}`,
        status: response.status,
        code: payload?.error?.code || 'API_ERROR',
      });
    }

    return payload.data;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err?.name === 'AbortError') {
      throw new ApiClientError({
        message: 'Request timed out waiting for backend AI response.',
        status: 504,
        code: 'TIMEOUT_ERROR',
      });
    }
    throw new ApiClientError({
      message: `Unable to reach backend at ${API_BASE_URL}. Ensure the Express server is running.`,
      status: 0,
      code: 'NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timer);
  }
}

export const apiClient = {
  getHealth: () => request('/health', { timeoutMs: 5000 }),
  generateJob: (payload) => request('/jobs/generate', { method: 'POST', body: payload }),
  extractResume: (payload) => request('/resumes/extract', { method: 'POST', body: payload }),
  verifyGrounding: (payload) => request('/resumes/verify-grounding', { method: 'POST', body: payload }),
  runMatching: (payload) => request('/matching/run', { method: 'POST', body: payload }),
  summarizeRecruiter: (payload) => request('/recruiter/summarize', { method: 'POST', body: payload }),
  runBiasTest: (payload) => request('/bias/test', { method: 'POST', body: payload }),
};
