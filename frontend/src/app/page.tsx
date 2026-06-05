"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CoopCard } from "@/components/coop/CoopCard";
import { getCoopCount, getCoopStatus } from "@/lib/contract";
import type { CoopWithId } from "@/lib/types";

export default function HomePage() {
  const [coops, setCoops] = useState<CoopWithId[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_CONTRACT_ID) {
      setLoading(false);
      setError("Contract not deployed yet. Run `make deploy` first.");
      return;
    }

    let cancelled = false;
    setLoading(true);

    getCoopCount()
      .then(async (count) => {
        const results: CoopWithId[] = [];
        for (let i = 0; i < count; i++) {
          const data = await getCoopStatus(i);
          results.push({ ...data, id: i });
        }
        if (!cancelled) setCoops(results);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
        <div>
          <p className="label-caps text-muted-foreground mb-2">
            Stellar Testnet · Permissionless
          </p>
          <h1
            className="text-6xl sm:text-8xl text-foreground leading-none"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Farmer
            <br />
            <span className="text-primary">Cooperatives</span>
          </h1>
        </div>
        <Link href="/coop/new">
          <Button className="label-caps bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-6 text-sm">
            Launch a Coop
          </Button>
        </Link>
      </div>

      <div className="h-px bg-border mb-10" />

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 bg-card" />
          ))}
        </div>
      )}

      {error && (
        <Alert className="border-border bg-card">
          <AlertDescription className="label-caps text-muted-foreground">
            {error}
          </AlertDescription>
        </Alert>
      )}

      {!loading && !error && coops.length === 0 && (
        <div className="py-24 text-center">
          <p className="label-caps text-muted-foreground mb-6">
            No cooperatives yet
          </p>
          <Link href="/coop/new">
            <Button
              variant="outline"
              className="label-caps border-primary text-primary hover:bg-primary hover:text-primary-foreground"
            >
              Be the first — Launch a Coop
            </Button>
          </Link>
        </div>
      )}

      {!loading && !error && coops.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {coops.map((coop) => (
            <CoopCard key={coop.id} coop={coop} />
          ))}
        </div>
      )}
    </div>
  );
}
