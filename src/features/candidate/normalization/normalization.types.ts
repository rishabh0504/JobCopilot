import type {
    ExtractedBlockType,
} from "../extraction/extraction.types";

export type ResumeSection =
    | "contact"
    | "summary"
    | "experience"
    | "education"
    | "skills"
    | "projects"
    | "certifications"
    | "achievements"
    | "languages"
    | "other";

export interface NormalizedBlock {
    id: string;
    order: number;
    text: string;
    type: ExtractedBlockType;
    pageNumber?: number;
    section?: ResumeSection;
}

export interface NormalizedDocument {
    documentId: string;
    blocks: NormalizedBlock[];
    plainText: string;
    sections: Record<ResumeSection, NormalizedBlock[]>;
}