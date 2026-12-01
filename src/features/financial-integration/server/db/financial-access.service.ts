import { http } from "@/lib/ky";
import { CommonHttpResponseSingle } from "@/features/people/domain";

export type FinancialAccessResponse = CommonHttpResponseSingle<{ url: string }>;

export function createFinancialAccessService() {
    return http.post("v1/1.0.0/integration/financiero/access").json<FinancialAccessResponse>();
}
