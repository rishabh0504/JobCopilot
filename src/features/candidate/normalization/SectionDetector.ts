import type {
    ResumeSection,
} from "./normalization.types";

const SECTION_ALIASES: Record<
    ResumeSection,
    string[]
> = {
    contact: [
        "contact",
        "contact information",
    ],

    summary: [
        "summary",
        "professional summary",
        "profile",
        "about me",
        "objective",
    ],

    experience: [
        "experience",
        "work experience",
        "professional experience",
        "employment history",
        "career history",
    ],

    education: [
        "education",
        "academic background",
        "qualifications",
    ],

    skills: [
        "skills",
        "technical skills",
        "core skills",
        "technical expertise",
    ],

    projects: [
        "projects",
        "personal projects",
        "key projects",
    ],

    certifications: [
        "certifications",
        "certificates",
        "licenses",
    ],

    achievements: [
        "achievements",
        "awards",
        "accomplishments",
    ],

    languages: [
        "languages",
        "language skills",
    ],

    other: [],
};

export class SectionDetector {
    detect(text: string): ResumeSection | undefined {
        const normalized = text
            .trim()
            .toLowerCase()
            .replace(/[:]/g, "");

        for (const [section, aliases] of Object.entries(
            SECTION_ALIASES,
        )) {
            if (aliases.includes(normalized)) {
                return section as ResumeSection;
            }
        }

        return undefined;
    }
}