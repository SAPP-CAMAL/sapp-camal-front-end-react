import { http } from "@/lib/ky";
import type { CommonHttpResponsePagination, CommonHttpResponseSingle } from "@/features/people/domain";
import type {
  FinancialCharge,
  FinancialChargeBillingRefresh,
  FinancialChargeConfigStatus,
  FinancialChargeSyncSummary,
} from "../../domain/financial-charge.types";

export type SearchParamsFinancialCharges = {
  page?: number;
  limit?: number;
  syncStatus?: string;
  billingStatus?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
};

const BASE = "v1/1.0.0/integration/financiero/charges";

export function getFinancialChargesService(
  searchParams: SearchParamsFinancialCharges,
): Promise<CommonHttpResponsePagination<FinancialCharge>> {
  return http.get(`${BASE}/list`, { searchParams }).json();
}

export function syncFinancialChargesService(date?: string) {
  return http
    .post(`${BASE}/sync`, { json: date ? { date } : {} })
    .json<CommonHttpResponseSingle<FinancialChargeSyncSummary>>();
}

export function retryFinancialChargeService(id: number) {
  return http.post(`${BASE}/${id}/retry`).json<CommonHttpResponseSingle<FinancialCharge>>();
}

export function refreshFinancialBillingService() {
  return http.post(`${BASE}/refresh-billing`).json<CommonHttpResponseSingle<FinancialChargeBillingRefresh>>();
}

export function getFinancialChargesConfigService() {
  return http.get(`${BASE}/config-status`).json<CommonHttpResponseSingle<FinancialChargeConfigStatus>>();
}
