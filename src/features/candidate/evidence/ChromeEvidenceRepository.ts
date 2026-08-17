import type { CandidateEvidence } from "./evidence.types";
import type { EvidenceRepository } from "./EvidenceService";

const EVIDENCE_PREFIX = "candidate:evidence";

export class ChromeEvidenceRepository implements EvidenceRepository {
  private getStorage(): chrome.storage.StorageArea | null {
    return chrome.storage?.local || null;
  }

  async save(evidence: CandidateEvidence): Promise<void> {
    const storage = this.getStorage();
    if (!storage) return;

    const key = `${EVIDENCE_PREFIX}:${evidence.candidateId}:${evidence.id}`;
    await storage.set({ [key]: evidence });
  }

  async getById(id: string): Promise<CandidateEvidence | null> {
    const storage = this.getStorage();
    if (!storage) return null;

    const all = await storage.get(null);
    for (const key of Object.keys(all)) {
      if (key.startsWith(EVIDENCE_PREFIX) && key.endsWith(`:${id}`)) {
        return (all[key] as CandidateEvidence) || null;
      }
    }
    return null;
  }

  async getByCandidateId(candidateId: string): Promise<CandidateEvidence[]> {
    const storage = this.getStorage();
    if (!storage) return [];

    const prefix = `${EVIDENCE_PREFIX}:${candidateId}:`;
    const all = await storage.get(null);
    return Object.keys(all)
      .filter((key) => key.startsWith(prefix))
      .map((key) => all[key] as CandidateEvidence);
  }
}
