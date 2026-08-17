import * as cheerio from "cheerio";

export class TextNormalizer {
    normalize($: cheerio.CheerioAPI): void {
        $("*")
            .contents()
            .filter((_, node) => node.type === "text")
            .each((_, node) => {
                if (node.type !== "text" || !("data" in node) || typeof node.data !== "string") {
                    return;
                }

                node.data = node.data
                    .replace(/\u00a0/g, " ")
                    .replace(/\s+/g, " ")
                    .trim();
            });
    }
}