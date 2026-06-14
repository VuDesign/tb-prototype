import { useEffect } from "react";
import type { ReactNode } from "react";

import { useAppChromeContext, type MainLayoutVariant } from "@/contexts/AppChromeContext";

type UseAppChromeOptions = {
  title?: string;
  subtitle?: string;
  headerContent?: ReactNode;
  headerEnd?: ReactNode;
  mainVariant?: MainLayoutVariant;
  /** When false, this hook does not update or reset chrome (e.g. child owns it). */
  enabled?: boolean;
};

export function useAppChrome({
  title,
  subtitle,
  headerContent,
  headerEnd,
  mainVariant = "default",
  enabled = true,
}: UseAppChromeOptions) {
  const { setChrome, resetChrome } = useAppChromeContext();

  useEffect(() => {
    if (!enabled) {
      resetChrome();
      return;
    }
    setChrome({
      title: title ?? null,
      subtitle: subtitle ?? null,
      headerContent: headerContent ?? null,
      headerEnd: headerEnd ?? null,
      mainVariant,
    });
  }, [enabled, title, subtitle, headerContent, headerEnd, mainVariant, setChrome, resetChrome]);

  useEffect(() => {
    return () => {
      resetChrome();
    };
  }, [resetChrome]);
}
