"use client";

import { useEffect, useState } from "react";
import { getMembers } from "@/lib/contract";
import { truncateAddress } from "@/lib/freighter";
import { Skeleton } from "@/components/ui/skeleton";

interface MemberListProps {
  coopId: number;
  adminAddress: string;
}

export function MemberList({ coopId, adminAddress }: MemberListProps) {
  const [members, setMembers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getMembers(coopId)
      .then((m) => { if (!cancelled) setMembers(m); })
      .catch(() => { if (!cancelled) setMembers([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [coopId]);

  if (loading) {
    return (
      <div className="space-y-2">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-8 bg-card" />)}
      </div>
    );
  }

  if (members.length === 0) {
    return <p className="text-sm text-muted-foreground">No members yet.</p>;
  }

  return (
    <div className="divide-y divide-border">
      {members.map((addr) => (
        <div key={addr} className="flex items-center justify-between py-2">
          <span className="font-mono text-sm text-foreground">
            {truncateAddress(addr)}
          </span>
          {addr === adminAddress && (
            <span className="label-caps text-primary">Admin</span>
          )}
        </div>
      ))}
    </div>
  );
}
