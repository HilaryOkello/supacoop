"use client";

import { use } from "react";
import Link from "next/link";
import { useCoop } from "@/hooks/useCoop";
import { JoinCoopButton } from "@/components/coop/JoinCoopButton";
import { MemberList } from "@/components/coop/MemberList";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { truncateAddress, truncateAddress as trunc } from "@/lib/freighter";
import { stroopsToUsdc } from "@/lib/contract";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CoopPage({ params }: PageProps) {
  const { id } = use(params);
  const coopId = parseInt(id, 10);
  const { coop, poolBalance, loading, error, refetch } = useCoop(coopId);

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
          {
            label: "Insurance",
            value: `${(coop.insurance_bps / 100).toFixed(1)}%`,
          },
          { label: "Pool Balance", value: `${stroopsToUsdc(poolBalance)} USDC` },
          { label: "Status", value: coop.active ? "Active" : "Inactive" },
        ].map(({ label, value }) => (
          <div key={label} className="bg-card px-4 py-5">
            <p className="label-caps text-muted-foreground mb-1">{label}</p>
            <p className="text-foreground font-mono text-sm font-semibold">
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-4 mb-10">
        <JoinCoopButton coopId={coopId} onJoined={refetch} />
        <Link href={`/coop/${coopId}/insurance`}>
          <Button variant="ghost" size="sm">Insurance Pool →</Button>
        </Link>
      </div>

      <Separator className="bg-border mb-8" />

      {/* Members */}
      <div className="mb-10">
        <div className="section-rule mb-6">
          <span className="label-caps">Members</span>
        </div>
        <MemberList coopId={coopId} adminAddress={coop.admin} />
      </div>

      <Separator className="bg-border mb-8" />

      {/* Batches placeholder — populated by issue #7 */}
      <div>
        <div className="section-rule mb-6">
          <span className="label-caps">Payout Batches</span>
        </div>
        <p className="text-sm text-muted-foreground">
          No batches yet. Buyers deposit USDC to create a batch.
        </p>
      </div>
    </div>
  );
}
