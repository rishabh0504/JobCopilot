export type StreamMessage<T = unknown> =
    | StreamStartMessage
    | StreamMatchStartMessage
    | StreamReattachMessage
    | StreamStepMessage
    | StreamChunkMessage<T>
    | StreamCompleteMessage<T>
    | StreamErrorMessage
    | StreamCancelMessage;

export interface StreamStartMessage {
    type: "stream:start";
    requestId: string;
    payload?: Record<string, unknown>;
}

export interface StreamMatchStartMessage {
    type: "stream:match_start";
    requestId: string;
    payload: {
        jobText: string;
        candidate: any;
        matchUrl: string;
        model?: string;
    };
}

export interface StreamReattachMessage {
    type: "stream:reattach";
    requestId: string;
    tabUrl?: string;
    matchUrl?: string;
    candidateId?: string;
}

export interface StreamStepMessage {
    type: "stream:step";
    requestId: string;
    step: "evaluating_step1" | "evaluating_step2" | "completed" | "generating_resume" | string;
    tokens: number;
}

export interface StreamChunkMessage<T> {
    type: "stream:chunk";
    requestId: string;
    step?: string;
    chunk: T;
}

export interface StreamCompleteMessage<T = unknown> {
    type: "stream:complete";
    requestId: string;
    result?: T;
}

export interface StreamErrorMessage {
    type: "stream:error";
    requestId: string;
    error: string;
}

export interface StreamCancelMessage {
    type: "stream:cancel";
    requestId: string;
}