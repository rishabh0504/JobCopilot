import mammoth from "mammoth";

import type {
    DocumentExtractor,
} from "./DocumentExtractor";

import type {
    ExtractedDocument,
} from "./extraction.types";

import { DocumentBlockExtractor } from "./DocumentBlockExtractor";

export class DocxExtractor implements DocumentExtractor {
    private readonly blockExtractor =
        new DocumentBlockExtractor();

    supports(type: "pdf" | "docx"): boolean {
        return type === "docx";
    }

    async extract(
        file: ArrayBuffer,
        documentId: string,
    ): Promise<ExtractedDocument> {
        const result = await mammoth.extractRawText({
            arrayBuffer: file,
        });

        const blocks =
            this.blockExtractor.createBlocks(
                result.value,
            );

        return {
            documentId,
            type: "docx",
            blocks,
            rawText: result.value,
        };
    }
}