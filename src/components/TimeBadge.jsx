import { formatBadge } from "../utils/schedule.js";

// Selo "Rolando agora" (coral cheio, com bolinha piscando) ou "Começa em 30 min".
// badge vem de getEventBadge / getPromotionBadge (utils/schedule.js); null = nada.
export default function TimeBadge({ badge, className = "" }) {
  if (!badge) return null;
  return (
    <span className={`time-badge ${badge.kind === "live" ? "is-live" : ""} ${className}`.trim()}>
      {formatBadge(badge)}
    </span>
  );
}
