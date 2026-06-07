"use client";

import { useCallback, useEffect, useState } from "react";
import { getPoolBalance } from "@/lib/contract";

interface InsuranceState {
  poolBalance: bigint;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useInsurance(coopId: number): InsuranceState {
  const [poolBalance, setPoolBalance] = useState<bigint>(0n);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getPoolBalance(coopId)
      .then((balance) => {
        if (!cancelled) setPoolBalance(balance);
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

  return { poolBalance, loading, error, refetch };
}