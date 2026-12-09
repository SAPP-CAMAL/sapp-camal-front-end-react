"use client";

import { useState } from "react";
import {
  Loader2Icon,
  ReceiptTextIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SearchIcon,
  SendIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { useDebouncedCallback } from "use-debounce";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PaginationFooter } from "@/components/ui/pagination-footer";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/error-handler";
import { cn } from "@/lib/utils";

import {
  BILLING_STATUS,
  CHARGE_STATUS,
  FINANCIAL_CHARGES_LIST_TAG,
  RETRYABLE_STATUSES,
} from "../constants/financial-charge-status";
import type { FinancialCharge, FinancialChargeSyncStatus } from "../domain/financial-charge.types";
import {
  getFinancialChargesConfigService,
  getFinancialChargesService,
  refreshFinancialBillingService,
  retryFinancialChargeService,
  syncFinancialChargesService,
} from "../server/db/financial-charges.service";

const ALL = "ALL";
const money = (value: string) => `$${Number(value).toFixed(2)}`;

function StatusBadge({ status }: { status: FinancialChargeSyncStatus }) {
  const info = CHARGE_STATUS[status];
  return (
    <span title={info.hint} className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", info.className)}>
      {info.label}
    </span>
  );
}

function billingDetail(charge: FinancialCharge): string | null {
  switch (charge.billingStatus) {
    case "EN_FACTURACION":
      return charge.batchNumber ? `Lote ${charge.batchNumber}` : null;
    case "FACTURADO":
      return [charge.invoiceNumber && `Factura ${charge.invoiceNumber}`, charge.invoiceDate].filter(Boolean).join(" · ") || null;
    case "ANULADO":
      return charge.billingMessage;
    default:
      return null;
  }
}

function BillingStatus({ charge }: { charge: FinancialCharge }) {
  if (!charge.billingStatus) return <span className="text-xs text-gray-400">Sin enviar</span>;
  const info = BILLING_STATUS[charge.billingStatus];
  const detail = billingDetail(charge);
  return (
    <div className="space-y-0.5">
      <span title={info.hint} className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", info.className)}>
        {info.label}
      </span>
      {detail && <div className="text-xs text-gray-500">{detail}</div>}
    </div>
  );
}

export function FinancialChargesManagement() {
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [retrying, setRetrying] = useState<number | null>(null);

  const [searchParams, setSearchParams] = useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      limit: parseAsInteger.withDefault(10),
      search: parseAsString.withDefault(""),
      syncStatus: parseAsString.withDefault(""),
      billingStatus: parseAsString.withDefault(""),
      fromDate: parseAsString.withDefault(""),
      toDate: parseAsString.withDefault(""),
    },
    { history: "push" },
  );

  const query = useQuery({
    queryKey: [FINANCIAL_CHARGES_LIST_TAG, searchParams],
    queryFn: () =>
      getFinancialChargesService({
        page: searchParams.page,
        limit: searchParams.limit,
        ...(!!searchParams.search && { search: searchParams.search }),
        ...(!!searchParams.syncStatus && { syncStatus: searchParams.syncStatus }),
        ...(!!searchParams.billingStatus && { billingStatus: searchParams.billingStatus }),
        ...(!!searchParams.fromDate && { fromDate: searchParams.fromDate }),
        ...(!!searchParams.toDate && { toDate: searchParams.toDate }),
      }),
  });

  const configQuery = useQuery({
    queryKey: [FINANCIAL_CHARGES_LIST_TAG, "config"],
    queryFn: getFinancialChargesConfigService,
  });
  const config = configQuery.data?.data;
  const blocked = !config || !config.enabled || config.missing.length > 0;
  const notConfigured = !config || config.missing.length > 0;

  const debounceSearch = useDebouncedCallback((text: string) => setSearchParams({ search: text, page: 1 }), 500);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: [FINANCIAL_CHARGES_LIST_TAG] });

  async function handleSync() {
    setSyncing(true);
    try {
      const { data } = await syncFinancialChargesService();
      if (!data.enabled) {
        toast.warning("El envío al Sistema Financiero está deshabilitado (FINANCIERO_BILLING_ENABLED).");
      } else {
        toast.success(
          `Enviados ${data.sent}, rechazados ${data.rejected}, anulados ${data.cancelled}, con error ${data.errors}. Estados de facturación actualizados: ${data.billingUpdated}.`,
        );
        if (data.billingError) toast.warning(data.billingError);
      }
      invalidate();
    } catch (error: unknown) {
      toast.error((await getApiErrorMessage(error)) ?? "No se pudo enviar los cargos.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const { data } = await refreshFinancialBillingService();
      if (data.error) toast.warning(data.error);
      else toast.success(`Estados de facturación actualizados: ${data.updated}.`);
      invalidate();
    } catch (error: unknown) {
      toast.error((await getApiErrorMessage(error)) ?? "No se pudo actualizar el estado de facturación.");
    } finally {
      setRefreshing(false);
    }
  }

  async function handleRetry(charge: FinancialCharge) {
    setRetrying(charge.id);
    try {
      await retryFinancialChargeService(charge.id);
      toast.success("El cargo se enviará en la próxima corrida.");
      invalidate();
    } catch (error: unknown) {
      toast.error((await getApiErrorMessage(error)) ?? "No se pudo reintentar el cargo.");
    } finally {
      setRetrying(null);
    }
  }

  const items = query.data?.data.items ?? [];
  const meta = query.data?.data.meta;

  const retryButton = (charge: FinancialCharge) =>
    RETRYABLE_STATUSES.includes(charge.syncStatus) ? (
      <Button
        variant="outline"
        size="icon"
        title="Reintentar"
        disabled={retrying === charge.id}
        onClick={() => handleRetry(charge)}
      >
        {retrying === charge.id ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <RotateCcwIcon className="h-4 w-4" />}
      </Button>
    ) : null;

  return (
    <div>
      <section className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="flex items-center gap-x-2 text-xl font-semibold">
            <ReceiptTextIcon />
            Cargos al Sistema Financiero
          </p>
          <p className="mt-1 text-sm text-gray-600">
            Servicios de faenamiento y agua por marca y día, enviados al Sistema Financiero para facturar. Se envían
            solos cada hora al cerrar el día.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing || syncing || notConfigured}
            className="w-full sm:w-auto"
          >
            {refreshing ? <Loader2Icon className="animate-spin" /> : <RefreshCwIcon />}
            Actualizar estado
          </Button>
          <Button onClick={handleSync} disabled={syncing || refreshing || blocked} className="w-full sm:w-auto">
            {syncing ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
            Enviar ahora
          </Button>
        </div>
      </section>

      {config && (config.missing.length > 0 || !config.enabled) && (
        <div className="mb-4 flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
          <TriangleAlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">El envío de cargos al Sistema Financiero está inactivo</p>
            <ul className="list-disc space-y-0.5 pl-4">
              {config.missing.map((item) => (
                <li key={item}>{item}</li>
              ))}
              {!config.enabled && (
                <li>El envío está apagado: ponga FINANCIERO_BILLING_ENABLED en true en Variables de Entorno</li>
              )}
            </ul>
          </div>
        </div>
      )}
      {config && config.enabled && config.missing.length === 0 && (
        <p className="mb-4 text-sm text-emerald-700">Envío activo: se facturan los días de faenamiento desde el {config.startDate}.</p>
      )}

      <Card className="mb-4 gap-2 py-3">
        <CardHeader className="gap-0.5 px-4">
          <CardTitle className="text-sm">Filtros de Búsqueda</CardTitle>
          <CardDescription>
            Por introductor, marca, estado del envío, estado de facturación o fecha de faenamiento.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 px-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex flex-col">
            <label className="mb-1 text-sm font-medium text-gray-700">Buscar</label>
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-gray-500" />
              <Input
                placeholder="Introductor, identificación o marca..."
                style={{ paddingLeft: "40px" }}
                defaultValue={searchParams.search}
                onChange={(e) => debounceSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col">
            <label className="mb-1 text-sm font-medium text-gray-700">Estado del envío</label>
            <Select
              value={searchParams.syncStatus || ALL}
              onValueChange={(value) => setSearchParams({ syncStatus: value === ALL ? "" : value, page: 1 })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos</SelectItem>
                {Object.entries(CHARGE_STATUS).map(([value, info]) => (
                  <SelectItem key={value} value={value}>
                    {info.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col">
            <label className="mb-1 text-sm font-medium text-gray-700">Facturación</label>
            <Select
              value={searchParams.billingStatus || ALL}
              onValueChange={(value) => setSearchParams({ billingStatus: value === ALL ? "" : value, page: 1 })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos</SelectItem>
                {Object.entries(BILLING_STATUS).map(([value, info]) => (
                  <SelectItem key={value} value={value}>
                    {info.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col">
            <label className="mb-1 text-sm font-medium text-gray-700">Desde</label>
            <Input
              type="date"
              value={searchParams.fromDate}
              onChange={(e) => setSearchParams({ fromDate: e.target.value, page: 1 })}
            />
          </div>
          <div className="flex flex-col">
            <label className="mb-1 text-sm font-medium text-gray-700">Hasta</label>
            <Input
              type="date"
              value={searchParams.toDate}
              onChange={(e) => setSearchParams({ toDate: e.target.value, page: 1 })}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cargos generados</CardTitle>
          <CardDescription>Pase el cursor sobre el estado para ver qué significa.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Faenamiento</TableHead>
                  <TableHead>Introductor</TableHead>
                  <TableHead>Marca</TableHead>
                  <TableHead>Servicio</TableHead>
                  <TableHead className="text-right">Cant.</TableHead>
                  <TableHead className="text-right">Precio</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Envío</TableHead>
                  <TableHead>Facturación</TableHead>
                  <TableHead>Detalle</TableHead>
                  <TableHead className="text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={11} className="h-32 animate-pulse text-center">
                      Cargando datos...
                    </TableCell>
                  </TableRow>
                ) : items.length ? (
                  items.map((charge) => (
                    <TableRow key={charge.id}>
                      <TableCell className="whitespace-nowrap">{charge.serviceDate}</TableCell>
                      <TableCell>
                        <div className="font-medium">{charge.customerName}</div>
                        <div className="text-xs text-gray-500">{charge.customerIdentification}</div>
                      </TableCell>
                      <TableCell>{charge.brandName}</TableCell>
                      <TableCell>
                        <div>{charge.description ?? charge.item}</div>
                        <div className="text-xs text-gray-500">
                          {charge.species} · {charge.serviceCode ?? "sin código"} · v{charge.version}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">{charge.quantity}</TableCell>
                      <TableCell className="text-right">{money(charge.unitPrice)}</TableCell>
                      <TableCell className="text-right font-medium">{money(charge.total)}</TableCell>
                      <TableCell>
                        <StatusBadge status={charge.syncStatus} />
                      </TableCell>
                      <TableCell>
                        <BillingStatus charge={charge} />
                      </TableCell>
                      <TableCell className="max-w-[240px] text-xs text-gray-600">{charge.lastMessage}</TableCell>
                      <TableCell className="text-center">{retryButton(charge)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={11} className="h-32 text-center text-gray-500">
                      No hay cargos para los filtros seleccionados
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="p-4 lg:hidden">
            {query.isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="h-24 animate-pulse" />
                ))}
              </div>
            ) : items.length ? (
              <div className="grid grid-cols-1 gap-4">
                {items.map((charge) => (
                  <Card key={charge.id} className="overflow-hidden border-gray-200">
                    <CardContent className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-medium">{charge.customerName}</div>
                          <div className="text-xs text-gray-500">
                            {charge.customerIdentification} · {charge.brandName}
                          </div>
                        </div>
                        <StatusBadge status={charge.syncStatus} />
                      </div>
                      <div className="text-sm">
                        {charge.serviceDate} · {charge.description ?? charge.item} ({charge.species})
                      </div>
                      <div className="text-sm">
                        {charge.quantity} x {money(charge.unitPrice)} ={" "}
                        <span className="font-semibold">{money(charge.total)}</span>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <span className="text-gray-500">Facturación:</span>
                        <BillingStatus charge={charge} />
                      </div>
                      {charge.lastMessage && <p className="text-xs text-gray-600">{charge.lastMessage}</p>}
                      {retryButton(charge) && <div className="flex justify-end">{retryButton(charge)}</div>}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border-2 border-dashed bg-gray-50 py-12 text-center text-gray-500">
                <p>No hay cargos para los filtros seleccionados</p>
              </div>
            )}
          </div>

          <PaginationFooter
            meta={{
              ...meta,
              onChangePage: (page) => setSearchParams({ page }),
              setSearchParams,
            }}
            isLoading={query.isLoading}
            hasData={!!items.length}
            onPreviousPage={() => setSearchParams({ page: searchParams.page - 1 })}
            onNextPage={() => setSearchParams({ page: searchParams.page + 1 })}
            disabledPreviousPage={searchParams.page <= 1}
            disabledNextPage={searchParams.page >= (meta?.totalPages ?? 0)}
          />
        </CardContent>
      </Card>
    </div>
  );
}
