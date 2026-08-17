export type SupportedDocumentType = "pdf" | "docx";

export type ExtractedBlockType =
    | "paragraph"
    | "heading"
    | "list"
    | "table"
    | "unknown";

export interface ExtractedBlock {
    id: string;
    order: number;
    type: ExtractedBlockType;
    text: string;
    pageNumber?: number;
    metadata?: Record<string, unknown>;
}

export interface ExtractedDocument {
    documentId: string;
    type: SupportedDocumentType;
    blocks: ExtractedBlock[];
    pageCount?: number;
    rawText: string;
}