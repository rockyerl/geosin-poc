import { Code, ConnectError } from "@connectrpc/connect";
import { QueryClient } from "@tanstack/react-query";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (count, err) => count < 1 && ConnectError.from(err).code === Code.Unavailable,
        refetchOnWindowFocus: false,
      },
    },
  });
}
