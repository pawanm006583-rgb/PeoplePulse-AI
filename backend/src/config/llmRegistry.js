import { env } from './env.js';
import { LlmProviderError } from '../services/llm/errors.js';

const SUPPORTED_PROVIDERS = new Set(['gemini', 'groq', 'ollama']);

function resolveModelFor(providerName, config) {
  if (providerName === config.primaryLlmProvider && config.primaryLlmModel) {
    return config.primaryLlmModel;
  }
  if (providerName === config.secondaryLlmProvider && config.secondaryLlmModel) {
    return config.secondaryLlmModel;
  }
  if (providerName === 'gemini' && config.geminiModel) {
    return config.geminiModel;
  }
  if (providerName === 'groq' && config.groqModel) {
    return config.groqModel;
  }
  if (providerName === 'ollama' && config.ollamaModel) {
    return config.ollamaModel;
  }
  return '';
}

function resolveApiKeyFor(providerName, config) {
  if (providerName === 'gemini') return config.geminiApiKey;
  if (providerName === 'groq') return config.groqApiKey;
  return '';
}

export function resolveProviderConfig(requestedProvider, config = env) {
  let providerName = (requestedProvider || config.primaryLlmProvider || '').toLowerCase();
  if (providerName === 'primary') {
    providerName = config.primaryLlmProvider;
  } else if (providerName === 'secondary') {
    providerName = config.secondaryLlmProvider;
  }

  if (!SUPPORTED_PROVIDERS.has(providerName)) {
    throw new LlmProviderError({
      code: 'CONFIGURATION_ERROR',
      statusCode: 400,
      provider: providerName || null,
      message: `Unsupported LLM provider "${providerName}". Supported providers: gemini, groq, ollama.`,
    });
  }

  const model = resolveModelFor(providerName, config);
  if (!model) {
    throw new LlmProviderError({
      code: 'CONFIGURATION_ERROR',
      statusCode: 500,
      provider: providerName,
      message: `Model identifier is not configured for provider "${providerName}". Set it via environment variables.`,
    });
  }

  if (providerName === 'ollama') {
    return {
      provider: 'ollama',
      model,
      apiKey: null,
      baseUrl: config.ollamaBaseUrl || 'http://localhost:11434',
    };
  }

  const apiKey = resolveApiKeyFor(providerName, config);
  if (!apiKey || apiKey.startsWith('your_')) {
    throw new LlmProviderError({
      code: 'CONFIGURATION_ERROR',
      statusCode: 500,
      provider: providerName,
      message: `API key is missing or placeholder for provider "${providerName}".`,
    });
  }

  return { provider: providerName, model, apiKey, baseUrl: null };
}

export function getPublicProviderMetadata(config = env) {
  const buildEntry = (role, providerName, label) => {
    const model = resolveModelFor(providerName, config);
    const key = resolveApiKeyFor(providerName, config);
    const isConfigured =
      providerName === 'ollama'
        ? Boolean(model && config.ollamaBaseUrl)
        : Boolean(model && key && !key.startsWith('your_'));

    return {
      role,
      provider: providerName,
      model: model || null,
      label,
      isConfigured,
    };
  };

  return {
    primary: buildEntry('primary', config.primaryLlmProvider, config.primaryLlmLabel),
    secondary: buildEntry('secondary', config.secondaryLlmProvider, config.secondaryLlmLabel),
  };
}
