import { ChatOllama } from "@langchain/ollama";
import type { OllamaConfig } from "../constants/ollama.constants";
import { DEFAULT_OLLAMA_CONFIG } from "../constants/ollama.constants";

export function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "");
}

export interface CreateChatOllamaOptions {
  model?: string;
  temperature?: number;
  format?: string;
}

/**
 * Creates a configured LangChain ChatOllama instance.
 * Fully supports Ollama Cloud (https://api.ollama.com) via Authorization headers as well as local instances.
 */
export function createLangChainChatOllama(
  config: OllamaConfig = DEFAULT_OLLAMA_CONFIG,
  options: CreateChatOllamaOptions = {}
): ChatOllama {
  const baseUrl = normalizeBaseUrl(config.baseUrl || DEFAULT_OLLAMA_CONFIG.baseUrl);
  const model = options.model || config.model || DEFAULT_OLLAMA_CONFIG.model;
  const temperature = options.temperature ?? config.temperature ?? DEFAULT_OLLAMA_CONFIG.temperature;

  const headers: Record<string, string> = {};
  if (config.apiKey && config.apiKey.trim().length > 0) {
    headers["Authorization"] = `Bearer ${config.apiKey.trim()}`;
  }

  return new ChatOllama({
    baseUrl,
    model,
    temperature,
    headers: Object.keys(headers).length > 0 ? headers : undefined,
    format: options.format,
  });
}
