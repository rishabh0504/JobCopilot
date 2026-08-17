export type CandidateDocumentType = "resume";

export type CandidateDocumentStatus =
    | "uploaded"
    | "validating"
    | "extracting"
    | "normalizing"
    | "profile_extraction"
    | "validating_profile"
    | "persisting"
    | "embedding"
    | "ready"
    | "failed";

export interface CandidateDocumentMetadata {
    fileName: string;
    mimeType: string;
    fileSize: number;
    contentHash: string;
}

export interface CandidateDocument {
    id: string;
    candidateId: string;
    type: CandidateDocumentType;
    status: CandidateDocumentStatus;
    metadata: CandidateDocumentMetadata;
    createdAt: string;
    updatedAt: string;
}

export interface DocumentIngestionInput {
    candidateId: string;
    file: ArrayBuffer;
    fileName: string;
    mimeType: string;
}

export interface DocumentValidationResult {
    valid: boolean;
    errors: string[];
}