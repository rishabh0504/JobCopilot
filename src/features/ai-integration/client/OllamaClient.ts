import type {
    OllamaChatRequest,
    OllamaStreamChunk,
} from "./ollama.types";

export class OllamaClient {
    constructor(
        private readonly baseUrl: string,
        private readonly apiKey?: string,
    ) { }

    async *chat(
        request: OllamaChatRequest,
        signal: AbortSignal,
    ): AsyncGenerator<OllamaStreamChunk> {
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
        };

        if (this.apiKey && this.apiKey.trim().length > 0) {
            headers["Authorization"] = `Bearer ${this.apiKey.trim()}`;
        }

        // Normalize base URL so whether user provides https://ollama.com, https://ollama.com/api, or http://localhost:11434, the final endpoint is correct.
        const cleanBase = this.baseUrl.trim().replace(/\/+$/, "");
        const chatEndpoint = cleanBase.endsWith("/api")
            ? `${cleanBase}/chat`
            : `${cleanBase}/api/chat`;

        const response =
            await fetch(
                chatEndpoint,
                {
                    method: "POST",
                    headers,
                    body: JSON.stringify({
                        ...request,
                        stream: true,
                    }),
                    signal,
                },
            );

        if (!response.ok) {
            throw new Error(
                `Ollama returned ${response.status}`,
            );
        }

        if (!response.body) {
            throw new Error(
                "Ollama response has no body",
            );
        }

        const reader =
            response.body.getReader();

        const decoder =
            new TextDecoder();

        let buffer = "";

        try {
            while (true) {
                const {
                    done,
                    value,
                } = await reader.read();

                if (done) {
                    break;
                }

                buffer += decoder.decode(
                    value,
                    {
                        stream: true,
                    },
                );

                const lines =
                    buffer.split("\n");

                buffer =
                    lines.pop() ?? "";

                for (
                    const line of lines
                ) {
                    const trimmed =
                        line.trim();

                    if (!trimmed) {
                        continue;
                    }

                    yield JSON.parse(
                        trimmed,
                    ) as OllamaStreamChunk;
                }
            }

            if (buffer.trim()) {
                yield JSON.parse(
                    buffer.trim(),
                ) as OllamaStreamChunk;
            }
        } finally {
            reader.releaseLock();
        }
    }
}