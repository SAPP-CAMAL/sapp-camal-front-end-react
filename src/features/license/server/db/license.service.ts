import { http } from "@/lib/ky";
import type { CommonHttpResponseSingle } from "@/features/people/domain";
import type {
  License,
  LicenseHistoryItem,
  LicenseStatus,
  LicenseUpdateBody,
} from "../../domain/license.types";

const BASE = "v1/1.0.0/license";

export function getLicenseStatusService() {
  return http.get(`${BASE}/status`).json<CommonHttpResponseSingle<LicenseStatus>>();
}

export function getLicenseService() {
  return http.get(BASE).json<CommonHttpResponseSingle<License | null>>();
}

export function updateLicenseService(body: LicenseUpdateBody) {
  return http.put(BASE, { json: body }).json<CommonHttpResponseSingle<License>>();
}

export function getLicenseHistoryService() {
  return http.get(`${BASE}/history`).json<CommonHttpResponseSingle<LicenseHistoryItem[]>>();
}
