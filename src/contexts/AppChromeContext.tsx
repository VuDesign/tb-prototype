import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type MainLayoutVariant = "default" | "canvas";

type AppChromeState = {
  title: string | null;
  subtitle: string | null;
  /** When set, replaces the default title + subtitle row (e.g. document breadcrumbs). */
  headerContent: ReactNode | null;
  headerEnd: ReactNode | null;
  mainVariant: MainLayoutVariant;
};

const defaultState: AppChromeState = {
  title: null,
  subtitle: null,
  headerContent: null,
  headerEnd: null,
  mainVariant: "default",
};

type AppChromeContextValue = AppChromeState & {
  setChrome: (patch: Partial<AppChromeState>) => void;
  resetChrome: () => void;
};

const AppChromeContext = createContext<AppChromeContextValue | null>(null);

export function AppChromeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppChromeState>(defaultState);

  const setChrome = useCallback((patch: Partial<AppChromeState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetChrome = useCallback(() => {
    setState(defaultState);
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      setChrome,
      resetChrome,
    }),
    [state, setChrome, resetChrome],
  );

  return <AppChromeContext.Provider value={value}>{children}</AppChromeContext.Provider>;
}

export function useAppChromeContext() {
  const ctx = useContext(AppChromeContext);
  if (!ctx) {
    throw new Error("useAppChromeContext must be used within AppChromeProvider");
  }
  return ctx;
}
