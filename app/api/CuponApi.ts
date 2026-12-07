import { authFetch } from '../utils/auth-fetch';

export interface AprobadorModel {
    nombre: string;
    mail_jefe: string;
    mail_solicitante: string;
}

export type CuponInternoPayload = {
    tipo: string,
    serie: string,
    empresaId: string;
    nombreEmpleado: string;
    motivo: string;
    documento: string;
    portador: string;
    monto: number;
    fecha_inicio: string | Date;
    fecha_vencimiento: string | Date;
    cantidad: number;
    email_solicitante: string;
    email_aprobador: string;


};

export type SolicitudCuponResponse = {
    message: string;
    success: boolean;
};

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
    console.log(data)
    return data;
}


export async function solicitarCupon(
    solicitud: CuponInternoPayload,
    signal?: AbortSignal
): Promise<SolicitudCuponResponse> {
    console.log(solicitud)
    const res = await authFetch(`/cupones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(solicitud),
        signal,
    });

    return leerRespuesta<SolicitudCuponResponse>(res, "solicitar el cupón");
}

export type CuponesPagina = {
    data: Cupon[];
    total: number;
    page: number;
    totalPages: number;
};

export type CuponUsuario = {
    codigo_user: string;
    first_name: string;
    second_name: string;
    first_last_name: string | null;
    second_last_name: string;
    email: string;
};

export type Cupon = {
    id: string;
    tipo: string;
    serie: string;
    numero: string;
    verificador: string | null;
    motivo: string,
    monto: number | string;
    fecha_inicio: string | Date;
    fecha_vencimiento: string | Date;
    fecha_canjeo: string | Date;
    solicitante: string;
    aprobador: string;
    status: string;
    usuarioS?: CuponUsuario | null;
    usuarioA?: CuponUsuario | null;
    documento: string;
    portador: string;
    propio: boolean;
};


//Actualizar estatus cupon

export type CuponUpdatePayload = {
    id: string,
    status: string,
};


export async function updateCupon(
    solicitud: CuponUpdatePayload,
    signal?: AbortSignal
): Promise<SolicitudCuponResponse> {
    console.log(solicitud)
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

export type TipoConsulta = "general" | "solicitante" | "aprobador";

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
            const backendKey = key === "numero" ? "id" : key;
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