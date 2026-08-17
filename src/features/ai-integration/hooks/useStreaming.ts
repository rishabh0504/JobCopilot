import {
    useCallback,
    useRef,
    useState,
} from "react";

import type {
    StreamingState,
    UseStreamingOptions,
} from "../types/streaming.types";

export function useStreaming<T>(
    options: UseStreamingOptions<T>,
) {
    const {
        getText,
        onChunk,
        onComplete,
        onError,
    } = options;

    const [state, setState] =
        useState<StreamingState<T>>({
            chunks: [],
            output: "",
            isStreaming: false,
            isComplete: false,
            error: null,
        });

    const outputRef =
        useRef("");

    const start = useCallback(() => {
        outputRef.current = "";

        setState({
            chunks: [],
            output: "",
            isStreaming: true,
            isComplete: false,
            error: null,
        });
    }, []);

    const push = useCallback(
        (chunk: T) => {
            const text = getText ? getText(chunk) : "";

            outputRef.current += text;
            const currentOutput = outputRef.current;

            setState((previous) => ({
                ...previous,
                chunks: [...previous.chunks, chunk],
                output: currentOutput,
                isStreaming: true,
                isComplete: false,
                error: null,
            }));

            onChunk?.(chunk);
        },
        [getText, onChunk],
    );

    const complete = useCallback(() => {
        setState((previous) => ({
            ...previous,

            isStreaming: false,
            isComplete: true,
        }));

        onComplete?.(outputRef.current);
    }, [onComplete]);

    const fail = useCallback(
        (error: Error | string) => {
            const normalized =
                error instanceof Error
                    ? error
                    : new Error(error);

            setState((previous) => ({
                ...previous,

                isStreaming: false,
                isComplete: false,

                error: normalized,
            }));

            onError?.(normalized);
        },
        [onError],
    );

    const reset = useCallback(() => {
        outputRef.current = "";

        setState({
            chunks: [],
            output: "",
            isStreaming: false,
            isComplete: false,
            error: null,
        });
    }, []);

    const stop = useCallback(() => {
        setState((previous) => ({
            ...previous,
            isStreaming: false,
        }));
    }, []);

    return {
        ...state,

        start,
        push,
        complete,
        fail,
        reset,
        stop,
    };
}