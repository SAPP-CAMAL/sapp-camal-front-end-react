"use client";

import { useEffect, useState } from "react";
import { CloudAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { LICENSE_NOTICE_SEEN_KEY } from "../utils/license-owner";
import { LicenseMessage } from "./license-message";
import { useLicenseStatus } from "../hooks/use-license-status";
import { getLicenseTone, LICENSE_TONE_STYLES } from "../utils/license-tone";

export function LicenseNoticeDialog() {
  const { data: status } = useLicenseStatus();
  const [open, setOpen] = useState(false);

  const hasNotice = !!status?.message && (status.stage === "EXPIRING" || status.stage === "GRACE");

  useEffect(() => {
    if (!hasNotice || window.sessionStorage.getItem(LICENSE_NOTICE_SEEN_KEY)) return;
    setOpen(true);
  }, [hasNotice]);

  const close = () => {
    window.sessionStorage.setItem(LICENSE_NOTICE_SEEN_KEY, "1");
    setOpen(false);
  };

  if (!status || !hasNotice) return null;

  const styles = LICENSE_TONE_STYLES[getLicenseTone(status)];

  return (
    <Dialog open={open} onOpenChange={(value) => !value && close()}>
      <DialogContent
        className="w-[95vw] sm:max-w-md"
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle className={cn("flex items-center gap-2", styles.title)}>
            <CloudAlertIcon className="size-5" />
            {status.stage === "GRACE" ? "Su licencia ha vencido" : "Notificación de vencimiento de licencia"}
          </DialogTitle>
          <DialogDescription className="whitespace-pre-line pt-2 text-sm leading-relaxed text-foreground">
            <LicenseMessage text={status.message ?? ""} />
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={close}>Entendido</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
