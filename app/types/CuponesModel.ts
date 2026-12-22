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
    empresa: string;
    contador_canje: number;

};

export type HistorialCupon = {
    id: number;
    cupon_id: number;
    usuario_id: string;
    accion: 'CREACION' | 'MODIFICACION' | 'APROBACION' | 'RECHAZO' | 'CANJEO' | 'ANULACION' | 'ELIMINACION';
    observacion: string | null;
    datos_anteriores: Record<string, unknown> | null;
    datos_nuevos: Record<string, unknown> | null;
    ip_usuario: string | null;
    origen_accion: string | null;
    fecha_accion: string;
    usuario?: {
        codigo_user: string;
    };
};

//Actualizar estatus cupon

export type CuponUpdatePayload = {
    id: string,
    status: string,
};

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

export type TipoConsulta = "general" | "solicitante" | "aprobador";