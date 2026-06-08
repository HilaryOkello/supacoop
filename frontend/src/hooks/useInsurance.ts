"use client";

import { useCallback, useEffect, useState } from "react";
import { getPoolBalance, getClaims, getBatches } from "@/lib/contract";
import type { BatchWithId, ClaimWithId } from "@/lib/types";

interface InsuranceState {
  poolBalance: bigint;
  claims: ClaimWithId[];
  batches: BatchWithId[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useInsurance(coopId: number): InsuranceState {
  const [poolBalance, setPoolBalance] = useState<bigint>(0n);
  const [claims, setClaims] = useState<ClaimWithId[]>([]);
  const [batches, setBatches] = useState<BatchWithId[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([getPoolBalance(coopId), getClaims(coopId), getBatches(coopId)])
      .then(([balance, claimList, batchList]) => {
        if (!cancelled) {
          setPoolBalance(balance);
          setClaims(claimList);
          setBatches(batchList);
        }
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [coopId, tick]);

  return { poolBalance, claims, batches, loading, error, refetch };
}
