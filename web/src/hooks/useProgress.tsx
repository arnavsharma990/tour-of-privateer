import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { ProgressState } from "../content/types";

const STORAGE_KEY = "tour-of-privateer/progress/v1";

const EMPTY: ProgressState = { completed: [], checkpoints: {}, quizzes: {}, exercises: {}, notes: {} };

function isProgressState(value: unknown): value is ProgressState {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<ProgressState>;
  return (
    Array.isArray(candidate.completed) &&
    typeof candidate.checkpoints === "object" &&
    candidate.checkpoints !== null &&
    typeof candidate.quizzes === "object" &&
    candidate.quizzes !== null
  );
}

export function readProgress(raw: string | null): ProgressState {
  if (!raw) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isProgressState(parsed)) return EMPTY;
    return {
      ...EMPTY,
      ...parsed,
      exercises: parsed.exercises ?? {},
      notes: parsed.notes ?? {},
    };
  } catch {
    return EMPTY;
  }
}

interface ProgressContextValue {
  state: ProgressState;
  completedCount: number;
  isComplete: (stepId: string) => boolean;
  toggleComplete: (stepId: string) => void;
  markComplete: (stepId: string) => void;
  setCheckpoint: (stepId: string, index: number, checked: boolean) => void;
  isCheckpoint: (stepId: string, index: number) => boolean;
  setQuiz: (key: string, choice: number) => void;
  quizChoice: (key: string) => number | undefined;
  solveExercise: (key: string) => void;
  isExerciseSolved: (key: string) => boolean;
  note: (stepId: string) => string;
  setNote: (stepId: string, value: string) => void;
  reset: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(() => {
    if (typeof window === "undefined") return EMPTY;
    try {
      return readProgress(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return EMPTY;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Private mode or a full quota: progress simply does not persist.
    }
  }, [state]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setState(readProgress(event.newValue));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const markComplete = useCallback((stepId: string) => {
    setState((current) =>
      current.completed.includes(stepId)
        ? current
        : { ...current, completed: [...current.completed, stepId] },
    );
  }, []);

  const toggleComplete = useCallback((stepId: string) => {
    setState((current) => ({
      ...current,
      completed: current.completed.includes(stepId)
        ? current.completed.filter((id) => id !== stepId)
        : [...current.completed, stepId],
    }));
  }, []);

  const setCheckpoint = useCallback((stepId: string, index: number, checked: boolean) => {
    setState((current) => {
      const existing = current.checkpoints[stepId] ?? [];
      const next = [...existing];
      next[index] = checked;
      return { ...current, checkpoints: { ...current.checkpoints, [stepId]: next } };
    });
  }, []);

  const setQuiz = useCallback((key: string, choice: number) => {
    setState((current) => ({ ...current, quizzes: { ...current.quizzes, [key]: choice } }));
  }, []);

  const solveExercise = useCallback((key: string) => {
    setState((current) =>
      current.exercises[key] ? current : { ...current, exercises: { ...current.exercises, [key]: true } },
    );
  }, []);

  const setNote = useCallback((stepId: string, value: string) => {
    setState((current) => ({ ...current, notes: { ...current.notes, [stepId]: value } }));
  }, []);

  const reset = useCallback(() => setState(EMPTY), []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      state,
      completedCount: state.completed.length,
      isComplete: (stepId) => state.completed.includes(stepId),
      toggleComplete,
      markComplete,
      setCheckpoint,
      isCheckpoint: (stepId, index) => state.checkpoints[stepId]?.[index] ?? false,
      setQuiz,
      quizChoice: (key) => state.quizzes[key],
      solveExercise,
      isExerciseSolved: (key) => state.exercises[key] ?? false,
      note: (stepId) => state.notes[stepId] ?? "",
      setNote,
      reset,
    }),
    [state, markComplete, reset, setCheckpoint, setNote, setQuiz, solveExercise, toggleComplete],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const context = useContext(ProgressContext);
  if (!context) throw new Error("useProgress must be used inside <ProgressProvider>");
  return context;
}
