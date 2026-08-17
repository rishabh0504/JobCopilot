import * as cheerio from "cheerio";
import { ElementRemover } from "@/features/web-extractor/sanitizer/ElementRemover";
import { AttributeCleaner } from "@/features/web-extractor/sanitizer/AttributeCleaner";
import { BoilerplateRemover } from "@/features/web-extractor/sanitizer/BoilerplateRemover";
import { TextNormalizer } from "@/features/web-extractor/sanitizer/TextNormalizer";
import { EmptyElementRemover } from "@/features/web-extractor/sanitizer/EmptyElementRemover";

export class PageSanitizer {
    constructor(
        private readonly elementRemover: ElementRemover,
        private readonly attributeCleaner: AttributeCleaner,
        private readonly boilerplateRemover: BoilerplateRemover,
        private readonly textNormalizer: TextNormalizer,
        private readonly emptyElementRemover: EmptyElementRemover,
    ) { }

    sanitize(html: string): string {
        const $ = cheerio.load(html);

        this.elementRemover.remove($);
        this.boilerplateRemover.remove($);
        this.attributeCleaner.clean($);
        this.textNormalizer.normalize($);
        this.emptyElementRemover.remove($);

        return this.compact($);
    }

    extractText(html: string): string {
        const $ = cheerio.load(html);
        return $("body")
            .text()
            .replace(/\u00a0/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    private compact($: cheerio.CheerioAPI): string {
        return $("body")
            .html()
            ?.replace(/>\s+</g, "><")
            .trim() ?? "";
    }
}