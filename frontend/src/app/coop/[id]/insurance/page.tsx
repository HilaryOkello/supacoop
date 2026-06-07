"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useWallet } from "@/components/wallet/WalletProvider";
import { useCoop } from "@/hooks/useCoop";
import { useInsurance } from "@/hooks/useInsurance";
import { fileClaim, approveClaim } from "@/lib/contract";
import { stroopsToUsdc, usdcToStroops } from "@/lib/contract";
import { truncateAddress } from "@/lib/freighter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function InsurancePage({ params }: PageProps) {
  const { id } = use(params);
  const coopId = parseInt(id, 10);

  const { address, connected, connect } = useWallet();
  const { coop, loading: coopLoading, error: coopError } = useCoop(coopId);
  const { poolBalance, loading: poolLoading, error: poolError, refetch } = useInsurance(coopId);

  // File claim form state
  const [claimAmount, setClaimAmount] = useState("");
  const [claimReason, setClaimReason] = useState("");
  const [filingClaim, setFilingClaim] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileSuccess, setFileSuccess] = useState<string | null>(null);

  // Approve claim form state
  const [claimId, setClaimId] = useState("");
  const [approvingClaim, setApprovingClaim] = useState(false);
  const [approveError, setApproveError] = useState<string | null>(null);
  const [approveSuccess, setApproveSuccess] = useState<string | null>(null);

  const isAdmin = address && coop && address === coop.admin;
  const loading = coopLoading || poolLoading;
  const error = coopError ?? poolError;

  // ── File claim ──────────────────────────────────────────────────────────────

  async function handleFileClaim(e: React.FormEvent) {
    e.preventDefault();
    if (!address) return;

    const amount = parseFloat(claimAmount);
    if (isNaN(amount) || amount <= 0) {
      return setFileError("Enter a valid claim amount.");
    }
    if (!claimReason.trim()) {
      return setFileError("Reason is required.");
    }
    const stroops = usdcToStroops(amount);
    if (stroops > poolBalance) {
      return setFileError(
        `Claim exceeds pool balance of ${stroopsToUsdc(poolBalance)} USDC.`
      );
    }

    setFileError(null);
    setFileSuccess(null);
    setFilingClaim(true);

    try {
      await fileClaim(address, coopId, stroops, claimReason.trim());
      setFileSuccess("Claim filed successfully. The admin will review it.");
      setClaimAmount("");
      setClaimReason("");
      refetch();
    } catch (e: unknown) {
      setFileError(e instanceof Error ? e.message : "Transaction failed.");
    } finally {
      setFilingClaim(false);
    }
  }

  // ── Approve claim ───────────────────────────────────────────────────────────

  async function handleApproveClaim(e: React.FormEvent) {
    e.preventDefault();
    if (!address) return;

    const id = parseInt(claimId, 10);
    if (isNaN(id) || id < 0) {
      return setApproveError("Enter a valid claim ID.");
    }

    setApproveError(null);
    setApproveSuccess(null);
    setApprovingClaim(true);

    try {
      await approveClaim(address, coopId, id);
      setApproveSuccess(`Claim #${id} approved. USDC sent to claimant.`);
      setClaimId("");
      refetch();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Transaction failed.";
      if (msg.includes("ClaimNotFound")) {
        setApproveError(`Claim #${id} not found.`);
      } else if (msg.includes("ClaimAlreadyPaid")) {
        setApproveError(`Claim #${id} has already been paid out.`);
      } else if (msg.includes("InsufficientPool")) {
        setApproveError("Pool balance is too low to cover this claim.");
      } else {
        setApproveError(msg);
      }
    } finally {
      setApprovingClaim(false);
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <Skeleton className="h-16 w-64 bg-card" />
        <Skeleton className="h-6 w-48 bg-card" />
        <Skeleton className="h-48 bg-card" />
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
      <div className="mb-2">
        <Link
          href={`/coop/${coopId}`}
          className="label-caps text-muted-foreground hover:text-primary transition-colors"
        >
          ← {coop.name}
        </Link>
      </div>
      <div className="mb-8">
        <p className="label-caps text-muted-foreground mb-1">
          Coop #{coopId} · Insurance
        </p>
        <h1
          className="text-6xl sm:text-8xl text-foreground leading-none"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Pool
        </h1>
        <div className="h-px bg-primary mt-4" />
      </div>

      {/* Pool stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-border mb-10">
        {[
          {
            label: "Pool Balance",
            value: `${stroopsToUsdc(poolBalance)} USDC`,
            highlight: true,
          },
          {
            label: "Insurance Rate",
            value: `${(coop.insurance_bps / 100).toFixed(1)}%`,
            highlight: false,
          },
          {
            label: "Admin",
            value: truncateAddress(coop.admin),
            highlight: false,
          },
        ].map(({ label, value, highlight }) => (
          <div key={label} className="bg-card px-4 py-5">
            <p className="label-caps text-muted-foreground mb-1">{label}</p>
            <p
              className={`font-mono text-sm font-semibold ${
                highlight ? "text-primary text-lg" : "text-foreground"
              }`}
            >
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* How it works */}
      <div className="bg-card border border-border rounded-sm px-6 py-5 mb-10">
        <p className="label-caps text-muted-foreground mb-3">How it works</p>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>
            <span className="text-foreground font-semibold">Auto-funded —</span>{" "}
            {(coop.insurance_bps / 100).toFixed(1)}% is skimmed from every payout
            batch into this pool.
          </li>
          <li>
            <span className="text-foreground font-semibold">File a claim —</span>{" "}
            Any coop member can file a claim with an amount and reason.
          </li>
          <li>
            <span className="text-foreground font-semibold">
              Admin approves —
            </span>{" "}
            The coop admin reviews and approves claims. USDC is sent immediately
            on approval.
          </li>
        </ul>
      </div>

      <Separator className="bg-border mb-10" />

      {/* File a claim */}
      <div className="mb-10">
        <div className="section-rule mb-6">
          <span className="label-caps">File a Claim</span>
        </div>

        {!connected ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-4 text-sm">
              Connect your wallet to file a claim
            </p>
            <Button onClick={connect} variant="outline">
              Connect Wallet
            </Button>
          </div>
        ) : (
          <form onSubmit={handleFileClaim} className="space-y-6 max-w-md">
            <div>
              <label className="label-caps block mb-2">
                Claim amount{" "}
                <span className="text-muted-foreground normal-case font-normal tracking-normal">
                  (USDC)
                </span>
              </label>
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={claimAmount}
                onChange={(e) => setClaimAmount(e.target.value)}
                placeholder={`Max ${stroopsToUsdc(poolBalance)}`}
                className="bg-card border-border text-foreground placeholder:text-muted-foreground focus:border-primary"
                disabled={filingClaim}
              />
            </div>

            <div>
              <label className="label-caps block mb-2">Reason</label>
              <Input
                value={claimReason}
                onChange={(e) => setClaimReason(e.target.value)}
                placeholder="e.g. Hailstorm destroyed crop"
                className="bg-card border-border text-foreground placeholder:text-muted-foreground focus:border-primary"
                disabled={filingClaim}
              />
            </div>

            {fileError && (
              <Alert className="border-destructive bg-card">
                <AlertDescription className="text-destructive text-sm">
                  {fileError}
                </AlertDescription>
              </Alert>
            )}

            {fileSuccess && (
              <Alert className="border-primary bg-card">
                <AlertDescription className="text-primary text-sm">
                  {fileSuccess}
                </AlertDescription>
              </Alert>
            )}

            <Button type="submit" disabled={filingClaim}>
              {filingClaim ? "Waiting for Freighter…" : "File Claim"}
            </Button>
          </form>
        )}
      </div>

      <Separator className="bg-border mb-10" />

      {/* Approve claim — admin only */}
      <div className="mb-10">
        <div className="section-rule mb-2">
          <span className="label-caps">Approve a Claim</span>
          <Badge
            variant="secondary"
            className="ml-3 label-caps text-muted-foreground"
          >
            Admin only
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground mb-6">
          Enter the claim ID returned when the member filed their claim.
        </p>

        {!connected ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-4 text-sm">
              Connect your wallet to approve claims
            </p>
            <Button onClick={connect} variant="outline">
              Connect Wallet
            </Button>
          </div>
        ) : !isAdmin ? (
          <Alert className="border-border bg-card max-w-md">
            <AlertDescription className="label-caps text-muted-foreground">
              Only {truncateAddress(coop.admin)} can approve claims for this
              coop.
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handleApproveClaim} className="space-y-6 max-w-md">
            <div>
              <label className="label-caps block mb-2">Claim ID</label>
              <Input
                type="number"
                min="0"
                step="1"
                value={claimId}
                onChange={(e) => setClaimId(e.target.value)}
                placeholder="e.g. 0"
                className="bg-card border-border text-foreground placeholder:text-muted-foreground focus:border-primary w-32"
                disabled={approvingClaim}
              />
            </div>

            {approveError && (
              <Alert className="border-destructive bg-card">
                <AlertDescription className="text-destructive text-sm">
                  {approveError}
                </AlertDescription>
              </Alert>
            )}

            {approveSuccess && (
              <Alert className="border-primary bg-card">
                <AlertDescription className="text-primary text-sm">
                  {approveSuccess}
                </AlertDescription>
              </Alert>
            )}

            <Button type="submit" disabled={approvingClaim}>
              {approvingClaim ? "Waiting for Freighter…" : "Approve & Pay Out"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}