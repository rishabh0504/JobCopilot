import type {
    CandidateProfile,
} from "../profile/profile.types";

import {
    CandidateChunker,
} from "./CandidateChunker";

import type {
    EmbeddingProvider,
    CandidateMemoryChunk,
} from "./embeddings.types";

export interface CandidateEmbeddingRepository {
    saveChunks(
        chunks: CandidateMemoryChunk[],
    ): Promise<void>;

    saveEmbeddings(
        embeddings: Array<{
            chunkId: string;
            embedding: number[];
        }>,
    ): Promise<void>;
}

export class CandidateEmbeddingService {
    constructor(
        private readonly provider: EmbeddingProvider,

        private readonly repository: CandidateEmbeddingRepository,

        private readonly chunker =
            new CandidateChunker(),
    ) { }

    async generate(
        profile: CandidateProfile,
    ): Promise<void> {
        const chunks =
            this.chunker.chunk(profile);

        await this.repository.saveChunks(
            chunks,
        );

        const embeddings =
            await Promise.all(
                chunks.map(async (chunk) => ({
                    chunkId: chunk.id,

                    embedding:
                        await this.provider.embed(
                            chunk.content,
                        ),
                })),
            );

        await this.repository.saveEmbeddings(
            embeddings,
        );
    }
}