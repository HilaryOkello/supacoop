"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useWallet } from "@/components/wallet/WalletProvider";
import { createCoop } from "@/lib/contract";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function CreateCoopForm() {
  const router = useRouter();
  const { address, connected, connect } = useWallet();

  const [name, setName] = useState("");
  const [insurancePct, setInsurancePct] = useState("5");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!address) return;

    const pct = parseFloat(insurancePct);
    if (!name.trim()) return setError("Name is required.");
    if (isNaN(pct) || pct < 0 || pct > 50) return setError("Insurance % must be 0–50.");

    setError(null);
    setSubmitting(true);

    try {
      await createCoop(address, name.trim(), Math.round(pct * 100));
      router.push("/");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Transaction failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!connected) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground mb-6">Connect your wallet to launch a coop</p>
        <Button onClick={connect}>Connect Wallet</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div>
        <label className="label-caps block mb-2">Cooperative name</label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Maize Farmers Co-op"
          className="bg-card border-border text-foreground placeholder:text-muted-foreground focus:border-primary text-lg py-6"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="label-caps block mb-2">
          Insurance pool %{" "}
          <span className="text-muted-foreground normal-case font-normal tracking-normal">
            — skimmed automatically from every payout
          </span>
        </label>
        <div className="flex items-center gap-3">
          <Input
            type="number"
            min="0"
            max="50"
            step="0.5"
            value={insurancePct}
            onChange={(e) => setInsurancePct(e.target.value)}
            className="bg-card border-border text-foreground focus:border-primary text-lg py-6 w-32"
            disabled={submitting}
          />
          <span className="text-muted-foreground">%</span>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Locked on-chain — cannot be changed after creation
        </p>
      </div>

      {error && (
        <Alert className="border-destructive bg-card">
          <AlertDescription className="text-destructive text-sm">{error}</AlertDescription>
        </Alert>
      )}

      <div className="h-px bg-border" />

      <Button type="submit" disabled={submitting} size="lg" className="w-full">
        {submitting ? "Waiting for Freighter…" : "Launch Cooperative"}
      </Button>
    </form>
  );
}
