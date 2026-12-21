export const LICENSE_OWNER_USERNAME = "encuba";
export const LICENSE_EXPIRED_CODE = "LICENSE_EXPIRED";
export const LICENSE_EXPIRED_URL = "/auth/license-expired";

export function isLicenseOwner(userName?: string | null): boolean {
  return !!userName && userName.trim().toLowerCase() === LICENSE_OWNER_USERNAME;
}
export const LICENSE_NOTICE_SEEN_KEY = "license-notice-seen";
