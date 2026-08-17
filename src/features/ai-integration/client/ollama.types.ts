export interface OllamaMessage {
    role: "system" | "user" | "assistant";
    content: string;
}

export interface OllamaChatRequest {
    model: string;
    messages: OllamaMessage[];
    format?: string;

    options?: {
        temperature?: number;
        top_p?: number;
        num_ctx?: number;
    };
}

export interface OllamaStreamChunk {
    model: string;

    message?: {
        role?: string;
        content?: string;
    };

    done: boolean;

    done_reason?: string;

    error?: string;
}