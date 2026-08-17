export type CandidateChunkSourceType =
    | "experience"
    | "project"
    | "skill"
    | "education"
    | "certification"
    | "domain"
    | "achievement";

export interface CandidateMemoryChunk {
    id: string;

    candidateId: string;

    sourceType: CandidateChunkSourceType;

    sourceId: string;

    content: string;

    metadata: Record<
        string,
        unknown
    >;
}

export interface EmbeddingProvider {
    embed(
        text: string,
    ): Promise<number[]>;
}