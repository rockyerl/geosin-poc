import {
  AtSign,
  CalendarClock,
  HelpCircle,
  Image as ImageIcon,
  MapPin,
  MessagesSquare,
  Smartphone,
  User,
} from "lucide-react";
import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { EntityType } from "@/gen/geosint/entity/v1/entity_pb";
import { cn } from "@/lib/utils";

export type KnownEntityTypeKey =
  | "narrative"
  | "account"
  | "person"
  | "location"
  | "event"
  | "media"
  | "device"
  | "unspecified";

interface EntityTypeVisual {
  key: KnownEntityTypeKey;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  colorClass: string;
}

const VISUALS: Record<EntityType, EntityTypeVisual> = {
  [EntityType.NARRATIVE]: {
    key: "narrative",
    icon: MessagesSquare,
    colorClass: "text-entity-narrative",
  },
  [EntityType.ACCOUNT]: {
    key: "account",
    icon: AtSign,
    colorClass: "text-entity-account",
  },
  [EntityType.PERSON]: {
    key: "person",
    icon: User,
    colorClass: "text-entity-person",
  },
  [EntityType.LOCATION]: {
    key: "location",
    icon: MapPin,
    colorClass: "text-entity-location",
  },
  [EntityType.EVENT]: {
    key: "event",
    icon: CalendarClock,
    colorClass: "text-entity-event",
  },
  [EntityType.MEDIA]: {
    key: "media",
    icon: ImageIcon,
    colorClass: "text-entity-media",
  },
  [EntityType.DEVICE]: {
    key: "device",
    icon: Smartphone,
    colorClass: "text-entity-device",
  },
  [EntityType.UNSPECIFIED]: {
    key: "unspecified",
    icon: HelpCircle,
    colorClass: "text-muted-foreground",
  },
};

export const ENTITY_FILTER_TYPES: readonly EntityType[] = [
  EntityType.NARRATIVE,
  EntityType.ACCOUNT,
  EntityType.PERSON,
  EntityType.LOCATION,
  EntityType.EVENT,
  EntityType.MEDIA,
  EntityType.DEVICE,
];

export function getEntityTypeVisual(type: EntityType): EntityTypeVisual {
  return VISUALS[type] ?? VISUALS[EntityType.UNSPECIFIED];
}

// Always pairs colour + icon + text when showLabel is true (geosint-ui: never colour alone).
export function EntityTypeIcon({
  type,
  showLabel = false,
  className,
}: {
  type: EntityType;
  showLabel?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const visual = getEntityTypeVisual(type);
  const Icon = visual.icon;
  const label = t(`entity.types.${visual.key}`);

  return (
    <span
      title={label}
      className={cn("inline-flex shrink-0 items-center gap-1.5 text-xs font-medium", className)}
    >
      <Icon aria-hidden="true" className={cn("size-4 shrink-0", visual.colorClass)} />
      {showLabel ? (
        <span className="text-muted-foreground">{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  );
}
