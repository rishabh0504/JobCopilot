export class DocumentHashService {
    async calculateHash(file: ArrayBuffer): Promise<string> {
        const digest = await crypto.subtle.digest("SHA-256", file);

        return Array.from(new Uint8Array(digest))
            .map((byte) => byte.toString(16).padStart(2, "0"))
            .join("");
    }
}