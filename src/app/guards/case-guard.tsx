import { Navigate, Outlet, useParams } from "react-router";
import { useCaseSession } from "@/lib/case-session";

// No case, no queries (TC-002): data routes render only for the case opened with a purpose.
export function CaseGuard() {
  const { caseId } = useParams();
  const activeId = useCaseSession((s) => s.caseId);
  const purpose = useCaseSession((s) => s.purpose);

  if (!purpose || activeId !== caseId) return <Navigate to="/cases" replace />;
  return <Outlet />;
}
