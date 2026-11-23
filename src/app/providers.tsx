import type { Transport } from "@connectrpc/connect";
import { TransportProvider } from "@connectrpc/connect-query";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth/auth-context";
import type { AuthClient } from "@/lib/auth/types";

interface ProvidersProps {
  auth: AuthClient;
  transport: Transport;
  queryClient: QueryClient;
  children: ReactNode;
}

export function Providers({ auth, transport, queryClient, children }: ProvidersProps) {
  return (
    <AuthProvider client={auth}>
      <TransportProvider transport={transport}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </TransportProvider>
    </AuthProvider>
  );
}
