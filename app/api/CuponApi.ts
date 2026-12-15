import { AprobadorModel, CuponesPagina, CuponInternoPayload, CuponUpdatePayload, SolicitudCuponResponse, TipoConsulta } from '../types/CuponesModel';
import { authFetch } from '../utils/auth-fetch';



async function leerRespuesta<T>(res: Response, accion: string): Promise<T> {
    const data = await res.json().catch(() => null);

    if (!res.ok) {
        throw new Error(data?.message ?? `Error ${res.status} al ${accion}`);
    }

    return data as T;
}

export async function getAprobador(
    signal?: AbortSignal
): Promise<AprobadorModel> {
    const res = await authFetch(`/cupones/aprobador`);
    if (!res.ok) throw new Error(`Error ${res.status} al consultar el aprobador`);
    const data = await res.json();
    return data;
}


export async function solicitarCupon(
    solicitud: CuponInternoPayload,
    signal?: AbortSignal
): Promise<SolicitudCuponResponse> {
    const res = await authFetch(`/cupones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(solicitud),
        signal,
    });

    return leerRespuesta<SolicitudCuponResponse>(res, "solicitar el cupón");
}

export async function updateCupon(
    solicitud: CuponUpdatePayload,
    signal?: AbortSignal
): Promise<SolicitudCuponResponse> {
    const res = await authFetch(`/cupones/${solicitud.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(solicitud),
        signal,
    });

    return leerRespuesta<SolicitudCuponResponse>(res, "solicitar el cupón");
}

export async function getAreaCupon(
    signal?: AbortSignal
): Promise<string> {
    const res = await authFetch("/cupones/area", { signal });
    const json = await res.json().catch(() => null);

    if (!res.ok) {
        throw new Error(json?.message ?? `Error ${res.status} al consultar el área`);
    }

    return json.area;
}



export interface FiltrosCupon {
    serie?: string;
    numero?: string;
    verificador?: string;
    desde?: string;
    hasta?: string;
}



export async function consultarCupones(
    page = 1,
    signal?: AbortSignal,
    filtros?: FiltrosCupon,
    tipoConsulta: TipoConsulta = "general"
): Promise<CuponesPagina> {

    const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        tipoConsulta
    });

    Object.entries(filtros ?? {}).forEach(([key, value]) => {
        if (value?.trim()) {
            const backendKey = key === "numero" ? "numero" : key;
            params.append(backendKey, value.trim());
        }
    });

    const res = await authFetch(
        `/cupones/all?${params.toString()}`,
        { signal }
    );

    const json = await res.json().catch(() => null);

    if (!res.ok) {
        return {       
            total: 0,
            page: 1,
            totalPages: 0,
            data: []
        };
    }

    return json;
}

export async function getCupones(
    page = 1,
    signal?: AbortSignal,
    filtros?: FiltrosCupon
): Promise<CuponesPagina> {
    return consultarCupones(page, signal, filtros, "general");
}

export async function getCuponesPorSolicitante(
    page = 1,
    signal?: AbortSignal,
    filtros?: FiltrosCupon
): Promise<CuponesPagina> {
    return consultarCupones(page, signal, filtros, "solicitante");
}

export async function getCuponesPorAprobar(
    page = 1,
    signal?: AbortSignal,
    filtros?: FiltrosCupon
): Promise<CuponesPagina> {
    return consultarCupones(page, signal, filtros, "aprobador");
}


export async function getHistorialCupon(id:string) {
    
    const res = await authFetch(`/cupones/${id}/historial`);

    const result = await res.json();

    if (!res.ok || !result.success) {
        throw new Error(result.message || 'Error al consultar el historial');
    }

    return result.data;
}
