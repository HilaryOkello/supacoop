"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getCoopCount, getCoopStatus, getMembers, getPoolBalance, stroopsToUsdc } from "@/lib/contract";
import { truncateAddress } from "@/lib/freighter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import type { CoopWithId } from "@/lib/types";

interface CoopRow extends CoopWithId {
  memberCount: number;
  poolBalance: bigint;
}

export default function CoopsPage() {
  const [coops, setCoops] = useState<CoopRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    async function load() {
      const count = await getCoopCount();
      const rows: CoopRow[] = [];
      for (let i = 0; i < count; i++) {
        const [coop, members, balance] = await Promise.all([
          getCoopStatus(i),
          getMembers(i),
          getPoolBalance(i),
        ]);
        rows.push({ ...coop, id: i, memberCount: members.length, poolBalance: balance });
      }
      if (!cancelled) { setCoops(rows); setLoading(false); }
    }

    load().catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const filtered = coops.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.admin.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      {/* Header */}
      <div className="mb-8">
        <p className="label-caps text-muted-foreground mb-1">On-chain</p>
        <h1
          className="text-6xl sm:text-8xl text-foreground leading-none"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Cooperatives
        </h1>
        <div className="h-px bg-primary mt-4" />
      </div>

      {/* Stats + actions row */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <div className="flex gap-6 text-sm text-muted-foreground">
          <span>
            <span className="text-foreground font-semibold font-mono">{loading ? "—" : coops.length}</span>{" "}
            cooperative{coops.length !== 1 ? "s" : ""}
          </span>
          <span>
            <span className="text-foreground font-semibold font-mono">
              {loading ? "—" : coops.reduce((s, c) => s + c.memberCount, 0)}
            </span>{" "}
            members
          </span>
        </div>
        <Link href="/coop/new">
          <Button size="sm">+ New Coop</Button>
        </Link>
      </div>

      {/* Search */}
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name or admin address…"
        className="bg-card border-border text-foreground placeholder:text-muted-foreground mb-6"
      />

      {/* List */}
      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 bg-card" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-muted-foreground text-sm mb-6">
            {search ? "No coops match your search." : "No cooperatives yet."}
          </p>
          {!search && (
            <Link href="/coop/new">
              <Button>Launch the first cooperative</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="divide-y divide-border border border-border rounded-sm">
          {filtered.map((c) => (
            <Link key={c.id} href={`/coop/${c.id}`} className="block hover:bg-muted/30 transition-colors">
              <div className="flex items-center justify-between px-5 py-4 gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <span
                      className="text-foreground text-lg leading-tight"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {c.name}
                    </span>
                    <Badge
                      variant={c.active ? "default" : "secondary"}
                      className={`label-caps text-[10px] shrink-0 ${c.active ? "bg-primary/10 text-primary border-primary/20" : ""}`}
                    >
                      {c.active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground font-mono">
                    <span>Admin: <span className="text-foreground">{truncateAddress(c.admin)}</span></span>
                    <span>Members: <span className="text-foreground">{c.memberCount}</span></span>
                    <span>Insurance pool: <span className="text-foreground">{stroopsToUsdc(c.poolBalance)} USDC</span></span>
                    <span>Rate: <span className="text-primary font-semibold">{(c.insurance_bps / 100).toFixed(1)}%</span></span>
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
