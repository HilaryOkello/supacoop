"use client";

import { useState } from "react";
import Link from "next/link";
import { ConnectWallet } from "@/components/wallet/ConnectWallet";

const NAV_LINKS = [
  { href: "/coops", label: "Coops" },
  { href: "/demo", label: "Demo" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="border-b-2 border-primary bg-background sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
        <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art.png" alt="" className="h-9 w-9 object-contain" />
          <span
            className="text-2xl text-primary leading-none"
            style={{ fontFamily: "var(--font-display)" }}
          >
            SupaCoop
          </span>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-6">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="label-caps text-muted-foreground hover:text-foreground transition-colors hidden sm:block"
            >
              {label}
            </Link>
          ))}
          <ConnectWallet />
          <button
            className="sm:hidden flex flex-col justify-center gap-[5px] w-6 h-6"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <span className={`block w-5 h-0.5 bg-foreground origin-center transition-transform duration-200 ${open ? "translate-y-[7px] rotate-45" : ""}`} />
            <span className={`block w-5 h-0.5 bg-foreground transition-opacity duration-200 ${open ? "opacity-0" : ""}`} />
            <span className={`block w-5 h-0.5 bg-foreground origin-center transition-transform duration-200 ${open ? "-translate-y-[7px] -rotate-45" : ""}`} />
          </button>
        </nav>
      </div>

      {open && (
        <div className="sm:hidden border-t border-border bg-background">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="block px-5 py-3 label-caps text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors"
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
