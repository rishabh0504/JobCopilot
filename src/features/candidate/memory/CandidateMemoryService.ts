import type {
    CandidateProfile,
} from "../profile/profile.types";

import type {
    CandidateMemoryRepository,
} from "./CandidateMemoryRepository";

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
}