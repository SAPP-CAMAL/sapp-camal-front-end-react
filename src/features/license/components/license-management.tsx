"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/error-handler";
import type { LicenseFormValues } from "../domain/license.types";
import { useLicenseStatus } from "../hooks/use-license-status";
import { getLicenseHistoryService, getLicenseService, updateLicenseService } from "../server/db/license.service";

const PLACEHOLDERS = "{fechaFin}, {diasRestantes}, {diasParaBloqueo}";

function parseWarningDays(raw: string): number[] {
  return raw
    .split(",")
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isInteger(value) && value > 0);
}

function toDate(value?: string): Date | null {
  if (!value) return null;
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toIso(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

function addOneYear(date: Date): Date {
  return new Date(date.getFullYear() + 1, date.getMonth(), date.getDate());
}

function formatDate(value?: string): string {
  if (!value) return "-";
  const [y, m, d] = value.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function LicenseManagement() {
  const queryClient = useQueryClient();
  const { data: status } = useLicenseStatus();

  const { data: license, isLoading } = useQuery({
    queryKey: ["license"],
    queryFn: async () => (await getLicenseService()).data,
  });
  const { data: history } = useQuery({
    queryKey: ["license-history"],
    queryFn: async () => (await getLicenseHistoryService()).data,
  });

  const {
    register,
    control,
    setValue,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LicenseFormValues>();

  useEffect(() => {
    if (!license) return;
    reset({
      startDate: license.startDate.slice(0, 10),
      endDate: license.endDate.slice(0, 10),
      graceDays: license.graceDays,
      warningDays: license.warningDays.join(", "),
      warningMessage: license.warningMessage,
      graceMessage: license.graceMessage,
      blockedMessage: license.blockedMessage,
    });
  }, [license, reset]);

  const mutation = useMutation({
    mutationFn: (values: LicenseFormValues) =>
      updateLicenseService({
        ...values,
        graceDays: Number(values.graceDays),
        warningDays: parseWarningDays(values.warningDays),
      }),
    onSuccess: async () => {
      toast.success("Licencia actualizada correctamente.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["license"] }),
        queryClient.invalidateQueries({ queryKey: ["license-history"] }),
        queryClient.invalidateQueries({ queryKey: ["license-status"] }),
      ]);
    },
    onError: async (error: unknown) => {
      toast.error((await getApiErrorMessage(error)) ?? "No se pudo actualizar la licencia.");
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" />
        Cargando licencia...
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Licencia del sistema</CardTitle>
          <CardDescription>
            Estado actual:{" "}
            <span className="font-semibold">
              {status?.stage === "ACTIVE" && "Activa"}
              {status?.stage === "EXPIRING" && `Por vencer (faltan ${status.daysToEnd} días)`}
              {status?.stage === "GRACE" && `En gracia (${status.daysToBlock} días para el bloqueo)`}
              {status?.stage === "BLOCKED" && "Bloqueada"}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="startDate">
                  Inicio <span className="text-destructive">*</span>
                </Label>
                <Controller
                  control={control}
                  name="startDate"
                  rules={{ required: "Requerido" }}
                  render={({ field }) => (
                    <DatePicker
                      id="startDate"
                      inputClassName="bg-secondary"
                      selected={toDate(field.value)}
                      onChange={(date) => {
                        if (!date) return;
                        field.onChange(toIso(date));
                        setValue("endDate", toIso(addOneYear(date)), { shouldValidate: true });
                      }}
                    />
                  )}
                />
                {errors.startDate && <p className="text-xs text-destructive">{errors.startDate.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">
                  Fin <span className="text-destructive">*</span>
                </Label>
                <Controller
                  control={control}
                  name="endDate"
                  rules={{ required: "Requerido" }}
                  render={({ field }) => (
                    <DatePicker
                      id="endDate"
                      inputClassName="bg-secondary"
                      selected={toDate(field.value)}
                      onChange={(date) => date && field.onChange(toIso(date))}
                    />
                  )}
                />
                <p className="text-xs text-muted-foreground">Se calcula a un año del inicio; puede modificarse.</p>
                {errors.endDate && <p className="text-xs text-destructive">{errors.endDate.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="graceDays">
                  Días de gracia <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="graceDays"
                  type="number"
                  min={0}
                  max={365}
                  {...register("graceDays", { required: "Requerido", min: { value: 0, message: "Mínimo 0" } })}
                />
                {errors.graceDays && <p className="text-xs text-destructive">{errors.graceDays.message}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="warningDays">
                Días de aviso antes del fin <span className="text-destructive">*</span>
              </Label>
              <Input
                id="warningDays"
                placeholder="30, 20, 10"
                {...register("warningDays", {
                  required: "Requerido",
                  validate: (value) => parseWarningDays(value).length > 0 || "Ingrese números separados por coma",
                })}
              />
              <p className="text-xs text-muted-foreground">
                Separados por coma. El aviso cambia de color mientras se acerca el vencimiento.
              </p>
              {errors.warningDays && <p className="text-xs text-destructive">{errors.warningDays.message}</p>}
            </div>

            {(
              [
                ["warningMessage", "Mensaje por vencer"],
                ["graceMessage", "Mensaje en gracia"],
                ["blockedMessage", "Mensaje de bloqueo"],
              ] as const
            ).map(([field, label]) => (
              <div key={field} className="space-y-2">
                <Label htmlFor={field}>
                  {label} <span className="text-destructive">*</span>
                </Label>
                <Textarea id={field} rows={3} maxLength={1000} {...register(field, { required: "Requerido" })} />
                {errors[field] && <p className="text-xs text-destructive">{errors[field]?.message}</p>}
              </div>
            ))}
            <p className="text-xs text-muted-foreground">Variables disponibles: {PLACEHOLDERS}</p>

            <div className="flex justify-end">
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending && <Loader2Icon className="size-4 animate-spin" />}
                Guardar licencia
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historial de cambios</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Anterior</TableHead>
                  <TableHead>Nuevo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history?.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{new Date(item.changedAt).toLocaleString("es-EC")}</TableCell>
                    <TableCell>{item.changedBy}</TableCell>
                    <TableCell>
                      {item.previousData
                        ? `${formatDate(item.previousData.startDate)} - ${formatDate(item.previousData.endDate)}`
                        : "-"}
                    </TableCell>
                    <TableCell>{`${formatDate(item.newData.startDate)} - ${formatDate(item.newData.endDate)}`}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="space-y-3 lg:hidden">
            {history?.map((item) => (
              <div key={item.id} className="rounded-lg border p-3 text-sm">
                <p className="font-medium">{new Date(item.changedAt).toLocaleString("es-EC")}</p>
                <p className="text-muted-foreground">{item.changedBy}</p>
                <p>{`${formatDate(item.newData.startDate)} - ${formatDate(item.newData.endDate)}`}</p>
              </div>
            ))}
          </div>
          {!history?.length && <p className="text-sm text-muted-foreground">Sin cambios registrados.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
