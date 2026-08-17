export interface StreamingState<TChunk> {
    chunks: TChunk[];
    output: string;
    isStreaming: boolean;
    isComplete: boolean;
    error: Error | null;
}

export interface UseStreamingOptions<TChunk> {
    getText?: (chunk: TChunk) => string;
    onChunk?: (chunk: TChunk) => void;
    onComplete?: (output: string) => void;
    onError?: (error: Error) => void;
}

export interface UseStreamingReturn<TChunk> extends StreamingState<TChunk> {
    start: () => void;
    push: (chunk: TChunk) => void;
    complete: () => void;
    fail: (error: Error | string) => void;
    reset: () => void;
    stop: () => void;
}