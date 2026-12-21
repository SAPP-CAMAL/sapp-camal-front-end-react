import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LicenseManagement } from "@/features/license/components/license-management";
import { isLicenseOwner } from "@/features/license/utils/license-owner";

export default async function LicensePage() {
  const user = (await cookies()).get("user");
  const userName = user ? JSON.parse(user.value)?.user?.userName : undefined;
  if (!isLicenseOwner(userName)) redirect("/dashboard");

  return <LicenseManagement />;
}
