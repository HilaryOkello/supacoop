"use client";

import { useEffect, useState } from "react";
import { getMembers, registerDelivery, finalizeBatch } from "@/lib/contract";
import { truncateAddress } from "@/lib/freighter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BatchWithId } from "@/lib/types";

interface BatchAdminPanelProps {
  coopId: number;
  batch: BatchWithId;
  adminAddress: string;
  onUpdated: () => void;
}

interface MemberRow {
  address: string;
  quantity: string;
  registering: boolean;
  done: boolean;
  error: string | null;
}

export function BatchAdminPanel({ coopId, batch, adminAddress, onUpdated }: BatchAdminPanelProps) {
  const [rows, setRows] = useState<MemberRow[]>([]);
  const [finalizing, setFinalizing] = useState(false);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);

  useEffect(() => {
    getMembers(coopId).then((members) => {
      setRows(members.map((address) => ({
        address,
        quantity: "",
        registering: false,
        done: false,
        error: null,
      })));
    }).catch(() => {});
  }, [coopId]);

  function updateRow(index: number, patch: Partial<MemberRow>) {
    setRows((prev) => prev.map((r, i) => i === index ? { ...r, ...patch } : r));
  }

  async function handleRegister(index: number) {
    const row = rows[index];
    const qty = parseFloat(row.quantity);
    if (!qty || qty <= 0) {
      updateRow(index, { error: "Enter a valid quantity." });
      return;
    }
    updateRow(index, { registering: true, error: null });
    try {
      await registerDelivery(adminAddress, coopId, batch.id, row.address, BigInt(Math.round(qty)));
      updateRow(index, { registering: false, done: true });
    } catch (e: unknown) {
      updateRow(index, {
        registering: false,
        error: e instanceof Error ? e.message : "Failed.",
      });
    }
  }

  async function handleFinalize() {
    setFinalizing(true);
    setFinalizeError(null);
    try {
      await finalizeBatch(adminAddress, coopId, batch.id);
      onUpdated();
    } catch (e: unknown) {
      setFinalizeError(e instanceof Error ? e.message : "Failed.");
      setFinalizing(false);
    }
  }

  return (
    <div className="border-t border-border px-4 py-4 bg-muted/30 space-y-4">
      <p className="label-caps text-muted-foreground text-xs">Admin — Register Deliveries</p>

      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={row.address} className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-mono w-24 shrink-0">
              {truncateAddress(row.address)}
            </span>
            {row.done ? (
              <span className="text-xs text-primary label-caps">Registered</span>
            ) : (
              <>
                <Input
                  type="number"
                  min="0"
                  placeholder="Quantity"
                  value={row.quantity}
                  onChange={(e) => updateRow(i, { quantity: e.target.value })}
                  disabled={row.registering}
                  className="h-7 text-xs w-28"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => handleRegister(i)}
                  disabled={row.registering || !row.quantity}
                >
                  {row.registering ? "…" : "Register"}
                </Button>
                {row.error && (
                  <span className="text-xs text-destructive">{row.error}</span>
                )}
              </>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 pt-1">
        <Button
          size="sm"
          onClick={handleFinalize}
          disabled={finalizing}
        >
          {finalizing ? "Finalizing…" : "Finalize Batch"}
        </Button>
        {finalizeError && (
          <span className="text-xs text-destructive">{finalizeError}</span>
        )}
      </div>
    </div>
  );
}
