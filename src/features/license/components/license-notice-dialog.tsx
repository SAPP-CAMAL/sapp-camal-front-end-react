"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CloudAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useLicenseStatus } from "../hooks/use-license-status";
import { getLicenseTone, LICENSE_TONE_STYLES } from "../utils/license-tone";

export function LicenseNoticeDialog() {
  const pathname = usePathname();
  const { data: status } = useLicenseStatus();
  const [open, setOpen] = useState(false);

  const hasNotice = !!status?.message && (status.stage === "EXPIRING" || status.stage === "GRACE");

  useEffect(() => {
    setOpen(pathname === "/dashboard" && hasNotice);
  }, [pathname, hasNotice]);

  if (!status || !hasNotice) return null;

  const styles = LICENSE_TONE_STYLES[getLicenseTone(status)];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[95vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className={cn("flex items-center gap-2", styles.title)}>
            <CloudAlertIcon className="size-5" />
            {status.stage === "GRACE" ? "Su licencia ha vencido" : "Su licencia está por vencer"}
          </DialogTitle>
          <DialogDescription className="pt-2 text-sm leading-relaxed text-foreground">
            {status.message}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={() => setOpen(false)}>Entendido</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
