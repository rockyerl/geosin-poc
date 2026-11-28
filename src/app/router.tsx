import { useTranslation } from "react-i18next";
import { createBrowserRouter, Link, Navigate } from "react-router";
import { CaseGuard } from "@/app/guards/case-guard";
import { AppLayout } from "@/app/layout/app-layout";
import { CasePickerPage } from "@/features/cases/case-picker-page";
import { EntityDetailRoute } from "@/features/entity/entity-detail-route";
import { GraphView } from "@/features/graph/graph-view";
import { MapView } from "@/features/map/map-view";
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
          { index: true, element: <Navigate to="map" replace /> },
          { path: "map", element: <MapView /> },
          { path: "search", element: <SearchView /> },
          { path: "entity/:entityId", element: <EntityDetailRoute /> },
          { path: "graph", element: <GraphView /> },
          { path: "timeline", element: <TimelineView /> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundView /> },
]);
