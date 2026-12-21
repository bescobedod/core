"use client";

import { Home, PanelLeftClose, PanelLeftOpen, RefreshCw } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { VIEW_MAP, VISTA_PADRE, getMenuIcon } from "./navegacion";
import type { ModulosState } from "./useModulos";

interface SidebarMenuProps {
  currentView: string;
  onNavigate: (view: any) => void;
  modulosState: ModulosState;
  colapsado?: boolean;
  onToggleColapsado?: () => void;
  onNavegado?: () => void;
}

export function SidebarMenu({
  currentView,
  onNavigate,
  modulosState,
  colapsado = false,
  onToggleColapsado,
  onNavegado,
}: SidebarMenuProps) {
  const { modulos, cargando, error, recargar: cargarMenus } = modulosState;

  const vistaActiva = VISTA_PADRE[currentView] ?? currentView;

  const ir = (view: string) => {
    onNavigate(view);
    onNavegado?.();
  };

  const textoClase = `whitespace-nowrap transition-opacity ${
    colapsado ? "opacity-0 duration-150" : "opacity-100 duration-200 delay-100"
  }`;

  const item = (key: string | number, view: string, label: string, Icon: LucideIcon) => {
    const activo = vistaActiva === view;
    return (
      <li key={key}>
        <button
          type="button"
          onClick={() => ir(view)}
          aria-current={activo ? "page" : undefined}
          title={colapsado ? label : undefined}
          className={`group relative w-full flex items-center gap-3 pl-5 pr-3 py-2.5 rounded-xl text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2183AE] ${
            activo
              ? "bg-[#2183AE]/15 text-gray-900 font-normal"
              : "text-gray-700 font-normal hover:bg-gray-100"
          }`}
        >
          {activo && (
            <span aria-hidden="true" className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#2183AE]" />
          )}
          <Icon
            className={`w-4 h-4 shrink-0 transition-colors ${
              activo ? "text-[#16607f]" : "text-gray-500 group-hover:text-[#16607f]"
            }`}
          />
          <span className={`truncate text-left ${textoClase}`}>{label}</span>
        </button>
      </li>
    );
  };

  const etiqueta = (texto: string) => (
    <div className="relative h-10 px-5 flex items-end pb-2">
      <p className={`text-[11px] font-semibold uppercase tracking-wider text-gray-500 ${textoClase}`}>
        {texto}
      </p>
      <span
        aria-hidden="true"
        className={`absolute left-3 w-8 bottom-3.5 h-px bg-gray-200 transition-opacity duration-200 ${
          colapsado ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Encabezado: "Menú" a la izquierda, alineado con los iconos; el botón va anclado al borde
          derecho, así al comprimir viaja con el borde y queda centrado en la columna de iconos */}
      <div className="relative flex items-center h-16 pl-8 pr-14 bg-gray-50 border-b border-gray-200">
        <h2 className={`text-gray-900 font-semibold leading-tight ${textoClase}`}>
          Menú
        </h2>
        {onToggleColapsado && (
          <button
            type="button"
            onClick={onToggleColapsado}
            aria-label={colapsado ? "Expandir menú" : "Comprimir menú"}
            aria-expanded={!colapsado}
            title={colapsado ? "Expandir menú" : "Comprimir menú"}
            className={`absolute top-1/2 -translate-y-1/2 transition-[right,color,background-color] duration-300 ease-in-out ${
              colapsado ? "right-[calc(50%-1rem)]" : "right-6"
            } p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-200/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2183AE]`}
          >
            {colapsado ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
        )}
      </div>
      {/* Comprimido, la barra de scroll se oculta (se sigue pudiendo desplazar) para no descentrar los iconos */}
      <nav
        className={`flex-1 overflow-y-auto overflow-x-hidden p-3 ${
          colapsado ? "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "[scrollbar-width:thin]"
        }`}
        aria-label="Navegación principal"
      >
        <ul className="space-y-1">{item("home", "home", "Inicio", Home)}</ul>

        {etiqueta("Módulos")}

        {cargando ? (
          <ul className="space-y-1" aria-busy="true" aria-label="Cargando módulos">
            {Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 pl-5 pr-3 py-2.5 animate-pulse">
                <span className="w-4 h-4 shrink-0 rounded bg-gray-200" />
                <span className={`h-3 w-32 rounded bg-gray-100 ${textoClase}`} />
              </li>
            ))}
          </ul>
        ) : error ? (
          <button
            type="button"
            onClick={cargarMenus}
            title="Reintentar cargar módulos"
            className="w-full flex items-center gap-3 pl-5 pr-3 py-2.5 rounded-xl text-sm font-normal text-red-600 hover:bg-red-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span className={textoClase}>Reintentar</span>
          </button>
        ) : modulos.length === 0 ? (
          <p className={`pl-5 pr-3 py-2 text-sm text-gray-500 ${textoClase}`}>No tienes módulos asignados.</p>
        ) : (
          <ul className="space-y-1">
            {modulos.map(m => item(m.id_menu, VIEW_MAP[m.nombre_menu], m.nombre, getMenuIcon(m.icono)))}
          </ul>
        )}
      </nav>
    </div>
  );
}
