export class TextNormalizer {
    normalize(text: string): string {
        return text
            .replace(/\u00A0/g, " ")
            .replace(/[ \t]+/g, " ")
            .replace(/\n{3,}/g, "\n\n")
            .replace(/[•●▪]/g, "-")
            .replace(/\s+\n/g, "\n")
            .replace(/\n\s+/g, "\n")
            .trim();
    }
}