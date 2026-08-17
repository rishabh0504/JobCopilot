import { z } from "zod";

import type {
    CandidateProfile,
} from "./profile.types";

const CandidateLinkSchema = z.object({
    type: z.enum([
        "linkedin",
        "github",
        "portfolio",
        "other",
    ]).catch("other"),

    url: z.string().default(""),
});

const CandidateIdentitySchema = z.object({
    name: z.string().optional().default(""),
    email: z.string().optional().default(""),
    phone: z.string().optional().default(""),
    location: z.string().optional().default(""),

    links: z.array(
        CandidateLinkSchema,
    ).default([]),
});

const CandidateExperienceSchema =
    z.object({
        id: z.string().default(() => crypto.randomUUID()),

        company: z.string().default("Unknown Company"),

        title: z.string().default("Software Engineer"),

        startDate: z.string().optional(),

        endDate: z.string().optional(),

        location: z.string().optional(),

        responsibilities: z.array(
            z.string(),
        ).default([]),

        technologies: z.array(
            z.string(),
        ).default([]),

        domains: z.array(
            z.string(),
        ).default([]),

        achievements: z.array(
            z.string(),
        ).default([]),

        evidenceIds: z.array(
            z.string(),
        ).default([]),
    });

const CandidateSkillSchema = z.object({
    id: z.string().default(() => crypto.randomUUID()),

    name: z.string().default("Skill"),

    category: z.enum([
        "language",
        "framework",
        "database",
        "cloud",
        "devops",
        "architecture",
        "security",
        "testing",
        "messaging",
        "tool",
        "domain",
        "frontend",
        "backend",
        "ai",
        "other",
    ]).catch("other"),

    yearsOfExperience:
        z.number().nonnegative().optional(),

    proficiency: z
        .enum([
            "beginner",
            "intermediate",
            "advanced",
        ])
        .catch("intermediate")
        .optional(),

    evidenceIds: z.array(
        z.string(),
    ).default([]),
});

const CandidateEducationSchema =
    z.preprocess((val: any) => {
        if (typeof val === 'object' && val !== null) {
            return {
                ...val,
                field: val.field || val.fieldOfStudy || val.major || val.branch || val.specialization || undefined,
                endDate: val.endDate || val.graduationYear || val.year || undefined,
            };
        }
        return val;
    }, z.object({
        id: z.string().default(() => crypto.randomUUID()),

        institution: z.string().default("University"),

        degree: z.string().optional(),

        field: z.string().optional(),

        startDate: z.string().optional(),

        endDate: z.string().optional(),

        evidenceIds: z.array(
            z.string(),
        ).default([]),
    }));

const CandidateCertificationSchema =
    z.object({
        id: z.string().default(() => crypto.randomUUID()),

        name: z.string().default("Certification"),

        issuer: z.string().optional(),

        date: z.string().optional(),

        credentialId: z.string().optional(),

        evidenceIds: z.array(
            z.string(),
        ).default([]),
    });

const CandidateProjectSchema =
    z.object({
        id: z.string().default(() => crypto.randomUUID()),

        name: z.string().default("Project"),

        description: z.string().optional(),

        technologies: z.array(
            z.string(),
        ).default([]),

        responsibilities: z.array(
            z.string(),
        ).default([]),

        achievements: z.array(
            z.string(),
        ).default([]),

        evidenceIds: z.array(
            z.string(),
        ).default([]),
    });

const CandidateDomainSchema =
    z.object({
        id: z.string().default(() => crypto.randomUUID()),

        name: z.string().default(""),

        evidenceIds: z.array(
            z.string(),
        ).default([]),
    });

const CandidateAchievementSchema =
    z.object({
        id: z.string().default(() => crypto.randomUUID()),

        description: z.string().default(""),

        evidenceIds: z.array(
            z.string(),
        ).default([]),
    });

const CandidateLanguageSchema =
    z.object({
        id: z.string().default(() => crypto.randomUUID()),

        name: z.string().default(""),

        proficiency: z.string().optional(),

        evidenceIds: z.array(
            z.string(),
        ).default([]),
    });

export const CandidateProfileSchema =
    z.object({
        id: z.string().default(() => crypto.randomUUID()),

        candidateId: z.string().default("candidate_default"),

        version: z.number().int().nonnegative().default(1),

        identity:
            CandidateIdentitySchema.default({ name: "", email: "", phone: "", location: "", links: [] }),

        summary: z.string().optional(),

        experience: z.array(
            CandidateExperienceSchema,
        ).default([]),

        skills: z.array(
            CandidateSkillSchema,
        ).default([]),

        education: z.array(
            CandidateEducationSchema,
        ).default([]),

        certifications: z.array(
            CandidateCertificationSchema,
        ).default([]),

        projects: z.array(
            CandidateProjectSchema,
        ).default([]),

        domains: z.array(
            CandidateDomainSchema,
        ).default([]),

        achievements: z.array(
            CandidateAchievementSchema,
        ).default([]),

        languages: z.array(
            CandidateLanguageSchema,
        ).default([]),

        sourceDocumentIds: z.array(
            z.string(),
        ).default([]),

        createdAt: z.string().default(() => new Date().toISOString()),

        updatedAt: z.string().default(() => new Date().toISOString()),
    });

export class CandidateProfileValidator {
    validate(
        value: unknown,
    ): CandidateProfile {
        const raw = (typeof value === "object" && value !== null) ? value as Record<string, any> : {};
        const safeData = {
            id: raw.id || crypto.randomUUID(),
            candidateId: raw.candidateId || "candidate_default",
            version: typeof raw.version === "number" ? raw.version : 1,
            identity: {
                name: raw.identity?.name || "",
                email: raw.identity?.email || "",
                phone: raw.identity?.phone || "",
                location: raw.identity?.location || "",
                links: Array.isArray(raw.identity?.links) ? raw.identity.links : [],
            },
            summary: raw.summary || "",
            experience: Array.isArray(raw.experience) ? raw.experience.map((exp: any, i: number) => ({
                id: exp.id || `exp_${i + 1}`,
                company: exp.company || "Unknown Company",
                title: exp.title || "Software Engineer",
                startDate: exp.startDate || "",
                endDate: exp.endDate || "",
                location: exp.location || "",
                responsibilities: Array.isArray(exp.responsibilities) ? exp.responsibilities : [],
                technologies: Array.isArray(exp.technologies) ? exp.technologies : [],
                domains: Array.isArray(exp.domains) ? exp.domains : [],
                achievements: Array.isArray(exp.achievements) ? exp.achievements : [],
                evidenceIds: Array.isArray(exp.evidenceIds) ? exp.evidenceIds : [],
            })) : [],
            skills: Array.isArray(raw.skills) ? raw.skills.map((s: any, i: number) => {
                if (typeof s === "string") {
                    return {
                        id: `skill_${i + 1}`,
                        name: s,
                        category: "other",
                        proficiency: "intermediate",
                        evidenceIds: [],
                    };
                }
                return {
                    id: s.id || `skill_${i + 1}`,
                    name: s.name || s.canonicalName || `Skill ${i + 1}`,
                    category: s.category || "other",
                    yearsOfExperience: typeof s.yearsOfExperience === "number" ? s.yearsOfExperience : undefined,
                    proficiency: s.proficiency || "intermediate",
                    evidenceIds: Array.isArray(s.evidenceIds) ? s.evidenceIds : [],
                };
            }) : [],
            education: Array.isArray(raw.education) ? raw.education.map((edu: any, i: number) => ({
                id: edu.id || `edu_${i + 1}`,
                institution: edu.institution || "University",
                degree: edu.degree || "",
                field: edu.field || edu.fieldOfStudy || "",
                startDate: edu.startDate || "",
                endDate: edu.endDate || "",
                evidenceIds: Array.isArray(edu.evidenceIds) ? edu.evidenceIds : [],
            })) : [],
            certifications: Array.isArray(raw.certifications) ? raw.certifications.map((c: any, i: number) => ({
                id: c.id || `cert_${i + 1}`,
                name: typeof c === "string" ? c : (c.name || `Certification ${i + 1}`),
                issuer: c.issuer || "",
                date: c.date || "",
                credentialId: c.credentialId || "",
                evidenceIds: Array.isArray(c.evidenceIds) ? c.evidenceIds : [],
            })) : [],
            projects: Array.isArray(raw.projects) ? raw.projects.map((p: any, i: number) => ({
                id: p.id || `proj_${i + 1}`,
                name: typeof p === "string" ? p : (p.name || `Project ${i + 1}`),
                description: p.description || "",
                technologies: Array.isArray(p.technologies) ? p.technologies : [],
                responsibilities: Array.isArray(p.responsibilities) ? p.responsibilities : [],
                achievements: Array.isArray(p.achievements) ? p.achievements : [],
                evidenceIds: Array.isArray(p.evidenceIds) ? p.evidenceIds : [],
            })) : [],
            domains: Array.isArray(raw.domains) ? raw.domains.map((d: any, i: number) => ({
                id: d.id || `dom_${i + 1}`,
                name: typeof d === "string" ? d : (d.name || ""),
                evidenceIds: Array.isArray(d.evidenceIds) ? d.evidenceIds : [],
            })) : [],
            achievements: Array.isArray(raw.achievements) ? raw.achievements.map((a: any, i: number) => ({
                id: a.id || `ach_${i + 1}`,
                description: typeof a === "string" ? a : (a.description || a.name || ""),
                evidenceIds: Array.isArray(a.evidenceIds) ? a.evidenceIds : [],
            })) : [],
            languages: Array.isArray(raw.languages) ? raw.languages.map((l: any) => ({
                id: crypto.randomUUID(),
                name: typeof l === "string" ? l : (l.name || ""),
                proficiency: l.proficiency || "fluent",
                evidenceIds: [],
            })) : [],
            sourceDocumentIds: Array.isArray(raw.sourceDocumentIds) ? raw.sourceDocumentIds : [],
            createdAt: raw.createdAt || new Date().toISOString(),
            updatedAt: raw.updatedAt || new Date().toISOString(),
        };

        return CandidateProfileSchema.parse(safeData);
    }

    safeValidate(value: unknown) {
        try {
            const parsed = this.validate(value);
            return { success: true as const, data: parsed };
        } catch (error) {
            return { success: false as const, error };
        }
    }
}