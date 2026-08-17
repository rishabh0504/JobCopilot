import type {
    DocumentValidationResult,
} from "./ingestion.types";

const SUPPORTED_MIME_TYPES = new Set([
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export class DocumentValidator {
    validate(
        file: ArrayBuffer,
        fileName: string,
        mimeType: string,
    ): DocumentValidationResult {
        const errors: string[] = [];

        if (!fileName.trim()) {
            errors.push("File name is required.");
        }

        if (!SUPPORTED_MIME_TYPES.has(mimeType)) {
            errors.push(`Unsupported document type: ${mimeType}`);
        }

        if (file.byteLength === 0) {
            errors.push("Document is empty.");
        }

        if (file.byteLength > MAX_FILE_SIZE) {
            errors.push("Document exceeds the 10 MB size limit.");
        }

        return {
            valid: errors.length === 0,
            errors,
        };
    }
}