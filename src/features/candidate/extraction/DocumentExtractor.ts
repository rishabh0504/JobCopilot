import type {
    ExtractedDocument,
    SupportedDocumentType,
} from "./extraction.types";

export interface DocumentExtractor {
    supports(type: SupportedDocumentType): boolean;

    extract(
        file: ArrayBuffer,
        documentId: string,
    ): Promise<ExtractedDocument>;
}