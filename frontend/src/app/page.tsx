"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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

    return () => { cancelled = true; };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6">

      {/* Hero */}
      <section className="py-20 sm:py-28 border-b border-border">
        <div className="max-w-3xl">
          <p className="label-caps mb-5">
            Built for Africa's smallholder farmers · Powered by Stellar
          </p>
          <h1
            className="text-5xl sm:text-7xl font-normal leading-[1.05] mb-6 text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Your harvest.
            <br />
            <span className="text-primary">Your cooperative.</span>
            <br />
            Your terms.
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-xl mb-10">
            No bank. No registrar. No middleman holding your money.
            Any group of farmers can form a cooperative in seconds,
            accept USDC payments, and get paid directly — with a shared
            insurance pool protecting against crop loss.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/coop/new">
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90 px-7 py-5">
                Start a Cooperative
              </Button>
            </Link>
            <Link href="/demo">
              <Button
                variant="outline"
                className="border-border text-foreground hover:bg-secondary px-7 py-5"
              >
                See how it works
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Problem/impact bar */}
      <section className="py-12 border-b border-border">
        <div className="grid sm:grid-cols-3 gap-8">
          {[
            {
              stat: "60M+",
              label: "Smallholder farmers in Africa without a bank account",
            },
            {
              stat: "30–40%",
              label: "Of farm income lost to intermediaries and delayed payments",
            },
            {
              stat: "0 forms",
              label: "Required to launch a SupaCoop — just a wallet and a group",
            },
          ].map(({ stat, label }) => (
            <div key={stat} className="border-l-2 border-primary pl-5">
              <p
                className="text-4xl text-primary mb-1"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {stat}
              </p>
              <p className="text-sm text-muted-foreground leading-snug">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="py-14 border-b border-border">
        <div className="section-rule mb-8 inline-block">
          <span className="label-caps">How it works</span>
        </div>
        <div className="grid sm:grid-cols-3 gap-px bg-border">
          {[
            {
              n: "01",
              title: "Form your cooperative",
              body: "Pick a name and an insurance percentage. That's it. Your coop is live on Stellar — no paperwork, no approval needed.",
            },
            {
              n: "02",
              title: "Buyer pays in",
              body: "A buyer deposits USDC directly into your cooperative's smart contract. The money is locked — nobody can touch it until delivery is confirmed.",
            },
            {
              n: "03",
              title: "Farmers get paid directly",
              body: "The contract splits shares to each farmer based on their delivery. Everyone claims their own share. A cut goes automatically to the shared insurance pool.",
            },
          ].map(({ n, title, body }) => (
            <div key={n} className="bg-background px-6 py-8">
              <p className="label-caps text-primary mb-3">{n}</p>
              <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Who it's for */}
      <section className="py-14 border-b border-border">
        <div className="section-rule mb-8 inline-block">
          <span className="label-caps">Who it's for</span>
        </div>
        <div className="grid sm:grid-cols-2 gap-8 max-w-3xl">
          {[
            {
              who: "Farmer groups & SACCOs",
              body: "Already organised but tired of a treasurer holding cash, delayed payments, and no transparency? Move on-chain.",
            },
            {
              who: "Buyers & agri-businesses",
              body: "Pay a cooperative once. The contract handles splitting, record-keeping, and insurance. No invoice chasing.",
            },
          ].map(({ who, body }) => (
            <div key={who}>
              <h3 className="font-semibold text-foreground mb-2">{who}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Coop list */}
      <section className="py-14">
        <div className="flex items-center justify-between mb-8">
          <div className="section-rule">
            <span className="label-caps">Active Cooperatives</span>
          </div>
          <Link href="/coop/new">
            <Button
              variant="outline"
              size="sm"
              className="label-caps border-primary text-primary hover:bg-primary hover:text-primary-foreground text-xs"
            >
              + New Coop
            </Button>
          </Link>
        </div>

        {loading && (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        )}

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        {!loading && !error && coops.length === 0 && (
          <div className="py-20 text-center border border-dashed border-border">
            <p className="text-muted-foreground mb-6 text-sm">
              No cooperatives on-chain yet.
            </p>
            <Link href="/coop/new">
              <Button
                variant="outline"
                className="border-primary text-primary hover:bg-primary hover:text-primary-foreground"
              >
                Launch the first one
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
      </section>
    </div>
  );
}
