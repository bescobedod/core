import { PedidoPosRuta, PedidoPosTienda } from "../types/PedidoPosModel";
import { ComparativoStockItem } from "../types/StockModel";
import { getPedidosPos, getComparativoStockPollo, enviarTransferenciaPollo } from "./PedidoPosApi";
import { guardarAsignacionCantidades } from "./AsignacionApi";
import { asignarTransporte, trasladarPiloto } from "./TrasporteApi";
import {
  ClienteRutaArtesano,
  enviarRutaArtesano,
  getComparativoRutaArtesano,
  getPedidosRutaArtesano,
  guardarAsignacionRutaArtesano,
  sincronizarPilotoRutaArtesano,
} from "./PedidoArtesanoRutaApi";
import { getComparativoRutaEspecial, getPedidosRutaEspecial, guardarAsignacionRutaEspecial } from "./PedidoEspecialApi";

// Pedidos de Pollo con clientes externos (pollo artesano) y pedidos especiales (vendor PE AVICOLA) junto a las tiendas.
// Cada origen usa sus propios servicios y aquí se combinan. Si la ruta no tiene clientes ni especiales, todo se comporta
// exactamente como antes (solo tiendas). El envío a SAP es un solo documento con todo (lo arma el backend).

export const esCliente = (t: PedidoPosTienda) => t.origen === "CLIENTE";
export const esEspecial = (t: PedidoPosTienda) => t.origen === "ESPECIAL";
// Pedido de tienda normal (ni cliente ni especial).
export const esTienda = (t: PedidoPosTienda) => !esCliente(t) && !esEspecial(t);

// Un cliente se puede validar y cargar mientras esté creado o validado (no en tránsito ni entregado).
export const clientePendiente = (t: PedidoPosTienda) => esCliente(t) && ["CREADO", "VALIDADO"].includes(t.estado_origen || "");

// Un especial se puede asignar mientras no se haya enviado a SAP (como las tiendas).
export const especialPendiente = (t: PedidoPosTienda) => esEspecial(t) && ["RECIBIDO", "VALIDADO", "ERROR_ENVIO_SAP"].includes(t.estado);

// Los nombres de SAP vienen en mayúsculas; se muestran como los de las tiendas: primera letra de cada palabra en mayúscula.
function formatoNombre(texto: string | null | undefined): string {
  return (texto ?? "").toLowerCase().replace(/(^|[\s(/-])(\p{L})/gu, (_, sep: string, letra: string) => sep + letra.toUpperCase());
}

function clienteComoTienda(c: ClienteRutaArtesano): PedidoPosTienda {
  // Con el estado de las tiendas: creado = recibido; validado sin stock se muestra aparte.
  const estado = c.sin_stock ? "SIN_STOCK" : c.estado === "CREADO" ? "RECIBIDO" : c.estado;

  return {
    ...c,
    origen: "CLIENTE",
    estado_origen: c.estado,
    estado,
    nombre_tienda: c.cliente_nombre,
    nombre_tienda_referencia: c.nombre_tienda_referencia ?? null,
    items: c.items.map((i) => ({ ...i, descripcion_producto: formatoNombre(i.descripcion_producto) })),
  };
}

// Estado de la ruta con tiendas, clientes y especiales. Los clientes sin stock no cuentan: se rechazan o se reprograman aparte.
// Si parte ya salió y parte sigue validada (el envío se cortó a la mitad), la ruta sigue como validada para poder terminarlo.
function estadoGeneral(tiendas: PedidoPosTienda[]): string {
  const estados = [...new Set(tiendas.filter((t) => t.estado !== "SIN_STOCK").map((t) => t.estado))];

  if (estados.length === 0) return "SIN_STOCK";
  if (estados.length === 1) return estados[0];
  if (estados.includes("VALIDADO") && estados.every((e) => e === "VALIDADO" || e === "EN_TRANSITO")) return "VALIDADO";

  return "MIXTO";
}

export interface RutaIntegrada {
  ruta: PedidoPosRuta | null;
  // Si los pedidos de clientes o los especiales no se pudieron cargar, el resto se muestra igual y esto avisa del problema.
  avisoClientes: string | null;
}

// Resultado de una consulta que puede fallar sin tumbar la vista.
async function opcional<T>(promesa: Promise<T>, mensaje: string): Promise<{ data: T | null; error: string | null }> {
  try {
    return { data: await promesa, error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : mensaje };
  }
}

export async function getPedidosPolloIntegrado(rutaId: string, fecha: string): Promise<RutaIntegrada> {
  const [tiendas, clientes, especiales] = await Promise.all([
    getPedidosPos("POLLO", { ruta_id: rutaId, fecha_requerida: fecha }),
    opcional(getPedidosRutaArtesano(rutaId, fecha), "Error al obtener los pedidos de clientes"),
    opcional(getPedidosRutaEspecial(rutaId, fecha), "Error al obtener los pedidos especiales"),
  ]);

  const rutaTienda = tiendas.rutas[0] || null;
  const rutaCliente = clientes.data?.rutas[0] || null;
  const rutaEspecial = especiales.data || null;

  const avisos = [
    clientes.error ? `No se pudieron cargar los pedidos de clientes externos: ${clientes.error}` : null,
    especiales.error ? `No se pudieron cargar los pedidos especiales: ${especiales.error}` : null,
  ].filter(Boolean);
  const avisoClientes = avisos.length > 0 ? avisos.join(" · ") : null;

  // Sin clientes ni especiales: exactamente lo de siempre.
  if (!rutaCliente && !rutaEspecial) return { ruta: rutaTienda, avisoClientes };

  const todas: PedidoPosTienda[] = [
    ...(rutaTienda?.tiendas || []).map((t) => ({ ...t, origen: "TIENDA" as const })),
    ...(rutaEspecial?.tiendas || []).map((t) => ({ ...t, origen: "ESPECIAL" as const })),
    ...(rutaCliente?.tiendas || []).map(clienteComoTienda),
  ];

  const otra = rutaEspecial ?? rutaCliente!;
  const base: PedidoPosRuta = rutaTienda ?? {
    ruta_id: otra.ruta_id,
    nombre_ruta: otra.nombre_ruta,
    camion_id: otra.camion_id,
    camion_placa: otra.camion_placa,
    piloto_id: otra.piloto_id,
    piloto_nombre: otra.piloto_nombre,
    estado_general: "",
    sap_docnum: null,
    sap_docentry: null,
    tiendas: [],
  };

  return {
    ruta: {
      ...base,
      camion_id: base.camion_id ?? rutaEspecial?.camion_id ?? rutaCliente?.camion_id ?? null,
      camion_placa: base.camion_placa ?? rutaEspecial?.camion_placa ?? rutaCliente?.camion_placa ?? null,
      piloto_id: base.piloto_id ?? rutaEspecial?.piloto_id ?? rutaCliente?.piloto_id ?? null,
      piloto_nombre: base.piloto_nombre ?? rutaEspecial?.piloto_nombre ?? rutaCliente?.piloto_nombre ?? null,
      sap_docnum: base.sap_docnum ?? rutaEspecial?.sap_docnum ?? rutaCliente?.sap_docnum ?? null,
      sap_docentry: base.sap_docentry ?? rutaEspecial?.sap_docentry ?? rutaCliente?.sap_docentry ?? null,
      estado_general: estadoGeneral(todas),
      tiendas: todas,
    },
    avisoClientes,
  };
}

// Suma al comparativo lo pedido por otro origen que ya viene en bolsas (las tiendas y los especiales).
function sumarEnBolsas(resultado: ComparativoStockItem[], items: ComparativoStockItem[]) {
  for (const item of items) {
    const existente = item.codigo_producto ? resultado.find((r) => r.codigo_producto === item.codigo_producto) : undefined;

    if (existente) {
      existente.cantidad_solicitada_total += item.cantidad_solicitada_total;
      existente.diferencia = existente.stock_disponible - existente.cantidad_solicitada_total;
    } else {
      resultado.push({ ...item });
    }
  }
}

// Stock contra lo pedido por tiendas, especiales y clientes juntos, todo en unidades de SAP (bolsas).
export async function getComparativoIntegrado(fecha: string, rutaId: string, ruta: PedidoPosRuta | null): Promise<ComparativoStockItem[]> {
  const hayTiendas = !ruta || ruta.tiendas.some(esTienda);
  const hayClientes = !!ruta && ruta.tiendas.some(clientePendiente);
  const hayEspeciales = !!ruta && ruta.tiendas.some(especialPendiente);

  // Sin clientes ni especiales por asignar: el comparativo de siempre.
  if (!hayClientes && !hayEspeciales) return (await getComparativoStockPollo(fecha, rutaId)).comparativo;

  const [tiendas, especiales, clientes] = await Promise.all([
    hayTiendas ? getComparativoStockPollo(fecha, rutaId).then((r) => r.comparativo) : Promise.resolve([] as ComparativoStockItem[]),
    hayEspeciales ? getComparativoRutaEspecial(rutaId, fecha) : Promise.resolve([] as ComparativoStockItem[]),
    hayClientes ? getComparativoRutaArtesano(fecha, rutaId).then((r) => r.comparativo) : Promise.resolve([] as ComparativoStockItem[]),
  ]);

  const resultado: ComparativoStockItem[] = tiendas.map((t) => ({ ...t }));

  sumarEnBolsas(resultado, especiales);

  for (const c of clientes) {
    const codigo = c.codigo_producto as string;
    const factor = c.unidades_sap || 1;
    const pedido = c.cantidad_solicitada_total * factor;
    const existente = resultado.find((r) => r.codigo_producto === codigo);

    if (existente) {
      existente.cantidad_solicitada_total += pedido;
      existente.diferencia = existente.stock_disponible - existente.cantidad_solicitada_total;
    } else {
      const stock = c.stock_bolsas ?? c.stock_disponible;

      resultado.push({ ...c, descripcion_producto: formatoNombre(c.descripcion_producto), cantidad_solicitada_total: pedido, stock_disponible: stock, diferencia: stock - pedido });
    }
  }

  return resultado;
}

export interface AsignacionIntegrada {
  detalle_id: string;
  cantidad_asignada: number;
  ajustado_manual: boolean;
}

// Guarda lo asignado, cada origen en su servicio: tiendas, especiales y clientes (los clientes pasan a validados).
export async function guardarAsignacionIntegrada(rutaId: string, fecha: string, ruta: PedidoPosRuta, asignaciones: AsignacionIntegrada[]): Promise<void> {
  const idsClientes = new Set(ruta.tiendas.filter(esCliente).flatMap((t) => t.items.map((i) => i.id)));
  const idsEspeciales = new Set(ruta.tiendas.filter(esEspecial).flatMap((t) => t.items.map((i) => i.id)));
  const deTiendas = asignaciones.filter((a) => !idsClientes.has(a.detalle_id) && !idsEspeciales.has(a.detalle_id));
  const deEspeciales = asignaciones.filter((a) => idsEspeciales.has(a.detalle_id));
  const deClientes = asignaciones.filter((a) => idsClientes.has(a.detalle_id));
  const guardados: string[] = [];

  const guardar = async (etiqueta: string, accion: () => Promise<unknown>) => {
    try {
      await accion();
      guardados.push(etiqueta);
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : `Error al guardar la asignación de ${etiqueta}`;

      throw new Error(guardados.length > 0 ? `Se guardó la asignación de ${guardados.join(" y ")}, pero la de ${etiqueta} no: ${mensaje}` : mensaje);
    }
  };

  if (deTiendas.length > 0) await guardar("las tiendas", () => guardarAsignacionCantidades({ fecha, asignaciones: deTiendas }));
  if (deEspeciales.length > 0) await guardar("los pedidos especiales", () => guardarAsignacionRutaEspecial(rutaId, fecha, deEspeciales));
  if (deClientes.length > 0) await guardar("los clientes", () => guardarAsignacionRutaArtesano(rutaId, fecha, deClientes));
}

// Envía a SAP en un solo documento: tiendas, especiales y clientes. Con clientes validados, su servicio envía en la misma
// transferencia las tiendas y los especiales pendientes; sin clientes, el envío de tiendas (que también lleva los especiales).
export async function enviarPolloIntegrado(rutaId: string, fecha: string, ruta: PedidoPosRuta | null): Promise<number> {
  const clientesValidados = !!ruta && ruta.tiendas.some((t) => esCliente(t) && t.estado === "VALIDADO");

  if (clientesValidados) return (await enviarRutaArtesano(rutaId, fecha)).sap_docnum;

  return (await enviarTransferenciaPollo(rutaId, fecha)).sap_docnum;
}

// "Trasladar Envío": cambia piloto y camión de la ruta en tránsito (tiendas y especiales comparten el transporte de la ruta)
// y deja el piloto nuevo también en los pedidos de clientes.
export async function trasladarPilotoIntegrado(
  payload: { ruta_id: string; fecha: string; camion_id: string; piloto_id: number },
  ruta: PedidoPosRuta | null
): Promise<void> {
  const hayTiendas = !ruta || ruta.tiendas.some(esTienda);
  const hayClientes = !!ruta && ruta.tiendas.some(esCliente);

  // Se revisa primero que ningún cliente haya confirmado su entrega, para no dejar el cambio a medias.
  if (hayClientes) await sincronizarPilotoRutaArtesano(payload.ruta_id, payload.fecha, true);

  if (hayTiendas) await trasladarPiloto(payload);
  else await asignarTransporte(payload);

  if (hayClientes) await sincronizarPilotoRutaArtesano(payload.ruta_id, payload.fecha);
}
