"use client";

import { useState } from "react";
import {
  ArrowUpRightIcon,
  CheckIcon,
  KeyRoundIcon,
  LandmarkIcon,
  Loader2Icon,
  MousePointerClickIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/error-handler";
import { cn } from "@/lib/utils";
import { FINANCIAL_AREAS, FINANCIAL_MODULES, type FinancialArea } from "../constants/financial-modules";
import { createFinancialAccessService } from "../server/db/financial-access.service";

const STEPS = [
  { icon: MousePointerClickIcon, title: "Un clic", text: "Pulse Ingresar y se abre una pestaña nueva." },
  { icon: KeyRoundIcon, title: "Sin contraseña", text: "Su sesión de SAPP lo identifica con un pase de un solo uso." },
  { icon: ShieldCheckIcon, title: "Mismos permisos", text: "El Sistema Financiero aplica los permisos de su usuario allí." },
];

export function FinancialAccess() {
  const [opening, setOpening] = useState(false);
  const [area, setArea] = useState<FinancialArea | "todos">("todos");

  const modules = area === "todos" ? FINANCIAL_MODULES : FINANCIAL_MODULES.filter((m) => m.area === area);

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
    <div className="mx-auto w-full max-w-6xl space-y-8">
      <section
        style={{ background: "linear-gradient(135deg, var(--primary) 0%, var(--primary-active) 60%, #0b5f55 100%)" }}
        className="relative overflow-hidden rounded-2xl p-6 text-primary-foreground shadow-lg sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full bg-white/10 blur-3xl" />
        <LandmarkIcon className="pointer-events-none absolute -bottom-6 right-6 size-40 opacity-10 sm:size-56" />

        <div className="relative max-w-2xl space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            <SparklesIcon className="size-3.5" />
            Integrado con SAPP
          </span>
          <p className="text-2xl font-extrabold tracking-tight sm:text-4xl">Sistema Administrativo Financiero</p>
          <p className="text-sm text-primary-foreground/85 sm:text-base">
            Contabilidad, presupuesto, nómina, inventarios y cumplimiento con los entes de control en un solo lugar.
            Ingrese con su sesión actual, sin volver a escribir su usuario y contraseña.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              size="lg"
              variant="secondary"
              onClick={openFinancial}
              disabled={opening}
              className="group w-full font-semibold shadow-md sm:w-auto"
            >
              {opening ? (
                <Loader2Icon className="animate-spin" />
              ) : (
                <ArrowUpRightIcon className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              )}
              {opening ? "Abriendo..." : "Ingresar al Sistema Financiero"}
            </Button>
            <span className="text-xs text-primary-foreground/75">Se abre en una pestaña nueva</span>
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-3 gap-3 sm:max-w-md">
          {[
            { value: FINANCIAL_MODULES.length, label: "módulos" },
            { value: "1", label: "solo ingreso" },
            { value: "0", label: "contraseñas extra" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur">
              <div className="text-xl font-bold sm:text-2xl">{stat.value}</div>
              <div className="text-[11px] uppercase tracking-wide text-primary-foreground/75">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <div key={step.title} className="flex items-start gap-3 rounded-xl border bg-card p-4">
            <div className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <step.icon className="size-5" />
              <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {index + 1}
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold">{step.title}</p>
              <p className="text-xs text-muted-foreground">{step.text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-lg font-semibold">Módulos del sistema</p>
            <p className="text-sm text-muted-foreground">Lo que encontrará al ingresar.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {FINANCIAL_AREAS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setArea(option.value)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  area === option.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((module) => (
            <article
              key={module.name}
              className="group relative flex flex-col overflow-hidden rounded-xl border bg-card p-5 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
            >
              <span
                className="absolute inset-x-0 top-0 h-1"
                style={{ backgroundColor: module.accent }}
              />
              <div className="mb-4 flex items-center gap-3">
                <div
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6"
                  style={{ backgroundColor: `color-mix(in srgb, ${module.accent} 14%, transparent)`, color: module.accent }}
                >
                  <module.icon className="size-5" />
                </div>
                <p className="font-semibold leading-tight">{module.name}</p>
              </div>
              <p className="mb-4 text-sm text-muted-foreground">{module.description}</p>
              <ul className="mt-auto space-y-1.5 border-t pt-4">
                {module.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-xs">
                    <CheckIcon className="mt-0.5 size-3.5 shrink-0" style={{ color: module.accent }} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <p className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
        Su usuario debe estar registrado en el Sistema Financiero con el mismo correo. Si no lo está, podrá ingresar allí
        con su usuario y contraseña.
      </p>
    </div>
  );
}
