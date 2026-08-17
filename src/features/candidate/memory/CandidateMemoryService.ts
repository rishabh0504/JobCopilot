import type {
    CandidateProfile,
} from "../profile/profile.types";
import type {
    CandidateMemoryRepository,
} from "./CandidateMemoryRepository";
import type { CandidateResumeEntry } from "./ChromeCandidateMemoryRepository";

export class CandidateMemoryService {
    constructor(
        private readonly repository: CandidateMemoryRepository,
    ) { }

    async getCurrentProfile(
        candidateId: string,
    ): Promise<CandidateProfile | null> {
        return this.repository.getCurrentProfile(
            candidateId,
        );
    }

    async saveProfile(
        profile: CandidateProfile,
    ): Promise<void> {
        await this.repository.saveProfileVersion(
            profile,
        );

        await this.repository.saveProfile(
            profile,
        );
    }

    async getResumeList(): Promise<CandidateResumeEntry[]> {
        if ('getResumeList' in this.repository) {
            return (this.repository as any).getResumeList();
        }
        return [];
    }

    async saveResumeEntry(entry: CandidateResumeEntry): Promise<void> {
        if ('saveResumeEntry' in this.repository) {
            await (this.repository as any).saveResumeEntry(entry);
        }
    }

    async deleteResumeEntry(id: string): Promise<CandidateResumeEntry[]> {
        if ('deleteResumeEntry' in this.repository) {
            return (this.repository as any).deleteResumeEntry(id);
        }
        return [];
    }

    async getActiveProfileId(): Promise<string> {
        if ('getActiveProfileId' in this.repository) {
            return (this.repository as any).getActiveProfileId();
        }
        return 'master';
    }

    async setActiveProfileId(id: string): Promise<void> {
        if ('setActiveProfileId' in this.repository) {
            await (this.repository as any).setActiveProfileId(id);
        }
    }


    /**
     * Dynamically adds a skill to the candidate's general skills and/or selected experience roles.
     */
    async addSkillToProfile(
        candidateId: string,
        skillName: string,
        targets: { addToGeneralSkills: boolean; experienceIds: string[] }
    ): Promise<CandidateProfile | null> {
        const profile = await this.getCurrentProfile(candidateId);
        if (!profile) return null;

        const trimmedSkill = skillName.trim();
        if (!trimmedSkill) return profile;

        const updatedProfile = { ...profile };

        // 1. Add to general skills if requested
        if (targets.addToGeneralSkills) {
            const existingSkills = updatedProfile.skills || [];
            const exists = existingSkills.some(
                (s) => s.name.toLowerCase() === trimmedSkill.toLowerCase()
            );

            if (!exists) {
                updatedProfile.skills = [
                    ...existingSkills,
                    {
                        id: `skill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        name: trimmedSkill,
                        category: "other",
                        proficiency: "advanced",
                        evidenceIds: [],
                    },
                ];
            }
        }

        // 2. Add to selected work experiences dynamically
        if (targets.experienceIds && targets.experienceIds.length > 0) {
            updatedProfile.experience = (updatedProfile.experience || []).map((exp) => {
                if (targets.experienceIds.includes(exp.id)) {
                    const existingTechs = exp.technologies || [];
                    const exists = existingTechs.some(
                        (t) => t.toLowerCase() === trimmedSkill.toLowerCase()
                    );
                    return {
                        ...exp,
                        technologies: exists ? existingTechs : [...existingTechs, trimmedSkill],
                    };
                }
                return exp;
            });
        }

        updatedProfile.updatedAt = new Date().toISOString();
        await this.saveProfile(updatedProfile);
        return updatedProfile;
    }
}