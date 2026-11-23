import { useTranslation } from "react-i18next";
import { createBrowserRouter, Link, Navigate } from "react-router";
import { CaseGuard } from "@/app/guards/case-guard";
import { RoleGuard } from "@/app/guards/role-guard";
import { AppLayout } from "@/app/layout/app-layout";
import { SourcesView } from "@/features/admin/sources-view";
import { AuditView } from "@/features/audit/audit-view";
import { CasePickerPage } from "@/features/cases/case-picker-page";
import { GraphView } from "@/features/graph/graph-view";
import { MapView } from "@/features/map/map-view";
import { NotesView } from "@/features/notes/notes-view";
import { SearchView } from "@/features/search/search-view";
import { TimelineView } from "@/features/timeline/timeline-view";

function NotFoundView() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-gutter text-sm">
      <p>{t("views.notFound")}</p>
      <Link to="/cases" className="text-primary underline">
        {t("views.backToCases")}
      </Link>
    </div>
  );
}

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/cases" replace /> },
  // The router exists before auth.init() rewrites the URL, so the callback path must match here.
  { path: "/auth/callback", element: <Navigate to="/cases" replace /> },
  { path: "/cases", element: <CasePickerPage /> },
  {
    path: "/cases/:caseId",
    element: <CaseGuard />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="search" replace /> },
          { path: "search", element: <SearchView /> },
          { path: "graph", element: <GraphView /> },
          { path: "map", element: <MapView /> },
          { path: "timeline", element: <TimelineView /> },
          { path: "notes", element: <NotesView /> },
          {
            path: "audit",
            element: (
              <RoleGuard requiredRole="auditor">
                <AuditView />
              </RoleGuard>
            ),
          },
          {
            path: "admin/sources",
            element: (
              <RoleGuard requiredRole="admin">
                <SourcesView />
              </RoleGuard>
            ),
          },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundView /> },
]);
