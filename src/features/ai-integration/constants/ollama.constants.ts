export interface OllamaConfig {
    baseUrl: string;
    model: string;
    apiKey?: string;
    temperature?: number;
}

export const OLLAMA_STORAGE_KEY = 'job_copilot_ollama_config';

export const DEFAULT_OLLAMA_CONFIG: OllamaConfig = {
    baseUrl: 'http://localhost:11434',
    model: 'qwen3:8b',
    apiKey: '',
    temperature: 0.1,
};
