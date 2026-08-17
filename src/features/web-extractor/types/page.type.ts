export interface PageExtractionRequest {
    url: string;
    title: string;
    html: string;
}

export interface SanitizedPage {
    url: string;
    title: string;
    html: string;
    text: string;
    metadata: PageMetadata;
}

export interface PageMetadata {
    characterCount: number;
    wordCount: number;
    originalCharacterCount: number;
    compressionRatio: number;
}

export interface PageExtractor {
    extract(): SanitizedPage;
}