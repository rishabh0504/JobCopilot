import { JobMatchResult } from '../types/match.types';

const MATCH_PREFIX = 'job_match:';

export class MatchRepository {
  private getStorage(): chrome.storage.StorageArea | null {
    return chrome.storage?.session || chrome.storage?.local || null;
  }

  async saveMatch(jobUrl: string, match: JobMatchResult): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;

    const key = `${MATCH_PREFIX}${jobUrl}`;
    await storage.set({ [key]: match });
  }

  async getMatch(jobUrl: string): Promise<JobMatchResult | null> {
    const storage = this.getStorage();
    if (!storage) return null;

    const key = `${MATCH_PREFIX}${jobUrl}`;
    const result = await storage.get(key);
    return (result[key] as JobMatchResult) || null;
  }

  async clearMatch(jobUrl: string): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;

    const key = `${MATCH_PREFIX}${jobUrl}`;
    await storage.remove(key);
  }
}
