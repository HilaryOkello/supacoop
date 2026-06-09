"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useCoop } from "@/hooks/useCoop";
import { useInsurance } from "@/hooks/useInsurance";
import { useWallet } from "@/components/wallet/WalletProvider";
import { JoinCoopButton } from "@/components/coop/JoinCoopButton";
import { MemberList } from "@/components/coop/MemberList";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { truncateAddress } from "@/lib/freighter";
import { claim, getMembers, getMemberShares, stroopsToUsdc } from "@/lib/contract";
import { DepositPayoutDialog } from "@/components/coop/DepositPayoutDialog";
import { BatchAdminPanel } from "@/components/coop/BatchAdminPanel";
import type { BatchWithId } from "@/lib/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CoopPage({ params }: PageProps) {
  const { id } = use(params);
  const coopId = parseInt(id, 10);
  const { address } = useWallet();
  const { coop, poolBalance, loading, error, refetch } = useCoop(coopId);
  const { batches, claims, refetch: refetchBatches } = useInsurance(coopId);

  // My shares per finalized batch
  const [isMember, setIsMember] = useState(false);
  const [myShares, setMyShares] = useState<{ batch: BatchWithId; share: bigint }[]>([]);
  const [claimedIds, setClaimedIds] = useState<Set<number>>(new Set());
  const [claiming, setClaiming] = useState<number | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);

  const lsKey = address ? `sc-claimed-${address}-${coopId}` : null;

  useEffect(() => {
    if (!address || batches.length === 0) return;
    let cancelled = false;

    async function loadMyShares() {
      const members = await getMembers(coopId);
      if (!members.map(String).includes(address!)) return;
      if (!cancelled) setIsMember(true);

      // Load persisted claimed IDs
      let stored: Set<number> = new Set();
      try {
        const raw = lsKey ? localStorage.getItem(lsKey) : null;
        stored = new Set(raw ? JSON.parse(raw) : []);
      } catch { /* ignore */ }
      if (!cancelled) setClaimedIds(stored);

      const rows = await Promise.all(
        batches.filter((b) => b.finalized).map(async (b) => {
          try {
            const share = await getMemberShares(coopId, b.id, address!);
            return { batch: b, share };
          } catch {
            return { batch: b, share: 0n };
          }
        })
      );
      if (!cancelled) setMyShares(rows.filter((r) => r.share > 0n));
    }

    loadMyShares().catch(() => {});
    return () => { cancelled = true; };
  }, [address, coopId, batches]);

  function persistClaimed(batchId: number) {
    setClaimedIds((prev) => {
      const next = new Set(prev);
      next.add(batchId);
      if (lsKey) {
        try { localStorage.setItem(lsKey, JSON.stringify([...next])); } catch { /* ignore */ }
      }
      return next;
    });
  }

  async function handleClaim(batchId: number) {
    if (!address) return;
    setClaimError(null);
    setClaiming(batchId);
    try {
      await claim(address, coopId, batchId);
      persistClaimed(batchId);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Transaction failed.";
      if (msg === "Already claimed") {
        persistClaimed(batchId);
      } else {
        setClaimError(msg);
      }
    } finally {
      setClaiming(null);
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <Skeleton className="h-16 w-64 bg-card" />
        <Skeleton className="h-6 w-48 bg-card" />
        <Skeleton className="h-32 bg-card" />
      </div>
    );
  }

  if (error || !coop) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <Alert className="border-border bg-card">
          <AlertDescription className="label-caps text-muted-foreground">
            {error ?? "Coop not found."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      {/* Header */}
      <div className="mb-8">
        <p className="label-caps text-muted-foreground mb-1">Coop #{coopId}</p>
        <h1
          className="text-6xl sm:text-8xl text-foreground leading-none"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {coop.name}
        </h1>
        <div className="h-px bg-primary mt-4" />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-border mb-8">
        {[
          { label: "Admin", value: truncateAddress(coop.admin) },
          { label: "Insurance Rate", value: `${(coop.insurance_bps / 100).toFixed(1)}%` },
          { label: "Pool Balance", value: `${stroopsToUsdc(poolBalance)} USDC` },
          { label: "Batches", value: `${batches.length} (${batches.filter(b => b.finalized).length} finalized)` },
        ].map(({ label, value }) => (
          <div key={label} className="bg-card px-4 py-5">
            <p className="label-caps text-muted-foreground mb-1">{label}</p>
            <p className="text-foreground font-mono text-sm font-semibold">{value}</p>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-4 mb-10">
        <JoinCoopButton coopId={coopId} onJoined={refetch} isMember={isMember} />
        <Link href={`/coop/${coopId}/insurance`}>
          <Button variant="ghost" size="sm">Insurance Pool →</Button>
        </Link>
      </div>

      <Separator className="bg-border mb-8" />

      {/* Your Stats — only shown when connected wallet is a member */}
      {isMember && (
        <>
          <div className="mb-10">
            <div className="section-rule mb-4">
              <span className="label-caps">Your Stats</span>
              <span className="ml-3 label-caps text-[10px] text-primary/70">{truncateAddress(address!)}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-border mb-4">
              {[
                { label: "Role", value: address === coop.admin ? "Admin" : "Member" },
                { label: "Total Earned", value: `${stroopsToUsdc(myShares.reduce((s, r) => s + r.share, 0n))} USDC` },
                { label: "Batches", value: `${myShares.length} finalized` },
              ].map(({ label, value }) => (
                <div key={label} className="bg-card px-4 py-4">
                  <p className="label-caps text-muted-foreground mb-1">{label}</p>
                  <p className="text-foreground font-mono text-sm font-semibold">{value}</p>
                </div>
              ))}
            </div>
            {claimError && (
              <Alert className="border-destructive bg-card">
                <AlertDescription className="text-destructive text-sm">{claimError}</AlertDescription>
              </Alert>
            )}
            {myShares.length > 0 && (
              <div className="divide-y divide-border border border-border rounded-sm">
                {myShares.map(({ batch, share }) => {
                  const isClaimed = claimedIds.has(batch.id);
                  return (
                    <div key={batch.id} className="flex items-center justify-between px-4 py-3 gap-4">
                      <div>
                        <p className="label-caps text-muted-foreground mb-0.5">Batch #{batch.id}</p>
                        <p className="text-sm text-foreground font-mono">{stroopsToUsdc(share)} USDC</p>
                      </div>
                      {isClaimed ? (
                        <Badge className="label-caps bg-primary/10 text-primary border-primary/20 text-[10px] shrink-0">
                          Claimed
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handleClaim(batch.id)}
                          disabled={claiming === batch.id}
                        >
                          {claiming === batch.id ? "…" : "Claim"}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {myShares.length === 0 && (
              <p className="text-sm text-muted-foreground">No finalized batches with your deliveries yet.</p>
            )}
          </div>
          <Separator className="bg-border mb-8" />
        </>
      )}

      {/* Members */}
      <div className="mb-10">
        <div className="section-rule mb-6">
          <span className="label-caps">Members</span>
        </div>
        <MemberList coopId={coopId} adminAddress={coop.admin} />
      </div>

      <Separator className="bg-border mb-8" />

      {/* Payout Batches */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-6">
          <div className="section-rule flex-1">
            <span className="label-caps">Payout Batches</span>
          </div>
          <div className="ml-4">
            <DepositPayoutDialog coopId={coopId} onDeposited={refetchBatches} />
          </div>
        </div>
        {batches.length === 0 ? (
          <p className="text-sm text-muted-foreground">No batches yet. Deposit USDC to create one.</p>
        ) : (
          <div className="divide-y divide-border border border-border rounded-sm">
            {batches.map((b) => (
              <div key={b.id}>
                <div className="flex items-center justify-between px-4 py-3 gap-4">
                  <div className="min-w-0">
                    <p className="label-caps text-muted-foreground mb-0.5">Batch #{b.id}</p>
                    <p className="text-sm text-foreground font-mono">
                      {stroopsToUsdc(b.total_usdc)} USDC
                      {b.finalized && (
                        <span className="text-muted-foreground"> — {stroopsToUsdc(b.insurance_paid)} USDC to pool</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">Buyer: {truncateAddress(String(b.buyer))}</p>
                  </div>
                  <Badge variant={b.finalized ? "default" : "secondary"} className="shrink-0 label-caps">
                    {b.finalized ? "Finalized" : "Open"}
                  </Badge>
                </div>
                {!b.finalized && address === coop.admin && (
                  <BatchAdminPanel
                    coopId={coopId}
                    batch={b}
                    adminAddress={address}
                    onUpdated={refetchBatches}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Claims summary */}
      {claims.length > 0 && (
        <>
          <Separator className="bg-border mb-8" />
          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="section-rule flex-1">
                <span className="label-caps">Insurance Claims</span>
              </div>
              <Link href={`/coop/${coopId}/insurance`} className="ml-4 text-xs text-primary hover:underline label-caps">
                View all →
              </Link>
            </div>
            <div className="divide-y divide-border border border-border rounded-sm">
              {claims.slice(0, 3).map((c) => (
                <div key={c.id} className="flex items-center justify-between px-4 py-3 gap-4">
                  <div className="min-w-0">
                    <p className="label-caps text-muted-foreground mb-0.5">Claim #{c.id} · {stroopsToUsdc(c.amount)} USDC</p>
                    <p className="text-sm text-foreground truncate">{c.reason}</p>
                  </div>
                  <Badge className={`shrink-0 label-caps ${c.paid ? "bg-primary/10 text-primary border-primary/20" : ""}`} variant={c.paid ? "default" : "secondary"}>
                    {c.paid ? "Paid" : "Pending"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
