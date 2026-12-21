"use client";

import { useCallback, useEffect, useState } from "react";
import { getAllMenus } from "./api/MenuApi";
import type { MenuModel } from "./types/MenuModel";
import { VIEW_MAP } from "./navegacion";

export interface ModulosState {
  modulos: MenuModel[];
  cargando: boolean;
  error: string | null;
  recargar: () => void;
}

// Módulos del rol del usuario. Se consulta una sola vez, cuando la sesión
// queda validada; HomeView y el menú lateral comparten este resultado.
// `getAllMenus` ya filtra en el backend por el rol del token y por tipo WEB.
export function useModulos(sesionValidada: boolean): ModulosState {
  const [modulos, setModulos] = useState<MenuModel[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!sesionValidada) return;
    let cancelado = false;

    getAllMenus()
      .then((menus) => {
        if (cancelado) return;
        // Solo módulos visibles y con una vista conocida (los demás no llevarían a ningún lado),
        // en orden alfabético, igual en HomeView y en el menú lateral.
        // Inicio ya está fijo en el menú: no se muestra como módulo.
        setModulos(
          menus
            .filter(m => m.visible && VIEW_MAP[m.nombre_menu ?? ""] && VIEW_MAP[m.nombre_menu ?? ""] !== "home")
            .sort((a, b) => (a.nombre ?? "").trim().localeCompare((b.nombre ?? "").trim(), "es", { sensitivity: "base", numeric: true }))
        );
      })
      .catch((err: unknown) => {
        if (cancelado) return;
        setError(err instanceof Error && err.message ? err.message : "No se pudieron cargar los módulos");
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [sesionValidada, intento]);

  const recargar = useCallback(() => {
    setCargando(true);
    setError(null);
    setIntento((i) => i + 1);
  }, []);

  return { modulos, cargando, error, recargar };
}
