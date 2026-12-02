export type FinancialChargeSyncStatus =
  | "PENDIENTE"
  | "ENVIADO"
  | "ERROR"
  | "RECHAZADO"
  | "INVALIDO"
  | "POR_ANULAR"
  | "ANULADO"
  | "NO_ANULABLE";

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
};

export type FinancialChargeSyncSummary = {
  enabled: boolean;
  dates: string[];
  sent: number;
  rejected: number;
  cancelled: number;
  errors: number;
  message?: string;
};

export type FinancialChargeConfigStatus = {
  enabled: boolean;
  startDate: string | null;
  missing: string[];
};
