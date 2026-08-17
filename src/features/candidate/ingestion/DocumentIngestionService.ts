import { DocumentHashService } from "./DocumentHashService";
import { DocumentValidator } from "./DocumentValidator";

import type {
    CandidateDocument,
    DocumentIngestionInput,
} from "./ingestion.types";

export class DocumentIngestionService {
    constructor(
        private readonly validator = new DocumentValidator(),
        private readonly hashService = new DocumentHashService(),
    ) { }

    async ingest(
        input: DocumentIngestionInput,
    ): Promise<CandidateDocument> {
        const validation = this.validator.validate(
            input.file,
            input.fileName,
            input.mimeType,
        );

        if (!validation.valid) {
            throw new Error(validation.errors.join(" "));
        }

        const contentHash =
            await this.hashService.calculateHash(input.file);

        const now = new Date().toISOString();

        return {
            id: crypto.randomUUID(),
            candidateId: input.candidateId,
            type: "resume",
            status: "uploaded",

            metadata: {
                fileName: input.fileName,
                mimeType: input.mimeType,
                fileSize: input.file.byteLength,
                contentHash,
            },

            createdAt: now,
            updatedAt: now,
        };
    }
}