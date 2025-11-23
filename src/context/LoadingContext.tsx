"use client"

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import LoadingSpinner from "@/components/ui/loading-spinner";

type LoadingContextType = {
  isLoading: boolean;
  show: () => void;
  hide: () => void;
  wrap: <T>(work: () => Promise<T>) => Promise<T>;
  reset: () => void;
};

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const [count, setCount] = useState(0);

  const show = useCallback(() => {
    setCount((c) => {
      const next = c + 1;
      console.debug("LoadingProvider.show ->", next);
      return next;
    });
  }, []);

  const hide = useCallback(() => {
    setCount((c) => {
      const next = Math.max(0, c - 1);
      console.debug("LoadingProvider.hide ->", next);
      return next;
    });
  }, []);

  const wrap = useCallback(
    async <T,>(work: () => Promise<T>) => {
      show();
      try {
        return await work();
      } finally {
        hide();
      }
    },
    [show, hide],
  );

  const reset = useCallback(() => {
    console.warn("LoadingProvider.reset -> resetting count to 0");
    setCount(0);
  }, []);

  useEffect(() => {
    // Expose a dev helper to force-reset loading state from browser console
    try {
      if (typeof window !== "undefined") {
        (window as any).__loading_reset = reset;
      }
    } catch (e) {
      /* ignore */
    }
    return () => {
      try {
        if (typeof window !== "undefined") delete (window as any).__loading_reset;
      } catch (e) {
        /* ignore */
      }
    };
  }, [reset]);

  const value: LoadingContextType = {
    isLoading: count > 0,
    show,
    hide,
    wrap,
    reset,
  };

  return (
    <LoadingContext.Provider value={value}>
      {children}
      <LoadingSpinner visible={value.isLoading} />
    </LoadingContext.Provider>
  );
}

export function useLoading() {
  const ctx = useContext(LoadingContext);
  if (!ctx) throw new Error("useLoading must be used within LoadingProvider");
  return ctx;
}

export default LoadingContext;
