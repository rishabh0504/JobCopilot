import { CandidateProfile } from '@/features/candidate';
import { JobMatchResult } from '../types/match.types';
import { JobMatchService } from '../JobMatchService';

export class LLMProfileMatcher {
  private model: string;

  constructor(model: string = 'gpt-oss:20b-cloud') {
    this.model = model;
  }

  public async evaluateMatch(
    candidate: CandidateProfile,
    jobText: string,
    onProgress?: (text: string) => void,
    sourceUrl?: string
  ): Promise<JobMatchResult> {
    const portStreamer = async (messages: { role: string; content: string }[]): Promise<string> => {
      return new Promise((resolve, reject) => {
        const port = chrome.runtime.connect({ name: 'ollama-stream' });
        const requestId = `match-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        let fullOutput = '';

        port.onMessage.addListener((message: any) => {
          if (message.requestId !== requestId) return;

          if (message.type === 'stream:chunk') {
            const chunkText = message.chunk?.message?.content || '';
            fullOutput += chunkText;
            if (onProgress) {
              onProgress(fullOutput);
            }
          } else if (message.type === 'stream:complete') {
            try { port.disconnect(); } catch {}
            resolve(fullOutput);
          } else if (message.type === 'stream:error') {
            try { port.disconnect(); } catch {}
            reject(new Error(message.error || 'Matching stream error'));
          }
        });

        port.postMessage({
          type: 'stream:start',
          requestId,
          payload: {
            model: this.model,
            messages,
            format: 'json',
            matchUrl: sourceUrl,
            options: { temperature: 0.1 },
          },
        });
      });
    };

    return JobMatchService.executeMatch(jobText, candidate, portStreamer, sourceUrl);
  }
}
