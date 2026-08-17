export type StreamMessage<T = unknown> =
    | StreamStartMessage
    | StreamChunkMessage<T>
    | StreamCompleteMessage
    | StreamErrorMessage
    | StreamCancelMessage;

export interface StreamStartMessage {
    type: "stream:start";
    requestId: string;
}

export interface StreamChunkMessage<T> {
    type: "stream:chunk";
    requestId: string;
    chunk: T;
}

export interface StreamCompleteMessage {
    type: "stream:complete";
    requestId: string;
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