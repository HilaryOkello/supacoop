"use client";

import { useCallback, useEffect, useState } from "react";
import { getCoopStatus, getPoolBalance } from "@/lib/contract";
import type { CoopData } from "@/lib/types";

interface CoopState {
  coop: CoopData | null;
  poolBalance: bigint;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useCoop(coopId: number): CoopState {
  const [coop, setCoop] = useState<CoopData | null>(null);
  const [poolBalance, setPoolBalance] = useState<bigint>(0n);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([getCoopStatus(coopId), getPoolBalance(coopId)])
      .then(([coopData, balance]) => {
        if (!cancelled) {
          setCoop(coopData);
          setPoolBalance(balance);
        }
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [coopId, tick]);

  return { coop, poolBalance, loading, error, refetch };
}
