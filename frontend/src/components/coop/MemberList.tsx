"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMembers } from "@/lib/contract";
import { truncateAddress } from "@/lib/freighter";
import { useWallet } from "@/components/wallet/WalletProvider";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

interface MemberListProps {
  coopId: number;
  adminAddress: string;
}

export function MemberList({ coopId, adminAddress }: MemberListProps) {
  const { address } = useWallet();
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
    <div className="divide-y divide-border border border-border rounded-sm">
      {members.map((addr) => {
        const isMe = addr === address;
        const isAdmin = addr === adminAddress;
        return (
          <div
            key={addr}
            className={`flex items-center justify-between px-4 py-3 ${isMe ? "bg-primary/5" : ""}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {isMe ? (
                <Link
                  href="/me"
                  className="font-mono text-sm text-primary hover:underline underline-offset-2"
                >
                  {truncateAddress(addr)}
                </Link>
              ) : (
                <span className="font-mono text-sm text-foreground">{truncateAddress(addr)}</span>
              )}
              {isMe && (
                <span className="label-caps text-[10px] text-primary/70">you</span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isAdmin && (
                <Badge className="label-caps bg-primary/10 text-primary border-primary/20 text-[10px]">
                  Admin
                </Badge>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
