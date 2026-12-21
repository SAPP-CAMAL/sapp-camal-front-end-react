import type { LicenseStatus } from "../domain/license.types";

export type LicenseTone = "warning" | "orange" | "danger";

export function getLicenseTone(status: LicenseStatus): LicenseTone {
  if (status.stage === "GRACE" || status.stage === "BLOCKED") return "danger";
  const ratio = status.totalLevels > 0 ? status.level / status.totalLevels : 1;
  if (ratio <= 0.34) return "warning";
  if (ratio <= 0.67) return "orange";
  return "danger";
}

export const LICENSE_TONE_STYLES: Record<LicenseTone, { box: string; title: string; button: string }> = {
  warning: {
    box: "border-amber-300 bg-amber-50 text-amber-900",
    title: "text-amber-700",
    button: "hover:bg-amber-100",
  },
  orange: {
    box: "border-orange-400 bg-orange-50 text-orange-900",
    title: "text-orange-700",
    button: "hover:bg-orange-100",
  },
  danger: {
    box: "border-red-400 bg-red-50 text-red-900",
    title: "text-red-700",
    button: "hover:bg-red-100",
  },
};
