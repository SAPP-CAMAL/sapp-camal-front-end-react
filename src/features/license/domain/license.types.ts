export type LicenseStage = "ACTIVE" | "EXPIRING" | "GRACE" | "BLOCKED";

export type LicenseStatus = {
  stage: LicenseStage;
  level: number;
  totalLevels: number;
  endDate: string;
  daysToEnd: number;
  daysToBlock: number;
  message: string | null;
};

export type License = {
  id: number;
  startDate: string;
  endDate: string;
  graceDays: number;
  warningDays: number[];
  warningMessage: string;
  graceMessage: string;
  blockedMessage: string;
};

export type LicenseHistoryItem = {
  id: number;
  changedBy: string;
  changedAt: string;
  previousData: Partial<License> | null;
  newData: Partial<License>;
};

export type LicenseFormValues = {
  startDate: string;
  endDate: string;
  graceDays: number;
  warningDays: string;
  warningMessage: string;
  graceMessage: string;
  blockedMessage: string;
};

export type LicenseUpdateBody = Omit<LicenseFormValues, "warningDays"> & { warningDays: number[] };
