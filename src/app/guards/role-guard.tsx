import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useAuth } from "@/lib/auth/auth-context";
import { hasRole, type Role } from "@/lib/auth/roles";

// UI convenience only; the gateway enforces roles.
// The prop is not named "role" because Biome reads a JSX `role` prop as an ARIA role.
export function RoleGuard({ requiredRole, children }: { requiredRole: Role; children: ReactNode }) {
  const { session } = useAuth();
  if (!hasRole(session.roles, requiredRole)) return <Navigate to="../search" replace />;
  return children;
}
