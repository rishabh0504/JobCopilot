import { CandidateProfile } from '@/features/candidate';
import {
  DEFAULT_OLLAMA_CONFIG,
  OLLAMA_STORAGE_KEY,
  OllamaConfig,
} from '@/features/ai-integration/constants/ollama.constants';
import { JobMatchResult } from '../types/match.types';
import { JobMatchService } from '../JobMatchService';

/**
 * Reads the active Ollama model config from chrome.storage.local.
 * Falls back to DEFAULT_OLLAMA_CONFIG if nothing is saved yet.
 * This is the single source of truth — same config the Settings view writes to.
 */
async function resolveOllamaConfig(): Promise<OllamaConfig> {
  try {
    const result = await chrome.storage.local.get(OLLAMA_STORAGE_KEY);
    const stored = result[OLLAMA_STORAGE_KEY] as OllamaConfig | undefined;
    if (stored?.model) {
      return { ...DEFAULT_OLLAMA_CONFIG, ...stored };
    }
  } catch {
    // chrome.storage unavailable in test environments — use default
  }
  return DEFAULT_OLLAMA_CONFIG;
}

export class LLMProfileMatcher {
  /**
   * No constructor args needed — the model is always read from chrome.storage.local
   * at match time using the same OLLAMA_STORAGE_KEY the Settings view writes to.
   */
  constructor() {}

  /**
   * Creates a one-shot chrome port streamer for a single LLM call.
   *
   * @param model              - Ollama model name resolved from storage.
   * @param options.matchUrl   - Pass for LLM #1 only (requirement extraction).
   *                             The service worker uses this to persist the result
   *                             and trigger background resume generation.
   *                             Pass undefined for LLM #2 (evidence evaluation) so
   *                             the service worker does NOT treat it as a final result.
   * @param options.onProgress - Optional streaming progress callback.
   */
  private makePortStream(
    model: string,
    options: {
      matchUrl?: string;
      onProgress?: (text: string) => void;
    } = {}
  ) {
    return (messages: { role: string; content: string }[]): Promise<string> => {
      return new Promise((resolve, reject) => {
        const port = chrome.runtime.connect({ name: 'ollama-stream' });
        const requestId = `match-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        let fullOutput = '';

        port.onMessage.addListener((message: any) => {
          if (message.requestId !== requestId) return;

          if (message.type === 'stream:chunk') {
            const chunkText = message.chunk?.message?.content || '';
            fullOutput += chunkText;
            if (options.onProgress) {
              options.onProgress(fullOutput);
            }
          } else if (message.type === 'stream:complete') {
            try { port.disconnect(); } catch { /* port already closed */ }
            resolve(fullOutput);
          } else if (message.type === 'stream:error') {
            try { port.disconnect(); } catch { /* port already closed */ }
            reject(new Error(message.error || 'Matching stream error'));
          }
        });

        port.postMessage({
          type: 'stream:start',
          requestId,
          payload: {
            // Model resolved from chrome.storage.local — always up-to-date
            // with whatever the user last selected in Settings.
            model,
            messages,
            format: 'json',
            // Only attach matchUrl for LLM #1 (requirement extraction).
            // The service worker saves the result and triggers resume generation
            // when matchUrl is present — LLM #2 (evidence evaluation) must NOT
            // carry this flag or it would overwrite the final match result.
            matchUrl: options.matchUrl,
            options: { temperature: 0.1 },
          },
        });
      });
    };
  }

  public async evaluateMatch(
    candidate: CandidateProfile,
    jobText: string,
    onProgress?: (text: string) => void,
    sourceUrl?: string
  ): Promise<JobMatchResult> {
    // Resolve the active model from chrome.storage.local once per match run.
    // This is the same value the Settings view reads and writes.
    const config = await resolveOllamaConfig();
    const model = config.model;

    // LLM #1 streamer — carries matchUrl so the service worker can persist
    // the intermediate requirement JSON and update match_status in storage.
    const reqStreamer = this.makePortStream(model, { matchUrl: sourceUrl, onProgress });

    // LLM #2 streamer — NO matchUrl. This is a pure semantic evaluation call.
    // The service worker must not treat its output as the final match result.
    const evalStreamer = this.makePortStream(model, { onProgress });

    return JobMatchService.executeMatch(jobText, candidate, reqStreamer, evalStreamer, sourceUrl);
  }
}



