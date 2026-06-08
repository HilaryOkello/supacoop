"use client";

import { useState, useEffect } from "react";
import { useWallet } from "@/components/wallet/WalletProvider";
import {
  createCoop,
  joinCoop,
  depositPayout,
  registerDelivery,
  finalizeBatch,
  claim,
  fileClaim,
  approveClaim,
  getClaims,
  usdcToStroops,
  stroopsToUsdc,
} from "@/lib/contract";
import type { ClaimWithId } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

// Types

type StepStatus = "idle" | "pending" | "success" | "error";

interface StepState {
  status: StepStatus;
  result: string | null;
  error: string | null;
}

function defaultStep(): StepState {
  return { status: "idle", result: null, error: null };
}

// Step UI helpers

function StepBadge({ status }: { status: StepStatus }) {
  if (status === "pending")
    return (
      <Badge className="bg-muted text-muted-foreground animate-pulse">
        Pending…
      </Badge>
    );
  if (status === "success")
    return <Badge className="bg-primary/10 text-primary border-primary/20">Done</Badge>;
  if (status === "error")
    return <Badge className="bg-destructive/10 text-destructive border-destructive/20">Error</Badge>;
  return <Badge variant="secondary">Waiting</Badge>;
}

interface StepCardProps {
  index: number;
  title: string;
  description: string;
  actor: string;
  walletHint?: string;
  state: StepState;
  children: React.ReactNode;
  disabled?: boolean;
  onRetry?: () => void;
}

function StepCard({
  index,
  title,
  description,
  actor,
  walletHint,
  state,
  children,
  disabled,
  onRetry,
}: StepCardProps) {
  const canRetry = onRetry && (state.status === "success" || state.status === "error");
  return (
    <div
      className={`bg-card border rounded-sm transition-colors ${
        disabled
          ? "border-border opacity-40 pointer-events-none"
          : state.status === "success"
          ? "border-primary/40"
          : "border-border"
      }`}
    >
      <div className="flex items-start justify-between px-6 py-4 border-b border-border">
        <div className="flex items-center gap-4">
          <span
            className="text-4xl text-muted-foreground/30 font-mono leading-none"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {String(index).padStart(2, "0")}
          </span>
          <div>
            <h3 className="text-foreground font-semibold">{title}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
            {walletHint && state.status === "idle" && (
              <p className="text-xs text-primary/70 mt-1">⚡ Freighter: {walletHint}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="label-caps text-muted-foreground">{actor}</span>
          <StepBadge status={state.status} />
          {canRetry && (
            <button
              onClick={onRetry}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
            >
              retry
            </button>
          )}
        </div>
      </div>

      <div className="px-6 py-5 space-y-4">
        {children}

        {state.result && (
          <Alert className="border-primary bg-card">
            <AlertDescription className="text-primary text-xs font-mono break-all">
              {state.result}
            </AlertDescription>
          </Alert>
        )}

        {state.error && (
          <Alert className="border-destructive bg-card">
            <AlertDescription className="text-destructive text-xs">
              {state.error}
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}

// Page

export default function DemoPage() {
  const { address, connected, connect } = useWallet();

  // Shared state passed between steps
  const [coopId, setCoopId] = useState<number | null>(null);
  const [batchId, setBatchId] = useState<number | null>(null);
  const [claimId, setClaimId] = useState<number | null>(null);

  // Per-step form inputs
  const [coopName, setCoopName] = useState("Maize Farmers Co-op");
  const [insurancePct, setInsurancePct] = useState("5");
  const [farmer1Address, setFarmer1Address] = useState("");
  const [farmer2Address, setFarmer2Address] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");
  const [depositAmount, setDepositAmount] = useState("100");
  const [farmer1Qty, setFarmer1Qty] = useState("600");
  const [farmer2Qty, setFarmer2Qty] = useState("400");
  const [claimAmount, setClaimAmount] = useState("30");
  const [claimReason, setClaimReason] = useState("Hailstorm destroyed crop");
  const [claims, setClaims] = useState<ClaimWithId[]>([]);

  // Per-step result state
  const [s1, setS1] = useState(defaultStep()); // create_coop
  const [s2, setS2] = useState(defaultStep()); // join farmer1
  const [s3, setS3] = useState(defaultStep()); // join farmer2
  const [s4, setS4] = useState(defaultStep()); // deposit_payout
  const [s5, setS5] = useState(defaultStep()); // register_delivery farmer1
  const [s6, setS6] = useState(defaultStep()); // register_delivery farmer2
  const [s7, setS7] = useState(defaultStep()); // finalize_batch
  const [s8, setS8] = useState(defaultStep()); // claim farmer1
  const [s9, setS9] = useState(defaultStep()); // claim farmer2
  const [s10, setS10] = useState(defaultStep()); // file_claim
  const [s11, setS11] = useState(defaultStep()); // approve_claim

  const step10Done = s10.status === "success" && claimId !== null;

  useEffect(() => {
    if (step10Done && coopId !== null) {
      getClaims(coopId).then(setClaims).catch(() => {});
    }
  }, [step10Done, coopId]);

  function resetDemo() {
    setCoopId(null); setBatchId(null); setClaimId(null);
    setS1(defaultStep()); setS2(defaultStep()); setS3(defaultStep());
    setS4(defaultStep()); setS5(defaultStep()); setS6(defaultStep());
    setS7(defaultStep()); setS8(defaultStep()); setS9(defaultStep());
    setS10(defaultStep()); setS11(defaultStep());
  }

  // Retry a step — clears it and all downstream steps that depend on its output.
  function retryFrom(step: number) {
    if (step <= 1) { setCoopId(null); setS1(defaultStep()); }
    if (step <= 2) setS2(defaultStep());
    if (step <= 3) setS3(defaultStep());
    if (step <= 4) { setBatchId(null); setS4(defaultStep()); }
    if (step <= 5) setS5(defaultStep());
    if (step <= 6) setS6(defaultStep());
    if (step <= 7) setS7(defaultStep());
    if (step <= 8) setS8(defaultStep());
    if (step <= 9) setS9(defaultStep());
    if (step <= 10) { setClaimId(null); setS10(defaultStep()); }
    if (step <= 11) setS11(defaultStep());
  }

  // Step handlers

  async function run(
    setter: (s: StepState) => void,
    fn: () => Promise<string | number>,
    onSuccess?: (result: string | number) => void,
  ) {
    setter({ status: "pending", result: null, error: null });
    try {
      const result = await fn();
      setter({
        status: "success",
        result: typeof result === "number" ? `ID: ${result}` : `TX: ${result}`,
        error: null,
      });
      onSuccess?.(result);
    } catch (e: unknown) {
      setter({
        status: "error",
        result: null,
        error: e instanceof Error ? e.message : "Transaction failed.",
      });
    }
  }

  async function handleCreateCoop() {
    if (!address) return;
    await run(
      setS1,
      () => createCoop(address, coopName.trim(), Math.round(parseFloat(insurancePct) * 100)),
      (result) => setCoopId(result as number),
    );
  }

  async function handleJoinFarmer1() {
    if (!address || coopId === null) return;
    await run(setS2, () => joinCoop(farmer1Address || address, coopId));
  }

  async function handleJoinFarmer2() {
    if (!address || coopId === null) return;
    await run(setS3, () => joinCoop(farmer2Address || address, coopId));
  }

  async function handleDeposit() {
    if (!address || coopId === null) return;
    const buyer = buyerAddress || address;
    await run(
      setS4,
      () => depositPayout(buyer, coopId, usdcToStroops(parseFloat(depositAmount))),
      (result) => setBatchId(result as number),
    );
  }

  async function handleRegisterFarmer1() {
    if (!address || coopId === null || batchId === null) return;
    await run(setS5, () =>
      registerDelivery(address, coopId, batchId, farmer1Address || address, BigInt(farmer1Qty))
    );
  }

  async function handleRegisterFarmer2() {
    if (!address || coopId === null || batchId === null) return;
    await run(setS6, () =>
      registerDelivery(address, coopId, batchId, farmer2Address || address, BigInt(farmer2Qty))
    );
  }

  async function handleFinalize() {
    if (!address || coopId === null || batchId === null) return;
    await run(setS7, () => finalizeBatch(address, coopId, batchId));
  }

  async function handleClaimFarmer1() {
    if (!address || coopId === null || batchId === null) return;
    await run(setS8, () => claim(farmer1Address || address, coopId, batchId));
  }

  async function handleClaimFarmer2() {
    if (!address || coopId === null || batchId === null) return;
    await run(setS9, () => claim(farmer2Address || address, coopId, batchId));
  }

  async function handleFileClaim() {
    if (!address || coopId === null) return;
    await run(
      setS10,
      () => fileClaim(
        farmer1Address || address,
        coopId,
        usdcToStroops(parseFloat(claimAmount)),
        claimReason.trim(),
      ),
      (result) => setClaimId(result as number),
    );
  }

  async function handleApproveClaim(id: number) {
    if (!address || coopId === null) return;
    await run(setS11, () => approveClaim(address, coopId, id));
  }

  // Render

  if (!connected) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 text-center">
        <p
          className="text-6xl sm:text-8xl text-foreground leading-none mb-6"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Full Flow
        </p>
        <p className="text-muted-foreground mb-8 max-w-md mx-auto">
          Connect your Freighter wallet to walk through the complete CoopChain
          flow, from launching a cooperative to paying out an insurance claim.
        </p>
        <Button onClick={connect} size="lg">
          Connect Wallet
        </Button>
      </div>
    );
  }

  const step1Done = s1.status === "success" && coopId !== null;
  const step3Done = s2.status === "success" && s3.status === "success";
  const step4Done = s4.status === "success" && batchId !== null;
  const step6Done = s5.status === "success" && s6.status === "success";
  const step7Done = s7.status === "success";
  const step9Done = s8.status === "success" && s9.status === "success";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      {/* Header */}
      <div className="mb-10">
        <p className="label-caps text-muted-foreground mb-1">CoopChain</p>
        <h1
          className="text-6xl sm:text-8xl text-foreground leading-none"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Full Flow
        </h1>
        <div className="h-px bg-primary mt-4 mb-3" />
        <div className="flex items-center justify-between gap-4">
          <p className="text-muted-foreground text-sm max-w-xl">
            Walk through the complete lifecycle of a farmer cooperative — from
            creation to insurance payout — all settling on Stellar testnet.
          </p>
          <Button variant="outline" size="sm" onClick={resetDemo}>
            Reset
          </Button>
        </div>
      </div>

      {/* Sticky ID bar */}
      {(coopId !== null || batchId !== null || claimId !== null) && (
        <div className="sticky top-16 z-10 bg-background/90 backdrop-blur border border-border rounded-sm px-4 py-2 mb-4 flex flex-wrap gap-4 text-xs font-mono">
          {coopId !== null && (
            <span className="text-muted-foreground">Coop <span className="text-primary font-semibold">{coopId}</span></span>
          )}
          {batchId !== null && (
            <span className="text-muted-foreground">Batch <span className="text-primary font-semibold">{batchId}</span></span>
          )}
          {claimId !== null && (
            <span className="text-muted-foreground">Claim <span className="text-primary font-semibold">{claimId}</span></span>
          )}
        </div>
      )}

      <div className="space-y-4">

        {/* Step 1 — Create coop */}
        <StepCard
          index={1}
          title="Create Cooperative"
          description="Launch a new coop on-chain. Your wallet becomes the admin."
          actor="Admin"
          walletHint="use admin wallet"
          state={s1}
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label-caps block mb-1.5">Coop name</label>
              <Input
                value={coopName}
                onChange={(e) => setCoopName(e.target.value)}
                className="bg-background border-border text-foreground"
                disabled={s1.status === "pending" || step1Done}
              />
            </div>
            <div>
              <label className="label-caps block mb-1.5">Insurance %</label>
              <Input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={insurancePct}
                onChange={(e) => setInsurancePct(e.target.value)}
                className="bg-background border-border text-foreground"
                disabled={s1.status === "pending" || step1Done}
              />
            </div>
          </div>
          <Button
            onClick={handleCreateCoop}
            disabled={s1.status === "pending" || step1Done}
          >
            {s1.status === "pending" ? "Waiting for Freighter…" : "Create Coop"}
          </Button>
          {step1Done && (
            <p className="text-xs text-muted-foreground">
              Coop ID: <span className="text-primary font-mono">{coopId}</span>
            </p>
          )}
        </StepCard>

        {/* Step 2 — Join farmer 1 */}
        <StepCard
          index={2}
          title="Farmer 1 Joins"
          description="First farmer joins the cooperative."
          actor="Farmer 1"
          walletHint="switch to Farmer 1 wallet"
          state={s2}
          disabled={!step1Done}
        >
          <div>
            <label className="label-caps block mb-1.5">
              Farmer 1 address{" "}
              <span className="text-muted-foreground normal-case font-normal tracking-normal">
                — must be different from your wallet (creator is already a member)
              </span>
            </label>
            <Input
              value={farmer1Address}
              onChange={(e) => setFarmer1Address(e.target.value)}
              placeholder="Enter a different Stellar address"
              className="bg-background border-border text-foreground placeholder:text-muted-foreground/50"
              disabled={s2.status === "pending" || s2.status === "success"}
            />
          </div>
          <Button
            onClick={handleJoinFarmer1}
            disabled={s2.status === "pending" || s2.status === "success"}
          >
            {s2.status === "pending" ? "Waiting for Freighter…" : "Join as Farmer 1"}
          </Button>
        </StepCard>

        {/* Step 3 — Join farmer 2 */}
        <StepCard
          index={3}
          title="Farmer 2 Joins"
          description="Second farmer joins the cooperative."
          actor="Farmer 2"
          walletHint="switch to Farmer 2 wallet"
          state={s3}
          disabled={!step1Done}
        >
          <div>
            <label className="label-caps block mb-1.5">
              Farmer 2 address{" "}
              <span className="text-muted-foreground normal-case font-normal tracking-normal">
                — must be different from your wallet and Farmer 1
              </span>
            </label>
            <Input
              value={farmer2Address}
              onChange={(e) => setFarmer2Address(e.target.value)}
              placeholder="Enter a different Stellar address"
              className="bg-background border-border text-foreground placeholder:text-muted-foreground/50"
              disabled={s3.status === "pending" || s3.status === "success"}
            />
          </div>
          <Button
            onClick={handleJoinFarmer2}
            disabled={s3.status === "pending" || s3.status === "success"}
          >
            {s3.status === "pending" ? "Waiting for Freighter…" : "Join as Farmer 2"}
          </Button>
        </StepCard>

        <Separator className="bg-border" />

        {/* Step 4 — Deposit payout */}
        <StepCard
          index={4}
          title="Buyer Deposits Payout"
          description="Buyer funds a batch. USDC is held in the contract until farmers claim."
          actor="Buyer"
          walletHint="switch to buyer wallet"
          state={s4}
          disabled={!step3Done}
        >
          <div>
            <label className="label-caps block mb-1.5">
              Buyer address{" "}
              <span className="text-muted-foreground normal-case font-normal tracking-normal">
                — leave blank to use your wallet
              </span>
            </label>
            <Input
              value={buyerAddress}
              onChange={(e) => setBuyerAddress(e.target.value)}
              placeholder="Enter buyer Stellar address"
              className="bg-background border-border text-foreground placeholder:text-muted-foreground/50"
              disabled={s4.status === "pending" || step4Done}
            />
          </div>
          <div>
            <label className="label-caps block mb-1.5">Amount (USDC)</label>
            <Input
              type="number"
              min="1"
              step="1"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              className="bg-background border-border text-foreground w-40"
              disabled={s4.status === "pending" || step4Done}
            />
          </div>
          <Button
            onClick={handleDeposit}
            disabled={s4.status === "pending" || step4Done}
          >
            {s4.status === "pending" ? "Waiting for Freighter…" : "Deposit"}
          </Button>
          {step4Done && (
            <p className="text-xs text-muted-foreground">
              Batch ID: <span className="text-primary font-mono">{batchId}</span>
            </p>
          )}
        </StepCard>

        {/* Step 5 — Register farmer 1 */}
        <StepCard
          index={5}
          title="Register Farmer 1 Delivery"
          description="Admin records how much Farmer 1 delivered."
          actor="Admin"
          walletHint="switch back to admin wallet"
          state={s5}
          disabled={!step4Done}
        >
          <div>
            <label className="label-caps block mb-1.5">Quantity (units)</label>
            <Input
              type="number"
              min="1"
              value={farmer1Qty}
              onChange={(e) => setFarmer1Qty(e.target.value)}
              className="bg-background border-border text-foreground w-40"
              disabled={s5.status === "pending" || s5.status === "success"}
            />
          </div>
          <Button
            onClick={handleRegisterFarmer1}
            disabled={s5.status === "pending" || s5.status === "success"}
          >
            {s5.status === "pending" ? "Waiting for Freighter…" : "Register Delivery"}
          </Button>
        </StepCard>

        {/* Step 6 — Register farmer 2 */}
        <StepCard
          index={6}
          title="Register Farmer 2 Delivery"
          description="Admin records how much Farmer 2 delivered."
          actor="Admin"
          walletHint="use admin wallet"
          state={s6}
          disabled={!step4Done}
        >
          <div>
            <label className="label-caps block mb-1.5">Quantity (units)</label>
            <Input
              type="number"
              min="1"
              value={farmer2Qty}
              onChange={(e) => setFarmer2Qty(e.target.value)}
              className="bg-background border-border text-foreground w-40"
              disabled={s6.status === "pending" || s6.status === "success"}
            />
          </div>
          <Button
            onClick={handleRegisterFarmer2}
            disabled={s6.status === "pending" || s6.status === "success"}
          >
            {s6.status === "pending" ? "Waiting for Freighter…" : "Register Delivery"}
          </Button>
        </StepCard>

        {/* Step 7 — Finalize batch */}
        <StepCard
          index={7}
          title="Finalize Batch"
          description={`Locks each farmer's share. ${insurancePct}% is skimmed to the insurance pool.`}
          actor="Admin"
          walletHint="use admin wallet"
          state={s7}
          disabled={!step6Done}
        >
          {step6Done && batchId !== null && (
            <p className="text-xs text-muted-foreground">
              Distributable after {insurancePct}% insurance skim:{" "}
              <span className="text-foreground font-mono">
                {stroopsToUsdc(
                  usdcToStroops(parseFloat(depositAmount)) -
                    (usdcToStroops(parseFloat(depositAmount)) *
                      BigInt(Math.round(parseFloat(insurancePct) * 100))) /
                      10_000n
                )}{" "}
                USDC
              </span>
            </p>
          )}
          <Button
            onClick={handleFinalize}
            disabled={s7.status === "pending" || step7Done}
          >
            {s7.status === "pending" ? "Waiting for Freighter…" : "Finalize Batch"}
          </Button>
        </StepCard>

        <Separator className="bg-border" />

        {/* Step 8 — Farmer 1 claims */}
        <StepCard
          index={8}
          title="Farmer 1 Claims Payout"
          description="Farmer 1 pulls their USDC share directly to their wallet."
          actor="Farmer 1"
          state={s8}
          disabled={!step7Done}
        >
          <Button
            onClick={handleClaimFarmer1}
            disabled={s8.status === "pending" || s8.status === "success"}
          >
            {s8.status === "pending" ? "Waiting for Freighter…" : "Claim Payout"}
          </Button>
        </StepCard>

        {/* Step 9 — Farmer 2 claims */}
        <StepCard
          index={9}
          title="Farmer 2 Claims Payout"
          description="Farmer 2 pulls their USDC share directly to their wallet."
          actor="Farmer 2"
          state={s9}
          disabled={!step7Done}
        >
          <Button
            onClick={handleClaimFarmer2}
            disabled={s9.status === "pending" || s9.status === "success"}
          >
            {s9.status === "pending" ? "Waiting for Freighter…" : "Claim Payout"}
          </Button>
        </StepCard>

        <Separator className="bg-border" />

        {/* Step 10 — File insurance claim */}
        <StepCard
          index={10}
          title="File Insurance Claim"
          description="Farmer 1 reports a crop loss and requests payout from the pool."
          actor="Farmer 1"
          state={s10}
          disabled={!step9Done}
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label-caps block mb-1.5">Amount (USDC)</label>
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={claimAmount}
                onChange={(e) => setClaimAmount(e.target.value)}
                className="bg-background border-border text-foreground"
                disabled={s10.status === "pending" || step10Done}
              />
            </div>
            <div>
              <label className="label-caps block mb-1.5">Reason</label>
              <Input
                value={claimReason}
                onChange={(e) => setClaimReason(e.target.value)}
                className="bg-background border-border text-foreground"
                disabled={s10.status === "pending" || step10Done}
              />
            </div>
          </div>
          <Button
            onClick={handleFileClaim}
            disabled={s10.status === "pending" || step10Done}
          >
            {s10.status === "pending" ? "Waiting for Freighter…" : "File Claim"}
          </Button>
          {step10Done && (
            <p className="text-xs text-muted-foreground">
              Claim ID:{" "}
              <span className="text-primary font-mono">{claimId}</span>
            </p>
          )}
        </StepCard>

        {/* Step 11 — Approve claim */}
        <StepCard
          index={11}
          title="Admin Approves Claim"
          description="Admin reviews filed claims and approves. USDC transfers from the pool immediately."
          actor="Admin"
          state={s11}
          disabled={!step10Done}
          onRetry={() => retryFrom(11)}
        >
          {claims.length === 0 ? (
            <p className="text-xs text-muted-foreground">No claims found.</p>
          ) : (
            <div className="space-y-2">
              {claims.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-4 border border-border rounded-sm px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs label-caps text-muted-foreground mb-0.5">
                      Claim #{c.id} · {stroopsToUsdc(c.amount)} USDC
                    </p>
                    <p className="text-sm text-foreground truncate">{c.reason}</p>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5 truncate">
                      {String(c.member).slice(0, 8)}…
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {c.paid ? (
                      <span className="text-xs text-primary">Paid</span>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => handleApproveClaim(c.id)}
                        disabled={s11.status === "pending" || s11.status === "success"}
                      >
                        {s11.status === "pending" ? "…" : "Approve"}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </StepCard>

      </div>

      {/* Completion */}
      {s11.status === "success" && (
        <div className="mt-10 bg-card border border-primary/40 rounded-sm px-6 py-8 text-center">
          <p
            className="text-5xl text-primary leading-none mb-3"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Flow Complete
          </p>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            A cooperative was created, farmers joined and got paid, and an
            insurance claim was filed and settled — all on Stellar testnet with
            no middleman.
          </p>
        </div>
      )}
    </div>
  );
}