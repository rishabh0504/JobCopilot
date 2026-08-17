import type {
    NormalizedDocument,
} from "../normalization/normalization.types";

import type {
    CandidateProfile,
} from "./profile.types";

import {
    CandidateProfileValidator,
} from "./CandidateProfileValidator";

export interface CandidateProfileAI {
    extractCandidateProfile(
        document: NormalizedDocument,
    ): Promise<unknown>;
}

export class CandidateProfileExtractor {
    constructor(
        private readonly ai: CandidateProfileAI,

        private readonly validator =
            new CandidateProfileValidator(),
    ) { }

    async extract(
        document: NormalizedDocument,
    ): Promise<CandidateProfile> {
        const raw =
            await this.ai.extractCandidateProfile(
                document,
            );

        return this.validator.validate(raw);
    }
}