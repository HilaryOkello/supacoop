"use client";

import { useCallback, useEffect, useState } from "react";
import { getMemberShares } from "@/lib/contract";

interface BatchState {
  memberShare: bigint | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useBatch(
  coopId: number,
  batchId: number,
  memberAddress: string | null,
): BatchState {
  const [memberShare, setMemberShare] = useState<bigint | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!memberAddress) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    getMemberShares(coopId, batchId, memberAddress)
      .then((share) => {
        if (!cancelled) setMemberShare(share);
      })
      .catch((e: Error) => {
        if (!cancelled) {
          // BatchNotFinalized is expected — share not yet computed
          if (e.message.includes("BatchNotFinalized")) {
            setMemberShare(null);
          } else {
            setError(e.message);
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [coopId, batchId, memberAddress, tick]);

  return { memberShare, loading, error, refetch };
}
