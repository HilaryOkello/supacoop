"use client";

import Link from "next/link";
import { ConnectWallet } from "@/components/wallet/ConnectWallet";

export function Navbar() {
  return (
    <header className="border-b-2 border-primary bg-background sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
        <Link href="/" className="flex items-center gap-3">
          <span
            className="text-2xl text-primary leading-none"
            style={{ fontFamily: "var(--font-display)" }}
          >
            SupaCoop
          </span>
          <span className="hidden sm:block label-caps border-l border-border pl-3">
            On Stellar
          </span>
        </Link>

        <nav className="flex items-center gap-6">
          <Link
            href="/demo"
            className="label-caps text-muted-foreground hover:text-foreground transition-colors hidden sm:block"
          >
            Demo
          </Link>
          <ConnectWallet />
        </nav>
      </div>
    </header>
  );
}
