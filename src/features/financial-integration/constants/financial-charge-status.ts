import type { FinancialChargeBillingStatus, FinancialChargeSyncStatus } from "../domain/financial-charge.types";

export const FINANCIAL_CHARGES_LIST_TAG = "financial-charges-list";

export const CHARGE_STATUS: Record<FinancialChargeSyncStatus, { label: string; className: string; hint: string }> = {
  PENDIENTE: { label: "Pendiente", className: "bg-slate-100 text-slate-700", hint: "Se enviará en la próxima corrida" },
  ENVIADO: { label: "Enviado", className: "bg-emerald-100 text-emerald-800", hint: "Recibido por el Sistema Financiero" },
  ERROR: { label: "Error", className: "bg-amber-100 text-amber-800", hint: "No hubo conexión; se reintenta solo" },
  RECHAZADO: { label: "Rechazado", className: "bg-red-100 text-red-800", hint: "El Financiero no lo aceptó; corrija y reintente" },
  INVALIDO: { label: "Datos incompletos", className: "bg-orange-100 text-orange-800", hint: "Falta un dato en SAPP; no se envía" },
  POR_ANULAR: { label: "Por anular", className: "bg-sky-100 text-sky-800", hint: "Cambió en SAPP; se anula para reenviar" },
  ANULADO: { label: "Anulado", className: "bg-gray-100 text-gray-500", hint: "Reemplazado o ya no corresponde" },
  NO_ANULABLE: { label: "Ya facturado", className: "bg-purple-100 text-purple-800", hint: "Cambió en SAPP pero ya está en una factura; revisar en el Financiero" },
};

export const BILLING_STATUS: Record<FinancialChargeBillingStatus, { label: string; className: string; hint: string }> = {
  PENDIENTE_FACTURAR: { label: "Pendiente de facturar", className: "bg-slate-100 text-slate-700", hint: "En el Financiero, a la espera de factura" },
  EN_FACTURACION: { label: "En facturación", className: "bg-sky-100 text-sky-800", hint: "Reservado en un lote de facturación" },
  FACTURADO: { label: "Facturado", className: "bg-emerald-100 text-emerald-800", hint: "Incluido en una factura autorizada" },
  ANULADO: { label: "Anulado", className: "bg-gray-100 text-gray-500", hint: "Anulado en el Financiero" },
};

export const RETRYABLE_STATUSES: FinancialChargeSyncStatus[] = ["RECHAZADO", "ERROR"];
