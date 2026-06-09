"use client";

import { useState } from "react";
import { useWallet } from "@/components/wallet/WalletProvider";
import { depositPayout, usdcToStroops } from "@/lib/contract";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

interface DepositPayoutDialogProps {
  coopId: number;
  onDeposited: () => void;
}

export function DepositPayoutDialog({ coopId, onDeposited }: DepositPayoutDialogProps) {
  const { address, connected, connect } = useWallet();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!connected) {
    return (
      <Button variant="outline" size="sm" onClick={connect}>
        Connect to deposit
      </Button>
    );
  }

  async function handleDeposit() {
    if (!address) return;
    const usdc = parseFloat(amount);
    if (!usdc || usdc <= 0) {
      setError("Enter a valid USDC amount.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await depositPayout(address, coopId, usdcToStroops(usdc));
      setOpen(false);
      setAmount("");
      onDeposited();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Transaction failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm">+ Deposit</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deposit USDC</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Funds are locked in the smart contract until the batch is finalized
          and members claim their shares.
        </p>
        <div className="space-y-2">
          <label className="label-caps text-muted-foreground text-xs">Amount (USDC)</label>
          <Input
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g. 1000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={loading}
          />
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <DialogFooter showCloseButton>
          <Button onClick={handleDeposit} disabled={loading || !amount}>
            {loading ? "Depositing…" : "Confirm Deposit"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
