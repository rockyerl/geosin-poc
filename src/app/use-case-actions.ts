import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@/lib/auth/auth-context";
import { useCaseSession } from "@/lib/case-session";
import { useSelectionBus } from "@/lib/selection-bus";

// Query keys carry no ctx, so the cache and selection bus are cleared on every case change to stop
// one case's data or selection showing under another.
export function useCaseActions() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { logout: authLogout } = useAuth();

  // Stable identities, so consumers (the palette's memoised command list) do not rebuild each render.
  const openCase = useCallback(
    (c: { id: string; title: string }, purpose: string) => {
      queryClient.clear();
      useSelectionBus.getState().reset();
      useCaseSession.getState().open(c, purpose);
      void navigate(`/cases/${c.id}/map`);
    },
    [queryClient, navigate],
  );

  const switchCase = useCallback(() => {
    queryClient.clear();
    useSelectionBus.getState().reset();
    useCaseSession.getState().clear();
    void navigate("/cases");
  }, [queryClient, navigate]);

  const logout = useCallback(() => {
    queryClient.clear();
    useSelectionBus.getState().reset();
    useCaseSession.getState().clear();
    return authLogout();
  }, [queryClient, authLogout]);

  return { openCase, switchCase, logout };
}
