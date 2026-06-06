"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { connectWallet, getAddressOrThrow, signXdr } from "@/lib/freighter";

const DISCONNECTED_KEY = "supacoop_wallet_disconnected";

interface WalletContextValue {
  address: string | null;
  connected: boolean;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  sign: (xdr: string) => Promise<string>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  // Auto-restore only if user hasn't explicitly disconnected
  useEffect(() => {
    if (localStorage.getItem(DISCONNECTED_KEY)) return;
    getAddressOrThrow()
      .then(setAddress)
      .catch(() => {});
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      const addr = await connectWallet();
      localStorage.removeItem(DISCONNECTED_KEY);
      setAddress(addr);
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    localStorage.setItem(DISCONNECTED_KEY, "1");
    setAddress(null);
  }, []);

  const sign = useCallback(
    async (xdr: string) => {
      if (!address) throw new Error("Wallet not connected");
      return signXdr(xdr);
    },
    [address],
  );

  return (
    <WalletContext.Provider
      value={{ address, connected: !!address, connecting, connect, disconnect, sign }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}
