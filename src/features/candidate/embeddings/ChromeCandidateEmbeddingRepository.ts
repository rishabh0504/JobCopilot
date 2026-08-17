import type {
  CandidateMemoryChunk,
} from "./embeddings.types";
import type { CandidateEmbeddingRepository } from "./CandidateEmbeddingService";

const CHUNKS_PREFIX = "candidate:chunks";
const EMBEDDINGS_PREFIX = "candidate:embeddings";

export class ChromeCandidateEmbeddingRepository implements CandidateEmbeddingRepository {
  private getStorage(): chrome.storage.StorageArea | null {
    return chrome.storage?.local || null;
  }

  async saveChunks(chunks: CandidateMemoryChunk[]): Promise<void> {
    const storage = this.getStorage();
    if (!storage || chunks.length === 0) return;

    const payload: Record<string, CandidateMemoryChunk> = {};
    for (const chunk of chunks) {
      payload[`${CHUNKS_PREFIX}:${chunk.candidateId}:${chunk.id}`] = chunk;
    }
    await storage.set(payload);
  }

  async saveEmbeddings(
    embeddings: Array<{ chunkId: string; embedding: number[] }>,
  ): Promise<void> {
    const storage = this.getStorage();
    if (!storage || embeddings.length === 0) return;

    const payload: Record<string, number[]> = {};
    for (const item of embeddings) {
      payload[`${EMBEDDINGS_PREFIX}:${item.chunkId}`] = item.embedding;
    }
    await storage.set(payload);
  }

  async getChunksByCandidateId(candidateId: string): Promise<CandidateMemoryChunk[]> {
    const storage = this.getStorage();
    if (!storage) return [];

    const prefix = `${CHUNKS_PREFIX}:${candidateId}:`;
    const all = await storage.get(null);
    return Object.keys(all)
      .filter((k) => k.startsWith(prefix))
      .map((k) => all[k] as CandidateMemoryChunk);
  }
}
