import { Cupon } from "@/app/types/CuponesModel";


type Usuario = { first_name?: string; second_last_name?: string };

export const nombreCompleto = (u?: Usuario | null) =>
  `${u?.first_name ?? ""} ${u?.second_last_name ?? ""}`.trim();

export type Vista = "aprobador" | "consulta" | string;

export function getReglasCupon(cupon: Cupon, vista: Vista) {
  const esInterno  = cupon.tipo === "INTERNO";
  const esPropio   = cupon.propio === true;
  const pendiente  = cupon.status === "PENDIENTE";
  const aprobado   = cupon.status === "APROBADO";
  const finalizado = cupon.status === "CANJEADO" || cupon.status === "DENEGADO";

  return {
    mostrarAprobador:     esInterno,
    puedeDescargarYVerQr: aprobado && esPropio,
    puedeAprobarODenegar: vista === "aprobador" && pendiente,
    puedeSeleccionar:     (vista === "consulta" || esPropio) && (pendiente || aprobado),
    puedeRestaurar:       finalizado,
  };
}