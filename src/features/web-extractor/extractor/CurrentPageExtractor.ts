

import { PageSanitizer } from "@/features/web-extractor/sanitizer/PageSanitizer";
import { PageExtractor, SanitizedPage } from "@/features/web-extractor/types/page.type";

export class CurrentPageExtractor
    implements PageExtractor {
    constructor(
        private readonly sanitizer: PageSanitizer,
    ) { }

    extract(): SanitizedPage {
        const originalHtml =
            document.documentElement.outerHTML;

        const sanitizedHtml =
            this.sanitizer.sanitize(originalHtml);

        const text =
            this.sanitizer.extractText(sanitizedHtml);

        const originalCharacterCount =
            originalHtml.length;

        const characterCount =
            sanitizedHtml.length;

        return {
            url: window.location.href,

            title: document.title.trim(),

            html: sanitizedHtml,

            text,

            metadata: {
                characterCount,

                wordCount: text
                    .split(/\s+/)
                    .filter(Boolean)
                    .length,

                originalCharacterCount,

                compressionRatio:
                    originalCharacterCount === 0
                        ? 1
                        : characterCount / originalCharacterCount,
            },
        };
    }
}