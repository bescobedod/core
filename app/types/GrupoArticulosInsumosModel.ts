// ACTIVO: se muestra en el catálogo. INACTIVO_SAP: congelado o no válido en
// SAP (sigue asignado, reaparece si se reactiva). NO_EXISTE_SAP: el código ya
// no existe en SAP. null: no se pudo consultar SAP.
export type EstadoArticuloSap = "ACTIVO" | "INACTIVO_SAP" | "NO_EXISTE_SAP" | null;

export interface ArticuloGrupoInsumos {
  codigo_producto: string;
  descripcion: string | null;
  unidad: string | null;
  grupo_sap: string | null;
  estado_sap: EstadoArticuloSap;
  usuario_asigna: string | null;
  creado_en: string;
}

export interface GrupoArticulosInsumos {
  id: number;
  nombre: string;
  activo: boolean;
  usuario_crea: string | null;
  creado_en: string;
  articulos: ArticuloGrupoInsumos[];
}

export interface ArticuloSapBusqueda {
  codigo_producto: string;
  descripcion: string;
  unidad: string | null;
  grupo_sap: string | null;
  activo_sap: boolean;
  grupo_asignado: { id: number; nombre: string } | null;
}
