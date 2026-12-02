import {
  ArrowLeftRightIcon,
  BookOpenCheckIcon,
  BoxesIcon,
  Building2Icon,
  CalculatorIcon,
  FileSpreadsheetIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  ReceiptTextIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

export type FinancialArea = "contable" | "operacion" | "personas" | "cumplimiento";

export type FinancialModule = {
  name: string;
  area: FinancialArea;
  description: string;
  features: string[];
  icon: LucideIcon;
  accent: string;
};

export const FINANCIAL_AREAS: { value: FinancialArea | "todos"; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "contable", label: "Contable y presupuesto" },
  { value: "operacion", label: "Operación" },
  { value: "personas", label: "Personas" },
  { value: "cumplimiento", label: "Cumplimiento" },
];

export const FINANCIAL_MODULES: FinancialModule[] = [
  {
    name: "Contabilidad",
    area: "contable",
    description: "Registro contable de la empresa con asientos automáticos desde los demás módulos.",
    features: ["Catálogo de cuentas por niveles", "Asientos de diario con cuadre debe = haber", "Periodos contables y cierre", "Estados financieros"],
    icon: BookOpenCheckIcon,
    accent: "#0284c7",
  },
  {
    name: "Presupuesto",
    area: "contable",
    description: "Ciclo presupuestario público, desde la asignación inicial hasta el pago.",
    features: ["Clasificador y ejercicio fiscal", "Reformas con autorización", "Certificaciones y compromisos", "Devengados y pagos"],
    icon: PiggyBankIcon,
    accent: "#7c3aed",
  },
  {
    name: "Auxiliar transaccional",
    area: "contable",
    description: "Movimientos de dinero de la empresa con su respaldo contable.",
    features: ["Cuentas por pagar y pagos", "Cobros y comprobantes de ingreso", "Anticipos de fondos", "Anulaciones con reverso"],
    icon: ArrowLeftRightIcon,
    accent: "#4f46e5",
  },
  {
    name: "Facturación electrónica",
    area: "operacion",
    description: "Emisión de comprobantes electrónicos autorizados por el SRI.",
    features: ["Facturas, notas de crédito y débito", "Retenciones y guías de remisión", "RIDE y envío por correo", "Clientes y productos"],
    icon: ReceiptTextIcon,
    accent: "#059669",
  },
  {
    name: "Cuentas por cobrar",
    area: "operacion",
    description: "Cartera de clientes generada desde las facturas a crédito.",
    features: ["Cobros en efectivo, transferencia o tarjeta", "Aplicación a una o varias facturas", "Anticipos de clientes", "Notas de crédito sobre la cartera"],
    icon: HandCoinsIcon,
    accent: "#0d9488",
  },
  {
    name: "Inventarios",
    area: "operacion",
    description: "Control de bodegas, existencias y su valoración.",
    features: ["Bodegas y ubicaciones", "Ingresos, egresos y transferencias", "Kardex en cantidades y valores", "Toma física y alertas de stock"],
    icon: BoxesIcon,
    accent: "#d97706",
  },
  {
    name: "Activos fijos",
    area: "operacion",
    description: "Ciclo de vida de los bienes de la empresa, del alta a la baja.",
    features: ["Codificación y etiquetas", "Depreciación por periodo", "Custodios y actas de entrega", "Revalúos y bajas autorizadas"],
    icon: Building2Icon,
    accent: "#ea580c",
  },
  {
    name: "Análisis de costos",
    area: "operacion",
    description: "Costo real de productos y servicios para decidir precios.",
    features: ["Centros de costo", "Costeo de productos y servicios", "Márgenes frente al precio de venta", "Reportes por centro de costo"],
    icon: CalculatorIcon,
    accent: "#e11d48",
  },
  {
    name: "Talento humano",
    area: "personas",
    description: "Nómina del personal bajo LOEP y Código del Trabajo.",
    features: ["Ficha del empleado y cargos", "Rol de pagos LOEP y Código del Trabajo", "Décimos, vacaciones y fondos de reserva", "Anticipos y descuentos"],
    icon: UsersIcon,
    accent: "#db2777",
  },
  {
    name: "SRI, SINAFIP y BDE",
    area: "cumplimiento",
    description: "Archivos y reportes que exigen los entes de control.",
    features: ["Anexo transaccional del SRI", "Archivos de carga para el MEF", "Archivos para el BDE", "Cuadre con la contabilidad"],
    icon: FileSpreadsheetIcon,
    accent: "#0891b2",
  },
];
