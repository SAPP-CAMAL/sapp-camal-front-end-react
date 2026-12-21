import Link from "next/link";
import { CloudAlertIcon } from "lucide-react";

export default function LicenseExpiredPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted p-4">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-red-300 bg-background p-8 text-center shadow-lg">
        <CloudAlertIcon className="mx-auto size-14 text-red-600" />
        <h1 className="text-xl font-bold text-red-700">Licencia no disponible</h1>
        <p className="text-sm text-muted-foreground">
          No se encuentra una licencia activa. Comuníquese con el administrador.
        </p>
        <Link
          href="/auth/login"
          className="inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          Volver al inicio de sesión
        </Link>
      </div>
    </main>
  );
}
