import React from "react";
import { WagmiProvider as WagmiProviderOriginal, type State } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { wagmiConfig } from "@/config/wagmi";

const queryClient = new QueryClient();

interface WagmiProviderProps {
  children: React.ReactNode;
  initialState?: State;
}

export function WagmiProvider({ children, initialState }: WagmiProviderProps) {
  return (
    <WagmiProviderOriginal config={wagmiConfig} initialState={initialState}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProviderOriginal>
  );
}
