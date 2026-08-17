import type {
    CandidateProfile,
} from "../profile/profile.types";

import type {
    CandidateMemoryChunk,
} from "./embeddings.types";

export class CandidateChunker {
    chunk(
        profile: CandidateProfile,
    ): CandidateMemoryChunk[] {
        const chunks: CandidateMemoryChunk[] = [];

        for (const experience of profile.experience) {
            chunks.push({
                id: crypto.randomUUID(),

                candidateId:
                    profile.candidateId,

                sourceType:
                    "experience",

                sourceId:
                    experience.id,

                content: [
                    experience.title,
                    experience.company,
                    experience.responsibilities.join(". "),
                    experience.technologies.join(", "),
                    experience.achievements.join(". "),
                ]
                    .filter(Boolean)
                    .join("\n"),

                metadata: {
                    company:
                        experience.company,

                    title:
                        experience.title,

                    location:
                        experience.location,
                },
            });
        }

        for (const project of profile.projects) {
            chunks.push({
                id: crypto.randomUUID(),

                candidateId:
                    profile.candidateId,

                sourceType:
                    "project",

                sourceId:
                    project.id,

                content: [
                    project.name,
                    project.description ?? "",
                    project.technologies.join(", "),
                    project.responsibilities.join(". "),
                    project.achievements.join(". "),
                ]
                    .filter(Boolean)
                    .join("\n"),

                metadata: {},
            });
        }

        for (const skill of profile.skills) {
            chunks.push({
                id: crypto.randomUUID(),

                candidateId:
                    profile.candidateId,

                sourceType:
                    "skill",

                sourceId:
                    skill.id,

                content:
                    `Skill: ${skill.name}`,

                metadata: {
                    category:
                        skill.category,

                    yearsOfExperience:
                        skill.yearsOfExperience,
                },
            });
        }

        return chunks;
    }
}