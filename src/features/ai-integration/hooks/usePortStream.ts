import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import type {
    StreamMessage,
} from "../types/stream.types";

interface UsePortStreamOptions {
    portName: string;
}

export function usePortStream<TChunk>({
    portName,
}: UsePortStreamOptions) {
    const portRef =
        useRef<chrome.runtime.Port | null>(null);

    const listenersRef =
        useRef(
            new Set<
                (message: StreamMessage<TChunk>) => void
            >(),
        );

    const requestIdRef =
        useRef<string | null>(null);

    const [isConnected, setIsConnected] =
        useState(false);

    const [error, setError] =
        useState<Error | null>(null);

    const connect = useCallback(() => {
        if (portRef.current) {
            return portRef.current;
        }

        const port =
            chrome.runtime.connect({
                name: portName,
            });

        portRef.current = port;

        setIsConnected(true);
        setError(null);

        port.onMessage.addListener(
            (message: StreamMessage<TChunk>) => {
                if (message.type === "stream:complete" || message.type === "stream:error") {
                    if (message.requestId === requestIdRef.current) {
                        requestIdRef.current = null;
                    }
                }

                for (
                    const listener
                    of Array.from(listenersRef.current)
                ) {
                    try {
                        listener(message);
                    } catch (err) {
                        console.error("[usePortStream] Listener error:", err);
                    }
                }
            },
        );

        port.onDisconnect.addListener(
            () => {
                portRef.current = null;
                setIsConnected(false);

                if (chrome.runtime.lastError) {
                    setError(
                        new Error(
                            chrome.runtime.lastError.message,
                        ),
                    );
                }
            },
        );

        return port;
    }, [portName]);

    const subscribe = useCallback(
        (
            listener: (
                message: StreamMessage<TChunk>,
            ) => void,
        ) => {
            listenersRef.current.add(
                listener,
            );

            return () => {
                listenersRef.current.delete(
                    listener,
                );
            };
        },
        [],
    );

    const send = useCallback(
        <TRequest>(request: TRequest) => {
            const port = connect();

            const requestId =
                crypto.randomUUID();

            requestIdRef.current =
                requestId;

            port.postMessage({
                type: "stream:start",
                requestId,
                payload: request,
            });

            return requestId;
        },
        [connect],
    );

    const cancel = useCallback((explicitRequestId?: string) => {
        const requestId =
            explicitRequestId || requestIdRef.current;

        if (!requestId) {
            return;
        }

        const port = portRef.current || connect();
        port.postMessage({
            type: "stream:cancel",
            requestId,
        });

        requestIdRef.current = null;
    }, [connect]);


    const disconnect = useCallback(() => {
        portRef.current?.disconnect();

        portRef.current = null;

        requestIdRef.current = null;

        setIsConnected(false);
    }, []);

    useEffect(() => {
        return () => {
            portRef.current?.disconnect();

            portRef.current = null;
        };
    }, []);

    return {
        connect,
        subscribe,
        send,
        cancel,
        disconnect,

        isConnected,
        error,
    };
}