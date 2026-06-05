"use client";

import { useState } from "react";
import { useWallet } from "@/components/wallet/WalletProvider";
import { joinCoop } from "@/lib/contract";
import { Button } from "@/components/ui/button";

interface JoinCoopButtonProps {
  coopId: number;
  onJoined: () => void;
}

export function JoinCoopButton({ coopId, onJoined }: JoinCoopButtonProps) {
  const { address, connected, connect } = useWallet();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);

  if (!connected) {
    return (
      <Button
        onClick={connect}
        variant="outline"
        className="label-caps border-primary text-primary hover:bg-primary hover:text-primary-foreground"
      >
        Connect to Join
      </Button>
    );
  }

  if (joined) {
    return (
      <span className="label-caps text-primary">✓ Joined</span>
    );
  }

  async function handleJoin() {
    if (!address) return;
    setJoining(true);
    setError(null);
    try {
      await joinCoop(address, coopId);
      setJoined(true);
      onJoined();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed";
      if (msg.includes("AlreadyMember")) {
        setJoined(true);
      } else {
        setError(msg);
      }
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Button
        onClick={handleJoin}
        disabled={joining}
        className="label-caps bg-primary text-primary-foreground hover:bg-primary/90"
      >
        {joining ? "Joining…" : "Join Cooperative"}
      </Button>
      {error && (
        <span className="label-caps text-destructive text-xs">{error}</span>
      )}
    </div>
  );
}
