import {
  Clock,
  Sun,
  CalendarDays,
  Crown,
  Snowflake,
  Wifi,
  Armchair,
  BookOpen,
  VolumeX,
  Plug,
  Users,
  Landmark,
  type LucideIcon,
} from "lucide-react";

const LUCIDE_MAP: Record<string, LucideIcon> = {
  Clock,
  Sun,
  CalendarDays,
  CalendarAlt: CalendarDays,
  Crown,
  Snowflake,
  Wifi,
  Armchair,
  BookOpen,
  VolumeX,
  Plug,
  Users,
  Landmark,
};

export function getLucideIcon(name?: string, fallback: LucideIcon = Clock): LucideIcon {
  if (!name) return fallback;
  return LUCIDE_MAP[name] || fallback;
}

export function renderLucideIcon(name?: string, size = 22) {
  const Icon = getLucideIcon(name);
  return <Icon size={size} />;
}
