import type {
    CandidateProfile,
} from "../profile/profile.types";

export interface CandidateMemoryRepository {
    getCurrentProfile(
        candidateId: string,
    ): Promise<CandidateProfile | null>;

    saveProfile(
        profile: CandidateProfile,
    ): Promise<void>;

    saveProfileVersion(
        profile: CandidateProfile,
    ): Promise<void>;
}