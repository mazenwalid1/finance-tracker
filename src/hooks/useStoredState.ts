import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { storage } from "../lib/storage";

type StorageState<T> = {
  value: T;
  error: string | null;
  canPersist: boolean;
  canReset: boolean;
};

function readStorage<T>(
  key: string,
  initial: T,
  isValid: (value: unknown) => value is T,
): StorageState<T> {
  try {
    const raw = storage.getItem(key);
    if (raw === null) {
      return { value: initial, error: null, canPersist: true, canReset: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isValid(parsed)) {
      return {
        value: initial,
        error:
          `Saved ${key} are unreadable. They have not been overwritten, and changes are not being saved.`,
        canPersist: false,
        canReset: true,
      };
    }

    return { value: parsed, error: null, canPersist: true, canReset: false };
  } catch {
    return {
      value: initial,
      error:
        `Saved ${key} could not be read. They have not been overwritten, and changes are not being saved.`,
      canPersist: false,
      canReset: true,
    };
  }
}

/** `key` also names the data in messages. `initial` and `isValid` must be stable references. */
export function useStoredState<T>(
  key: string,
  initial: T,
  isValid: (value: unknown) => value is T,
) {
  const [state, setState] = useState<StorageState<T>>(() =>
    readStorage(key, initial, isValid),
  );
  const stateRef = useRef(state);

  // Another tab saved: pick up its data instead of overwriting it later.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key && event.key !== null) return;
      const nextState = readStorage(key, initial, isValid);
      stateRef.current = nextState;
      setState(nextState);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, initial, isValid]);

  // Android saves in the background, so a failure is known later.
  const onSaveFailed = () => {
    const nextState = {
      ...stateRef.current,
      error: "Changes could not be saved to this device.",
      canReset: false,
    };
    stateRef.current = nextState;
    setState(nextState);
  };

  const setValue: Dispatch<SetStateAction<T>> = (nextValue) => {
    const current = stateRef.current;
    const value =
      typeof nextValue === "function"
        ? (nextValue as (previous: T) => T)(current.value)
        : nextValue;
    let nextState: StorageState<T> = {
      ...current,
      value,
    };

    if (current.canPersist) {
      try {
        void storage.setItem(key, JSON.stringify(value))?.catch(onSaveFailed);
        if (!current.canReset) nextState = { ...nextState, error: null };
      } catch {
        nextState = {
          ...nextState,
          error: "Changes could not be saved to this device.",
          canReset: false,
        };
      }
    }

    stateRef.current = nextState;
    setState(nextState);
  };

  const clearUnreadableStorage = () => {
    const current = stateRef.current;

    try {
      void storage.removeItem(key)?.catch(onSaveFailed);
      let nextState: StorageState<T> = {
        ...current,
        error: null,
        canPersist: true,
        canReset: false,
      };
      try {
        void storage
          .setItem(key, JSON.stringify(current.value))
          ?.catch(onSaveFailed);
      } catch {
        nextState = {
          ...nextState,
          error: `Current ${key} could not be saved to this device.`,
        };
      }
      stateRef.current = nextState;
      setState(nextState);
    } catch {
      const nextState = {
        ...current,
        error: `Unreadable saved ${key} could not be cleared.`,
      };
      stateRef.current = nextState;
      setState(nextState);
    }
  };

  return {
    value: state.value,
    setValue,
    storageError: state.error,
    canResetStorage: state.canReset,
    clearUnreadableStorage,
  };
}
