import { useQuery } from "@connectrpc/connect-query";
import { useTranslation } from "react-i18next";
import { ViewPlaceholder } from "@/components/view-placeholder";
import { TimelineService } from "@/gen/geosint/timeline/v1/timeline_pb";
import { usePinnedEntityIds } from "@/lib/use-pinned-entities";

export function TimelineView() {
  const { t } = useTranslation();
  const pinned = usePinnedEntityIds();
  const query = useQuery(
    TimelineService.method.getTimeline,
    { entityIds: pinned.ids, bucketSeconds: 3600 },
    { enabled: pinned.ids.length > 0 },
  );

  return (
    <ViewPlaceholder
      titleKey="views.timeline.title"
      descriptionKey="views.timeline.description"
      query={{
        isPending: pinned.isPending || (pinned.ids.length > 0 && query.isPending),
        error: pinned.error ?? query.error,
        data: query.data
          ? t("views.timeline.probe", { count: query.data.events.length })
          : undefined,
      }}
    />
  );
}
