"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWallet } from "@/components/wallet/WalletProvider";
import {
  getCoopCount,
  getCoopStatus,
  getMembers,
  getPoolBalance,
  getBatches,
  getMemberShares,
  stroopsToUsdc,
} from "@/lib/contract";
import { truncateAddress } from "@/lib/freighter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import type { CoopWithId } from "@/lib/types";

interface CoopMembership extends CoopWithId {
  isAdmin: boolean;
  poolBalance: bigint;
  totalEarned: bigint;   // sum of USDC shares across finalized batches
  pendingBatches: number;
}

export default function MePage() {
  const { address, connected, connect } = useWallet();
  const [memberships, setMemberships] = useState<CoopMembership[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!address) return;
    let cancelled = false;
    setLoading(true);

    async function load() {
      const count = await getCoopCount();
      const results: CoopMembership[] = [];

      for (let i = 0; i < count; i++) {
        const [coop, members, balance, batches] = await Promise.all([
          getCoopStatus(i),
          getMembers(i),
          getPoolBalance(i),
          getBatches(i),
        ]);

        if (!members.map(String).includes(address!)) continue;

        const finalized = batches.filter((b) => b.finalized);
        let earned = 0n;
        for (const b of finalized) {
          try {
            const share = await getMemberShares(i, b.id, address!);
            earned += share;
          } catch {
            // member had no delivery in this batch
          }
        }

        results.push({
          ...coop,
          id: i,
          isAdmin: String(coop.admin) === address,
          poolBalance: balance,
          totalEarned: earned,
          pendingBatches: batches.filter((b) => !b.finalized).length,
        });
      }

      if (!cancelled) {
        setMemberships(results);
        setLoading(false);
      }
    }

    load().catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [address]);

  if (!connected) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-24 text-center">
        <p className="text-muted-foreground mb-6 text-sm">Connect your wallet to see your profile</p>
        <Button onClick={connect}>Connect Wallet</Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      {/* Header */}
      <div className="mb-8">
        <p className="label-caps text-muted-foreground mb-1">Profile</p>
        <h1
          className="text-6xl sm:text-8xl text-foreground leading-none break-all"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {truncateAddress(address!)}
        </h1>
        <p className="text-xs text-muted-foreground font-mono mt-2">{address}</p>
        <div className="h-px bg-primary mt-4" />
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-px bg-border mb-10">
        {[
          { label: "Coops", value: loading ? "…" : String(memberships.length) },
          { label: "Admin of", value: loading ? "…" : String(memberships.filter((m) => m.isAdmin).length) },
          {
            label: "Total Earned",
            value: loading ? "…" : `${stroopsToUsdc(memberships.reduce((s, m) => s + m.totalEarned, 0n))} USDC`,
          },
        ].map(({ label, value }) => (
          <div key={label} className="bg-card px-4 py-5">
            <p className="label-caps text-muted-foreground mb-1">{label}</p>
            <p className="text-foreground font-mono text-sm font-semibold">{value}</p>
          </div>
        ))}
      </div>

      {/* Coop list */}
      <div className="section-rule mb-6">
        <span className="label-caps">Your Cooperatives</span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 bg-card" />)}
        </div>
      ) : memberships.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground text-sm mb-6">
            You are not a member of any cooperative yet.
          </p>
          <Link href="/coop/new">
            <Button>Launch a Cooperative</Button>
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-border border border-border rounded-sm">
          {memberships.map((m) => (
            <Link key={m.id} href={`/coop/${m.id}?member=${address}`} className="block hover:bg-muted/30 transition-colors">
              <div className="flex items-center justify-between px-5 py-4 gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-foreground font-semibold">{m.name}</span>
                    {m.isAdmin && (
                      <Badge className="label-caps bg-primary/10 text-primary border-primary/20 text-[10px]">
                        Admin
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground font-mono">
                    <span>Earned: <span className="text-foreground">{stroopsToUsdc(m.totalEarned)} USDC</span></span>
                    <span>Pool: <span className="text-foreground">{stroopsToUsdc(m.poolBalance)} USDC</span></span>
                    {m.pendingBatches > 0 && (
                      <span className="text-primary">{m.pendingBatches} open batch{m.pendingBatches > 1 ? "es" : ""}</span>
                    )}
                  </div>
                </div>
                <span className="text-muted-foreground text-sm shrink-0">→</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
