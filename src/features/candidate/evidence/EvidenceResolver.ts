import type {
    CandidateEvidence,
} from "./evidence.types";

import type {
    EvidenceRepository,
} from "./EvidenceService";

export class EvidenceResolver {
    constructor(
        private readonly repository: EvidenceRepository,
    ) { }

    async resolve(
        evidenceIds: string[],
    ): Promise<CandidateEvidence[]> {
        const results =
            await Promise.all(
                evidenceIds.map((id) =>
                    this.repository.getById(id),
                ),
            );

        return results.filter(
            (
                evidence,
            ): evidence is CandidateEvidence =>
                evidence !== null,
        );
    }
}