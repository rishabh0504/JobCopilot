import type {
    ExtractedDocument,
} from "../extraction/extraction.types";

import {
    TextNormalizer,
} from "./TextNormalizer";

import {
    SectionDetector,
} from "./SectionDetector";

import type {
    NormalizedDocument,
    NormalizedBlock,
    ResumeSection,
} from "./normalization.types";

const ALL_SECTIONS: ResumeSection[] = [
    "contact",
    "summary",
    "experience",
    "education",
    "skills",
    "projects",
    "certifications",
    "achievements",
    "languages",
    "other",
];

export class DocumentNormalizer {
    constructor(
        private readonly textNormalizer = new TextNormalizer(),
        private readonly sectionDetector = new SectionDetector(),
    ) { }

    normalize(
        document: ExtractedDocument,
    ): NormalizedDocument {
        const sections = Object.fromEntries(
            ALL_SECTIONS.map((section) => [
                section,
                [],
            ]),
        ) as unknown as Record<ResumeSection, NormalizedBlock[]>;

        let currentSection: ResumeSection = "other";

        const blocks: NormalizedBlock[] = [];

        for (const block of document.blocks) {
            const text =
                this.textNormalizer.normalize(block.text);

            if (!text) {
                continue;
            }

            const detected =
                this.sectionDetector.detect(text);

            if (detected) {
                currentSection = detected;
                continue;
            }

            const normalizedBlock: NormalizedBlock = {
                id: block.id,
                order: block.order,
                text,
                type: block.type,
                pageNumber: block.pageNumber,
                section: currentSection,
            };

            blocks.push(normalizedBlock);
            sections[currentSection].push(
                normalizedBlock,
            );
        }

        return {
            documentId: document.documentId,
            blocks,
            plainText: blocks
                .map((block) => block.text)
                .join("\n"),
            sections,
        };
    }
}