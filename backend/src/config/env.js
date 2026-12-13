import dotenv from 'dotenv';

dotenv.config();

export function loadEnvConfig(source = process.env) {
  return {
    port: Number(source.PORT) || 5001,
    corsOrigin: source.CORS_ORIGIN || 'http://localhost:5173',
    primaryLlmProvider: (source.PRIMARY_LLM_PROVIDER || 'gemini').toLowerCase(),
    primaryLlmModel: source.PRIMARY_LLM_MODEL || '',
    primaryLlmLabel: source.PRIMARY_LLM_LABEL || 'Primary LLM',
    secondaryLlmProvider: (source.SECONDARY_LLM_PROVIDER || 'groq').toLowerCase(),
    secondaryLlmModel: source.SECONDARY_LLM_MODEL || '',
    secondaryLlmLabel: source.SECONDARY_LLM_LABEL || 'Secondary LLM',
    geminiApiKey: source.GEMINI_API_KEY || '',
    geminiModel: source.GEMINI_MODEL || '',
    groqApiKey: source.GROQ_API_KEY || '',
    groqModel: source.GROQ_MODEL || '',
    ollamaBaseUrl: source.OLLAMA_BASE_URL || 'http://localhost:11434',
    ollamaModel: source.OLLAMA_MODEL || 'qwen2.5:7b',
    llmTemperature:
      source.LLM_TEMPERATURE !== undefined ? Number(source.LLM_TEMPERATURE) : 0.1,
    llmMaxTokens: Number(source.LLM_MAX_TOKENS) || 2048,
    llmTimeoutMs: Number(source.LLM_TIMEOUT_MS) || 30000,
  };
}

export const env = loadEnvConfig();
