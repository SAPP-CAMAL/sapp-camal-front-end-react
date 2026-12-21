import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import React from "react";
import { getAdministrationMenusService } from "@/features/modules/server/db/modules.queries";
import { logoutAction } from "@/features/security/server/actions/security.actions";
import { LICENSE_EXPIRED_URL } from "@/features/license/utils/license-owner";
import { DashboardLayoutClient } from "./dashboard-layout-client";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookiesStore = await cookies();

  const user = cookiesStore.get("user");
  const accessToken = cookiesStore.get("accessToken");

  // Si no hay usuario o token, redirigir al login
  if (!user || !accessToken?.value) {
    redirect("/auth/login");
  }

  let menus;
  try {
    menus = await getAdministrationMenusService();
  } catch (error) {
    if ((error as { response?: { status?: number } })?.response?.status === 403) {
      await logoutAction();
      redirect(LICENSE_EXPIRED_URL);
    }
    console.error("Error loading menus:", error);
    // Proporcionar un valor por defecto si falla
    menus = { data: [] };
  }

  const userData = JSON.parse(user.value);

  return (
    <DashboardLayoutClient menus={menus.data} user={userData}>
      {children}
    </DashboardLayoutClient>
  );
}
