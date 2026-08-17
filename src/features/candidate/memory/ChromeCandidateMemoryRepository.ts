import type { CandidateProfile } from "../profile/profile.types";
import type { CandidateMemoryRepository } from "./CandidateMemoryRepository";

const STORAGE_PREFIX = "candidate:profile";
const CURRENT_PROFILE_KEY = "candidate:current_profile";

export class ChromeCandidateMemoryRepository implements CandidateMemoryRepository {
  private getStorage(): chrome.storage.StorageArea | null {
    return chrome.storage?.local || null;
  }

  async getCurrentProfile(candidateId: string): Promise<CandidateProfile | null> {
    const storage = this.getStorage();
    if (!storage) return null;

    const key = `${CURRENT_PROFILE_KEY}:${candidateId}`;
    const result = await storage.get(key);
    return (result[key] as CandidateProfile) || null;
  }

  async saveProfile(profile: CandidateProfile): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;

    const key = `${CURRENT_PROFILE_KEY}:${profile.candidateId}`;
    await storage.set({ [key]: profile });
  }

  async saveProfileVersion(profile: CandidateProfile): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;

    const versionKey = `${STORAGE_PREFIX}:${profile.candidateId}:v${profile.version}`;
    await storage.set({ [versionKey]: profile });
  }
}
