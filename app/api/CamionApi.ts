import { InspeccionesResponse, CamionModel } from "../types/CamionModel";
import { authFetch } from "../utils/auth-fetch";

export async function getInspecciones(
    placa?: string,
    nombre_conductor?: string,
    inicio?: string,
    fin?: string,
    page: number = 1,
    limit: number = 20
): Promise<InspeccionesResponse> {
    const query = new URLSearchParams();

    if (nombre_conductor) query.append('nombre_conductor', nombre_conductor);
    if (placa) query.append('placa', placa);
    if (inicio) query.append('inicio', inicio);
    if (fin) query.append('fin', fin);

    query.append('page',  String(page));
    query.append('limit', String(limit));

    const response = await authFetch(`/camion/getInspecciones?${query.toString()}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
    });

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        let details: any;

        try {
            details = JSON.parse(text);
        } catch {}

        console.error('Error al obtener las inspecciones de camiones:', details || text);
        
        return {
            data: [],
            pagination: {
                total:       0,
                totalPages:  0,
                currentPage: page,
                pageSize:    limit,
                hasNextPage: false,
                hasPrevPage: false
            }
        };
    }

    return response.json();
}

export async function getAllCamiones(): Promise<CamionModel[]> {
    const response = await authFetch(`/camion/getAllCamiones`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
    });

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        let details: any;

        try {
            details = JSON.parse(text);
        } catch {}

        console.error('Error al obtener los camiones:', details || text);
        return [];
    }

    return response.json();
}

// Datos generales que se pueden crear/editar desde Core (el kilometraje y lo
// demás lo siguen manejando las inspecciones).
export interface CamionPayload {
    placa: string;
    marca: string | null;
    linea: string | null;
    modelo: number | null;
    color: string | null;
    estado: CamionModel['estado'];
}

async function guardarCamion(ruta: string, body: Record<string, unknown>, mensaje: string): Promise<CamionModel> {
    const response = await authFetch(`/camion/${ruta}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || data.details || mensaje);
    }

    return data.camion as CamionModel;
}

export const crearCamion = (datos: CamionPayload) =>
    guardarCamion('crearCamion', { ...datos }, 'Error al crear el camión');

export const actualizarCamion = (idCamion: string, datos: CamionPayload) =>
    guardarCamion('actualizarCamion', { id_camion: idCamion, ...datos }, 'Error al actualizar el camión');