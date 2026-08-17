import type { CandidateProfile } from "../profile/profile.types";
import type { CandidateMemoryRepository } from "./CandidateMemoryRepository";

const STORAGE_PREFIX = "candidate:profile";
const CURRENT_PROFILE_KEY = "candidate:current_profile";
const RESUMES_LIST_KEY = "candidate:resumes_list";
const ACTIVE_PROFILE_KEY = "candidate:active_profile_id";

export interface CandidateResumeEntry {
  id: string;
  fileName: string;
  profile: CandidateProfile;
  uploadedAt: number;
}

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

  async getResumeList(): Promise<CandidateResumeEntry[]> {
    const storage = this.getStorage();
    if (!storage) return [];
    const result = await storage.get(RESUMES_LIST_KEY);
    return (result[RESUMES_LIST_KEY] as CandidateResumeEntry[]) || [];
  }

  async saveResumeEntry(entry: CandidateResumeEntry): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;
    const list = await this.getResumeList();
    const filtered = list.filter((r) => r.id !== entry.id);
    const updated = [entry, ...filtered];
    await storage.set({ [RESUMES_LIST_KEY]: updated });
  }

  async deleteResumeEntry(id: string): Promise<CandidateResumeEntry[]> {
    const storage = this.getStorage();
    if (!storage) return [];
    const list = await this.getResumeList();
    const updated = list.filter((r) => r.id !== id);
    await storage.set({ [RESUMES_LIST_KEY]: updated });
    return updated;
  }

  async getActiveProfileId(): Promise<string> {
    const storage = this.getStorage();
    if (!storage) return 'master';
    const result = await storage.get(ACTIVE_PROFILE_KEY);
    return (result[ACTIVE_PROFILE_KEY] as string) || 'master';
  }

  async setActiveProfileId(id: string): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;
    await storage.set({ [ACTIVE_PROFILE_KEY]: id });
  }
}

