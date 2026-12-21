"use client";

import { useState } from "react";
import { ChevronDownIcon, CloudAlertIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { LicenseMessage } from "./license-message";
import { useLicenseStatus } from "../hooks/use-license-status";
import { getLicenseTone, LICENSE_TONE_STYLES } from "../utils/license-tone";

export function LicenseBanner() {
  const { data: status } = useLicenseStatus();
  const [minimized, setMinimized] = useState(false);

  if (!status || !status.message || (status.stage !== "EXPIRING" && status.stage !== "GRACE")) {
    return null;
  }

  const styles = LICENSE_TONE_STYLES[getLicenseTone(status)];
  const title = status.stage === "GRACE" ? "Licencia vencida" : "Licencia por vencer";

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm">
      {minimized ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className={cn("flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold shadow-lg", styles.box)}>
            <CloudAlertIcon className="size-4" />
            {title}
          </button>
        </div>
      ) : (
        <div className={cn("rounded-xl border p-4 shadow-lg", styles.box)} role="alert">
          <div className="mb-1 flex items-center justify-between gap-2">
            <p className={cn("flex items-center gap-2 text-sm font-bold", styles.title)}>
              <CloudAlertIcon className="size-5" />
              {title}
            </p>
            <button
              type="button"
              aria-label="Minimizar aviso de licencia"
              onClick={() => setMinimized(true)}
              className={cn("rounded p-1", styles.button)}>
              <ChevronDownIcon className="size-4" />
            </button>
          </div>
          <p className="whitespace-pre-line text-xs leading-relaxed"><LicenseMessage text={status.message} /></p>
        </div>
      )}
    </div>
  );
}
