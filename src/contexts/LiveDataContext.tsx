import { createContext, useContext, ReactNode } from "react";
import { useDashboardMetrics } from "../services/useSensors";
import type { DashboardMetrics } from "../services/api";

interface LiveDataContextValue {
  metrics: DashboardMetrics | null;
  loading: boolean;
  error: string | null;
}

const LiveDataContext = createContext<LiveDataContextValue>({
  metrics: null,
  loading: true,
  error: null,
});

export function LiveDataProvider({ children }: { children: ReactNode }) {
  const { data: metrics, loading, error } = useDashboardMetrics();
  return (
    <LiveDataContext.Provider value={{ metrics, loading, error }}>
      {children}
    </LiveDataContext.Provider>
  );
}

export function useLiveData() {
  return useContext(LiveDataContext);
}
