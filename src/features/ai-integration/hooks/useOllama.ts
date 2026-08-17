import {
    useCallback,
    useEffect,
    useRef,
} from "react";

import {
    usePortStream,
} from "./usePortStream";

import {
    useStreaming,
} from "./useStreaming";

import type {
    OllamaChatRequest,
    OllamaStreamChunk,
} from "../client/ollama.types";

export function useOllama() {
    const stream =
        useStreaming<OllamaStreamChunk>({
            getText: (chunk) =>
                chunk.message?.content ?? "",
        });

    const port =
        usePortStream<OllamaStreamChunk>({
            portName: "ollama-stream",
        });

    const activeRequestIdRef = useRef<string | null>(null);

    useEffect(() => {
        port.connect();

        return port.disconnect;
    }, [
        port.connect,
        port.disconnect,
    ]);

    useEffect(() => {
        return port.subscribe(
            (message) => {
                // Stale-request protection: ignore chunks/events from earlier requests
                if (message.requestId !== activeRequestIdRef.current) {
                    return;
                }

                switch (message.type) {
                    case "stream:start":
                        stream.start();
                        break;

                    case "stream:chunk":
                        stream.push(
                            message.chunk,
                        );
                        break;

                    case "stream:complete":
                        activeRequestIdRef.current = null;
                        stream.complete();
                        break;

                    case "stream:error":
                        activeRequestIdRef.current = null;
                        stream.fail(
                            message.error,
                        );
                        break;
                }
            },
        );
    }, [
        port.subscribe,
        stream.start,
        stream.push,
        stream.complete,
        stream.fail,
    ]);

    const chat = useCallback(
        (request: OllamaChatRequest) => {
            const requestId = crypto.randomUUID();
            activeRequestIdRef.current = requestId;

            const portInstance = port.connect();
            portInstance.postMessage({
                type: "stream:start",
                requestId,
                payload: request,
            });

            return requestId;
        },
        [port.connect],
    );

    const cancel =
        useCallback(() => {
            port.cancel();
            activeRequestIdRef.current = null;
            stream.reset();
        }, [
            port.cancel,
            stream.reset,
        ]);

    return {
        chat,
        cancel,

        output: stream.output,
        chunks: stream.chunks,

        isStreaming:
            stream.isStreaming,

        isComplete:
            stream.isComplete,

        error:
            stream.error,

        isConnected:
            port.isConnected,
    };
}