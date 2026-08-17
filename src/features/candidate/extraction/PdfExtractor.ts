import type {
    DocumentExtractor,
} from "./DocumentExtractor";

import type {
    ExtractedDocument,
} from "./extraction.types";

import { DocumentBlockExtractor } from "./DocumentBlockExtractor";

import * as pdfjsLib from "pdfjs-dist";

export class PdfExtractor implements DocumentExtractor {
    private readonly blockExtractor =
        new DocumentBlockExtractor();

    supports(type: "pdf" | "docx"): boolean {
        return type === "pdf";
    }

    async extract(
        file: ArrayBuffer,
        documentId: string,
    ): Promise<ExtractedDocument> {
        const pdf = await pdfjsLib.getDocument({
            data: new Uint8Array(file),
        }).promise;

        const blocks = [];
        const rawPages: string[] = [];

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            const page = await pdf.getPage(pageNumber);

            const content = await page.getTextContent();

            const pageText = content.items
                .map((item) =>
                    "str" in item ? item.str : "",
                )
                .join(" ");

            rawPages.push(pageText);

            const pageBlocks =
                this.blockExtractor.createBlocks(
                    pageText,
                    pageNumber,
                );

            blocks.push(...pageBlocks);
        }

        return {
            documentId,
            type: "pdf",
            blocks,
            pageCount: pdf.numPages,
            rawText: rawPages.join("\n\n"),
        };
    }
}