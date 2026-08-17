import {
    useCallback,
    useEffect,
    useRef,
    useState,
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
    const [matchStep, setMatchStep] = useState<string | null>(null);
    const [matchTokens, setMatchTokens] = useState<number>(0);
    const [matchResult, setMatchResult] = useState<any | null>(null);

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
                if (activeRequestIdRef.current && message.requestId !== activeRequestIdRef.current) {
                    return;
                }

                switch (message.type) {
                    case "stream:start":
                        stream.start();
                        break;

                    case "stream:step":
                        setMatchStep(message.step);
                        setMatchTokens(message.tokens || 0);
                        break;

                    case "stream:chunk":
                        if (message.step) {
                            setMatchStep(message.step);
                        }
                        stream.push(
                            message.chunk,
                        );
                        break;

                    case "stream:complete":
                        activeRequestIdRef.current = null;
                        if (message.result) {
                            setMatchResult(message.result);
                        }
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

    /**
     * Dispatches a background 2-Stage Matching pipeline execution to the Service Worker.
     */
    const startMatch = useCallback(
        (payload: {
            jobText: string;
            candidate: any;
            matchUrl: string;
            model?: string;
        }) => {
            const requestId = `match-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            activeRequestIdRef.current = requestId;
            setMatchStep("evaluating_step1");
            setMatchTokens(0);
            setMatchResult(null);

            const portInstance = port.connect();
            portInstance.postMessage({
                type: "stream:match_start",
                requestId,
                payload,
            });

            return requestId;
        },
        [port.connect],
    );

    /**
     * Rebinds the popup's port to an active background stream (JD or match).
     */
    const reattach = useCallback(
        (target: { tabUrl?: string; matchUrl?: string; candidateId?: string }) => {
            const requestId = `reattach-${Date.now()}`;
            activeRequestIdRef.current = requestId;

            const portInstance = port.connect();
            portInstance.postMessage({
                type: "stream:reattach",
                requestId,
                ...target,
            });

            return requestId;
        },
        [port.connect],
    );

    /**
     * chatAsync — Promise-based wrapper around the port stream.
     */
    const chatAsync = useCallback(
        (
            request: OllamaChatRequest & Record<string, unknown>,
            onProgress?: (accumulated: string) => void,
        ): Promise<string> => {
            return new Promise((resolve, reject) => {
                const requestId = crypto.randomUUID();
                let accumulated = "";

                const unsubscribe = port.subscribe((message) => {
                    if (message.requestId !== requestId) return;

                    switch (message.type) {
                        case "stream:chunk": {
                            const chunkText =
                                (message as any).chunk?.message?.content ?? "";
                            accumulated += chunkText;
                            onProgress?.(accumulated);
                            break;
                        }

                        case "stream:complete":
                            unsubscribe();
                            resolve(accumulated);
                            break;

                        case "stream:error":
                            unsubscribe();
                            reject(
                                new Error(
                                    (message as any).error ||
                                        "Stream error",
                                ),
                            );
                            break;
                    }
                });

                const portInstance = port.connect();
                portInstance.postMessage({
                    type: "stream:start",
                    requestId,
                    payload: request,
                });
            });
        },
        [port.connect, port.subscribe],
    );

    const cancel =
        useCallback(() => {
            const reqId = activeRequestIdRef.current;
            port.cancel(reqId || undefined);
            activeRequestIdRef.current = null;
            stream.reset();
            setMatchStep(null);
            setMatchTokens(0);
        }, [
            port.cancel,
            stream.reset,
        ]);


    return {
        chat,
        chatAsync,
        startMatch,
        reattach,
        cancel,

        matchStep,
        matchTokens,
        matchResult,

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