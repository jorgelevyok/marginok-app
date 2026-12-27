import { Badge } from "../../components/ui";
import {
  MARGIN_STATUS_LABELS,
  type MarginStatus,
} from "../../lib/margin-status";

const STATUS_TONES = {
  meets: "success",
  below: "warning",
  negative: "danger",
  undefined: "neutral",
} as const;

interface MarginBadgeProps {
  status: MarginStatus;
}

export function MarginBadge({ status }: MarginBadgeProps) {
  return <Badge tone={STATUS_TONES[status]}>{MARGIN_STATUS_LABELS[status]}</Badge>;
}
