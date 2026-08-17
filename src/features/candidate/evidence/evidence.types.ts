export type EvidenceClaimType =
    | "identity"
    | "skill"
    | "experience"
    | "education"
    | "certification"
    | "project"
    | "domain"
    | "achievement"
    | "other";

export interface CandidateEvidence {
    id: string;

    candidateId: string;

    documentId: string;

    blockId?: string;

    pageNumber?: number;

    claimType: EvidenceClaimType;

    claim: string;

    sourceText: string;

    source: "resume";

    createdAt: string;
}

export interface CreateEvidenceInput {
    candidateId: string;

    documentId: string;

    blockId?: string;

    pageNumber?: number;

    claimType: EvidenceClaimType;

    claim: string;

    sourceText: string;
}