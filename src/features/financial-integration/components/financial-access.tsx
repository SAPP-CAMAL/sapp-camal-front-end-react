"use client";

import { useState } from "react";
import { ExternalLinkIcon, Loader2Icon, LandmarkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/error-handler";
import { createFinancialAccessService } from "../server/db/financial-access.service";

const MODULES = [
  "Contabilidad",
  "Presupuesto",
  "Inventarios",
  "Activos fijos",
  "Talento humano",
  "Cuentas por cobrar",
  "Análisis de costos",
];

export function FinancialAccess() {
  const [opening, setOpening] = useState(false);

  async function openFinancial() {
    // The tab is opened inside the click so the browser does not block it; it receives the link once it is ready.
    const target = window.open("", "_blank");
    setOpening(true);
    try {
      const { data } = await createFinancialAccessService();
      const url = data.url;
      if (target) {
        target.opener = null;
        target.location.href = url;
      } else {
        window.location.href = url;
      }
    } catch (error: unknown) {
      target?.close();
      toast.error((await getApiErrorMessage(error)) ?? "No se pudo abrir el Sistema Financiero. Intente nuevamente.");
    } finally {
      setOpening(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <LandmarkIcon className="size-5" />
            </div>
            <div>
              <CardTitle>Sistema Administrativo Financiero</CardTitle>
              <CardDescription>
                Ingrese al Sistema Financiero con su sesión actual, sin volver a escribir su usuario y contraseña.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {MODULES.map((name) => (
              <span key={name} className="rounded-full border px-3 py-1 text-xs text-muted-foreground">
                {name}
              </span>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Se abrirá en una pestaña nueva. Su usuario debe estar registrado en el Sistema Financiero con el mismo correo;
            si no lo está, podrá ingresar allí con su usuario y contraseña.
          </p>
          <div className="flex justify-end">
            <Button onClick={openFinancial} disabled={opening} className="w-full sm:w-auto">
              {opening ? <Loader2Icon className="animate-spin" /> : <ExternalLinkIcon />}
              Ingresar al Sistema Financiero
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
