import { useQuery } from "@tanstack/react-query";
import { getLicenseStatusService } from "../server/db/license.service";

const THIRTY_MINUTES = 30 * 60 * 1000;

export function useLicenseStatus() {
  return useQuery({
    queryKey: ["license-status"],
    queryFn: async () => (await getLicenseStatusService()).data,
    staleTime: THIRTY_MINUTES,
    refetchInterval: THIRTY_MINUTES,
    refetchOnWindowFocus: false,
  });
}
