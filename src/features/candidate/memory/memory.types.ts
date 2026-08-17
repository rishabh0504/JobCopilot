import type {
    CandidateProfile,
} from "../profile/profile.types";

export interface CandidateMemorySnapshot {
    candidateId: string;

    currentProfileId: string;

    profileVersion: number;

    updatedAt: string;
}

export interface CandidateProfileVersion {
    profile: CandidateProfile;

    createdAt: string;
}