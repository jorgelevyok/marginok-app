import { useEffect, useId, useRef, useState } from "react";
import { CircleHelp, Menu, X } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Button,
  IconButton,
  Modal,
  Tooltip,
} from "../components/ui";
import { NAV_ITEMS, getNavItem } from "../config/navigation";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { cn } from "../lib/cn";
import { DemoToolsControl } from "../features/demo/DemoToolsControl";
import { Logo } from "./Logo";
import styles from "./AppLayout.module.css";

const DESKTOP_QUERY = "(min-width: 1024px)";

export function AppLayout() {
  const location = useLocation();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const navId = useId();
  const currentItem = getNavItem(location.pathname);
  const isMobileNavOpen = !isDesktop && mobileOpen;

  useEffect(() => {
    document.title = currentItem
      ? `${currentItem.label} · MargenOK`
      : "MargenOK";
  }, [currentItem]);

  useEffect(() => {
    if (!isMobileNavOpen) {
      return;
    }

    const sidebar = sidebarRef.current;
    sidebar?.querySelector<HTMLElement>("a, button")?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (event.key !== "Tab" || !sidebar) {
        return;
      }

      const focusable = Array.from(
        sidebar.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
      );
      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
        return;
      }

      if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [isMobileNavOpen]);

  const closeMobileNav = () => {
    setMobileOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#contenido">
        Saltar al contenido
      </a>

      {isMobileNavOpen ? (
        <button
          type="button"
          className={styles.overlay}
          aria-label="Cerrar menú"
          onClick={closeMobileNav}
        />
      ) : null}

      <aside
        ref={sidebarRef}
        id={navId}
        className={cn(styles.sidebar, isMobileNavOpen && styles.sidebarOpen)}
        inert={!isDesktop && !isMobileNavOpen ? true : undefined}
      >
        <div className={styles.sidebarInner}>
          <div className={styles.sidebarHeader}>
            <Logo onClick={() => setMobileOpen(false)} />
            {!isDesktop ? (
              <IconButton label="Cerrar menú" icon={X} onClick={closeMobileNav} />
            ) : null}
          </div>

          <nav className={styles.nav} aria-label="Principal">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(styles.navLink, isActive && styles.navLinkActive)
                  }
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className={styles.mainColumn}>
        <header className={styles.header}>
          <div className={styles.headerStart}>
            {!isDesktop ? (
              <Tooltip content="Abrir menú">
                <IconButton
                  ref={menuButtonRef}
                  label="Abrir menú"
                  icon={Menu}
                  aria-expanded={isMobileNavOpen}
                  aria-controls={navId}
                  onClick={() => setMobileOpen(true)}
                />
              </Tooltip>
            ) : null}
            <p className={styles.headerTitle}>
              {currentItem?.label ?? "MargenOK"}
            </p>
          </div>

          <div className={styles.headerEnd}>
            <DemoToolsControl />
            <IconButton
              label="Ayuda de navegación"
              icon={CircleHelp}
              onClick={() => setHelpOpen(true)}
            />
          </div>
        </header>

        <main id="contenido" className={styles.content} tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <Modal
        open={helpOpen}
        title="Cómo moverse en MargenOK"
        onClose={() => setHelpOpen(false)}
        footer={
          <Button variant="secondary" onClick={() => setHelpOpen(false)}>
            Entendido
          </Button>
        }
      >
        <div className={styles.help}>
          <p>
            MargenOK tiene tres pantallas. En escritorio, usá el menú de la
            izquierda para pasar de una a otra. En el celular, abrí ese menú
            con el botón de las tres líneas.
          </p>
          <ul className={styles.helpList}>
            <li>
              <strong>Resumen.</strong> Muestra el estado general del comercio:
              cuántos productos hay, el margen promedio, cuántos están por
              debajo del margen deseado y la ganancia bruta promedio. También
              lista los productos que conviene revisar.
            </li>
            <li>
              <strong>Productos.</strong> Es el catálogo. Podés buscar por
              nombre o SKU, filtrar, crear, editar o eliminar productos. En
              cada fila ves costo, precio de venta, margen actual, margen
              deseado y el precio sugerido para alcanzar el objetivo.
            </li>
            <li>
              <strong>Simulador.</strong> Elegí un producto y estimá qué pasa
              si aumenta el costo. Sirve para comparar el margen actual con el
              resultado simulado y el precio sugerido. Los cambios no se
              guardan hasta que confirmás y aplicás los nuevos valores. No es
              una predicción oficial de inflación.
            </li>
          </ul>
          <p>
            Los importes son valores unitarios de cada producto. No representan
            ventas ni la ganancia real del comercio.
          </p>
        </div>
      </Modal>
    </div>
  );
}
