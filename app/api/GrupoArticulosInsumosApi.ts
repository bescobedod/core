import { authFetch } from '../utils/auth-fetch';
import { GrupoArticulosInsumos, ArticuloSapBusqueda } from '../types/GrupoArticulosInsumosModel';

async function leerError(response: Response, mensajeDefecto: string): Promise<never> {
  const errorData = await response.json().catch(() => ({}));
  throw new Error(errorData.error || errorData.details || mensajeDefecto);
}

export async function getGruposArticulosInsumos(): Promise<{ grupos: GrupoArticulosInsumos[]; aviso_sap: string | null }> {
  const response = await authFetch(`/gruposArticulosInsumos/getGrupos`);
  if (!response.ok) return leerError(response, "Error al obtener los grupos de artículos");
  const data = await response.json();
  return { grupos: data.grupos, aviso_sap: data.aviso_sap };
}

export async function crearGrupoArticulosInsumos(nombre: string): Promise<void> {
  const response = await authFetch(`/gruposArticulosInsumos/crearGrupo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nombre }),
  });
  if (!response.ok) return leerError(response, "Error al crear el grupo");
}

export async function actualizarGrupoArticulosInsumos(
  id: number,
  cambios: { nombre?: string; activo?: boolean }
): Promise<void> {
  const response = await authFetch(`/gruposArticulosInsumos/actualizarGrupo/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cambios),
  });
  if (!response.ok) return leerError(response, "Error al actualizar el grupo");
}

export async function buscarArticuloSapPorCodigo(codigo: string): Promise<ArticuloSapBusqueda> {
  const params = new URLSearchParams({ codigo });
  const response = await authFetch(`/gruposArticulosInsumos/buscarArticuloSap?${params.toString()}`);
  if (!response.ok) return leerError(response, "Error al buscar el artículo en SAP");
  const data = await response.json();
  return data.articulo;
}

export async function asignarArticuloAGrupo(grupoId: number, codigo_producto: string): Promise<void> {
  const response = await authFetch(`/gruposArticulosInsumos/${grupoId}/articulos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ codigo_producto }),
  });
  if (!response.ok) return leerError(response, "Error al asignar el artículo");
}

export async function quitarArticuloDeGrupo(grupoId: number, codigo: string): Promise<void> {
  const response = await authFetch(
    `/gruposArticulosInsumos/${grupoId}/articulos/${encodeURIComponent(codigo)}`,
    { method: 'DELETE' }
  );
  if (!response.ok) return leerError(response, "Error al quitar el artículo del grupo");
}
