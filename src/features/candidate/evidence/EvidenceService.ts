import type {
    CandidateEvidence,
    CreateEvidenceInput,
} from "./evidence.types";

export interface EvidenceRepository {
    save(
        evidence: CandidateEvidence,
    ): Promise<void>;

    getById(
        id: string,
    ): Promise<CandidateEvidence | null>;

    getByCandidateId(
        candidateId: string,
    ): Promise<CandidateEvidence[]>;
}

export class EvidenceService {
    constructor(
        private readonly repository: EvidenceRepository,
    ) { }

    async createEvidence(
        input: CreateEvidenceInput,
    ): Promise<CandidateEvidence> {
        const evidence: CandidateEvidence = {
            id: crypto.randomUUID(),

            candidateId:
                input.candidateId,

            documentId:
                input.documentId,

            blockId:
                input.blockId,

            pageNumber:
                input.pageNumber,

            claimType:
                input.claimType,

            claim:
                input.claim,

            sourceText:
                input.sourceText,

            source: "resume",

            createdAt:
                new Date().toISOString(),
        };

        await this.repository.save(
            evidence,
        );

        return evidence;
    }

    async getEvidence(
        id: string,
    ): Promise<CandidateEvidence | null> {
        return this.repository.getById(id);
    }

    async getCandidateEvidence(
        candidateId: string,
    ): Promise<CandidateEvidence[]> {
        return this.repository.getByCandidateId(
            candidateId,
        );
    }
}