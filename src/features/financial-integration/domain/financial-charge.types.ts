export type FinancialChargeSyncStatus =
  | "PENDIENTE"
  | "ENVIADO"
  | "ERROR"
  | "RECHAZADO"
  | "INVALIDO"
  | "POR_ANULAR"
  | "ANULADO"
  | "NO_ANULABLE";

export type FinancialChargeBillingStatus = "PENDIENTE_FACTURAR" | "EN_FACTURACION" | "FACTURADO" | "ANULADO";

export type FinancialCharge = {
  id: number;
  externalRef: string;
  version: number;
  serviceDate: string;
  brandName: string;
  customerIdentification: string;
  customerName: string;
  species: string;
  item: string;
  serviceCode: string | null;
  description: string | null;
  quantity: number;
  unitPrice: string;
  total: string;
  operation: "CREATE" | "CANCEL";
  syncStatus: FinancialChargeSyncStatus;
  attempts: number;
  lastMessage: string | null;
  sentAt: string | null;
  billingStatus: FinancialChargeBillingStatus | null;
  batchNumber: string | null;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  billingMessage: string | null;
  billingUpdatedAt: string | null;
};

export type FinancialChargeSyncSummary = {
  enabled: boolean;
  dates: string[];
  sent: number;
  rejected: number;
  cancelled: number;
  errors: number;
  billingUpdated: number;
  billingError?: string;
  message?: string;
};

export type FinancialChargeBillingRefresh = {
  updated: number;
  error?: string;
};

export type FinancialChargeConfigStatus = {
  enabled: boolean;
  startDate: string | null;
  missing: string[];
};
