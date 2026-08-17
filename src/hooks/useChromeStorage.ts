import { useCallback, useEffect, useState } from "react";

interface UseChromeStorageOptions<T> {
    defaultValue: T;
}

interface UseChromeStorageReturn<T> {
    value: T;
    loading: boolean;
    error: Error | null;
    setValue: (value: T | ((prev: T) => T)) => Promise<void>;
    remove: () => Promise<void>;
    refresh: () => Promise<void>;
}

export function useChromeStorage<T>(
    key: string,
    options: UseChromeStorageOptions<T>
): UseChromeStorageReturn<T> {
    const { defaultValue } = options;

    const [value, setValueState] = useState<T>(defaultValue);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    const refresh = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const result = await chrome.storage.local.get(key);

            if (result[key] === undefined) {
                setValueState(defaultValue);
            } else {
                setValueState(result[key] as T);
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err
                    : new Error("Failed to read Chrome storage")
            );
        } finally {
            setLoading(false);
        }
    }, [key, defaultValue]);

    const setValue = useCallback(
        async (nextValue: T | ((prev: T) => T)) => {
            setError(null);

            try {
                const resolvedValue =
                    typeof nextValue === "function"
                        ? (nextValue as (prev: T) => T)(value)
                        : nextValue;

                await chrome.storage.local.set({
                    [key]: resolvedValue,
                });

                setValueState(resolvedValue);
            } catch (err) {
                const storageError =
                    err instanceof Error
                        ? err
                        : new Error("Failed to write Chrome storage");

                setError(storageError);
                throw storageError;
            }
        },
        [key, value]
    );

    const remove = useCallback(async () => {
        setError(null);

        try {
            await chrome.storage.local.remove(key);
            setValueState(defaultValue);
        } catch (err) {
            const storageError =
                err instanceof Error
                    ? err
                    : new Error("Failed to remove Chrome storage");

            setError(storageError);
            throw storageError;
        }
    }, [key, defaultValue]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    return {
        value,
        loading,
        error,
        setValue,
        remove,
        refresh,
    };
}