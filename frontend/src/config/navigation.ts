import { Calculator, LayoutDashboard, Package } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  to: "/dashboard" | "/products" | "/simulator";
  label: string;
  description: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    to: "/dashboard",
    label: "Resumen",
    description: "Indicadores generales del comercio.",
    icon: LayoutDashboard,
  },
  {
    to: "/products",
    label: "Productos",
    description: "Costos, precios de venta y márgenes.",
    icon: Package,
  },
  {
    to: "/simulator",
    label: "Simulador",
    description: "Impacto de aumentos de costos por inflación.",
    icon: Calculator,
  },
];

export function getNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => item.to === pathname);
}
