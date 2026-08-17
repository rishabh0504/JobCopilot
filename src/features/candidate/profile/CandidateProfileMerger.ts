import type {
    CandidateProfile,
} from "./profile.types";

export class CandidateProfileMerger {
    merge(
        current: CandidateProfile | null,
        incoming: CandidateProfile,
    ): CandidateProfile {
        if (!current) {
            return {
                ...incoming,
                version: 1,
            };
        }

        return {
            ...incoming,

            id: current.id,

            candidateId:
                current.candidateId,

            version:
                current.version + 1,

            identity: {
                ...current.identity,
                ...incoming.identity,

                links: this.mergeUnique(
                    current.identity.links,
                    incoming.identity.links,
                    (item) => item.url,
                ),
            },

            experience: this.mergeUnique(
                current.experience,
                incoming.experience,
                (item) =>
                    `${item.company}:${item.title}`,
            ),

            skills: this.mergeUnique(
                current.skills,
                incoming.skills,
                (item) =>
                    `${item.name}:${item.category}`,
            ),

            education: this.mergeUnique(
                current.education,
                incoming.education,
                (item) =>
                    `${item.institution}:${item.degree ?? ""}`,
            ),

            certifications: this.mergeUnique(
                current.certifications,
                incoming.certifications,
                (item) => item.name,
            ),

            projects: this.mergeUnique(
                current.projects,
                incoming.projects,
                (item) => item.name,
            ),

            domains: this.mergeUnique(
                current.domains,
                incoming.domains,
                (item) => item.name,
            ),

            achievements: this.mergeUnique(
                current.achievements,
                incoming.achievements,
                (item) => item.description,
            ),

            languages: this.mergeUnique(
                current.languages,
                incoming.languages,
                (item) => item.name,
            ),

            sourceDocumentIds:
                this.mergeStrings(
                    current.sourceDocumentIds,
                    incoming.sourceDocumentIds,
                ),

            updatedAt:
                new Date().toISOString(),
        };
    }

    private mergeUnique<T>(
        current: T[],
        incoming: T[],
        key: (item: T) => string,
    ): T[] {
        const map = new Map<string, T>();

        for (const item of current) {
            map.set(key(item), item);
        }

        for (const item of incoming) {
            map.set(key(item), item);
        }

        return Array.from(map.values());
    }

    private mergeStrings(
        current: string[],
        incoming: string[],
    ): string[] {
        return Array.from(
            new Set([
                ...current,
                ...incoming,
            ]),
        );
    }
}