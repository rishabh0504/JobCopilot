import { PageSanitizer } from "@/features/web-extractor/sanitizer/PageSanitizer";
import { ElementRemover } from "@/features/web-extractor/sanitizer/ElementRemover";
import { AttributeCleaner } from "@/features/web-extractor/sanitizer/AttributeCleaner";
import { BoilerplateRemover } from "@/features/web-extractor/sanitizer/BoilerplateRemover";
import { TextNormalizer } from "@/features/web-extractor/sanitizer/TextNormalizer";
import { EmptyElementRemover } from "@/features/web-extractor/sanitizer/EmptyElementRemover";
import { SanitizedPage } from "@/features/web-extractor/types/page.type";

const defaultSanitizer = new PageSanitizer(
    new ElementRemover(),
    new AttributeCleaner(),
    new BoilerplateRemover(),
    new TextNormalizer(),
    new EmptyElementRemover(),
);

export function sanitizePageContent(raw: {
    html: string;
    url: string;
    title: string;
}): SanitizedPage {
    const sanitizedHtml = defaultSanitizer.sanitize(raw.html);
    const text = defaultSanitizer.extractText(sanitizedHtml);
    const originalCharacterCount = raw.html.length;
    const characterCount = sanitizedHtml.length;

    return {
        url: raw.url,
        title: raw.title,
        html: sanitizedHtml,
        text,
        metadata: {
            characterCount,
            wordCount: text.split(/\s+/).filter(Boolean).length,
            originalCharacterCount,
            compressionRatio:
                originalCharacterCount === 0
                    ? 1
                    : characterCount / originalCharacterCount,
        },
    };
}