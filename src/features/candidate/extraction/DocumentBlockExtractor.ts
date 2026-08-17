import type {
    ExtractedBlock,
    ExtractedBlockType,
} from "./extraction.types";

export class DocumentBlockExtractor {
    createBlocks(
        text: string,
        pageNumber?: number,
    ): ExtractedBlock[] {
        const lines = text
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean);

        return lines.map((line, index) => ({
            id: crypto.randomUUID(),
            order: index,
            type: this.detectType(line),
            text: line,
            pageNumber,
        }));
    }

    private detectType(line: string): ExtractedBlockType {
        if (/^[-•*]\s+/.test(line)) {
            return "list";
        }

        if (
            line.length < 80 &&
            /^[A-Z][A-Z\s&/-]+$/.test(line)
        ) {
            return "heading";
        }

        return "paragraph";
    }
}