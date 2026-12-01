export type TipoPedidoPos = 'POLLO' | 'INSUMOS';

export interface PedidoPosItem {
  id: string;
  codigo_producto: string;
  descripcion_producto: string;
  unidad_medida: string;
  fecha_requerida: string;
  cantidad_solicitada: string;
  cantidad_asignada: string;
  estado_linea: string;
  // Solo clientes de pollo artesano: unidades de SAP (bolsas) por unidad del pedido (lasaña: 4). Las tiendas no lo traen.
  unidades_sap?: number;
}

export interface PedidoPosTienda {
  pedido_id: string;
  codigo_tienda: string | null;
  nombre_tienda: string | null;
  codigo_empresa: string | null;
  codigo_bodega: string | null;
  numero_pedido: string;
  fecha_pedido: string;
  hora_pedido: string; 
  fecha_requerida: string;
  estado: string;
  sap_docentry: number | null;
  sap_docnum: number | null;
  sap_error: string | null;
  items: PedidoPosItem[];
  // Pollo: las tiendas no traen estos campos (se toman como TIENDA); los pedidos de clientes externos de pollo artesano
  // (CLIENTE) y los pedidos especiales (ESPECIAL, vendor PE AVICOLA) sí.
  origen?: "TIENDA" | "CLIENTE" | "ESPECIAL";
  // Solo pedidos especiales: el comentario que trae el pedido.
  comentario?: string | null;
  // Estado propio del pedido de cliente (CREADO, VALIDADO...); `estado` ya viene traducido al de las tiendas.
  estado_origen?: string;
  nombre_tienda_referencia?: string | null;
  direccion_entrega?: string | null;
  sin_stock?: boolean;
}

export interface PedidoPosRuta {
  ruta_id: string | null;
  nombre_ruta: string;
  camion_id: string | null;
  camion_placa: string | null;
  piloto_id: number | null;
  piloto_nombre: string | null;
  estado_general: string;
  sap_docnum: number | null;
  sap_docentry: number | null;
  tiendas: PedidoPosTienda[];
}

export interface PedidosPosResponse {
  success: boolean;
  tipo_pedido: TipoPedidoPos;
  fecha_requerida: string;
  rutas: PedidoPosRuta[];
}

// A partir de aquí: forma exclusiva de INSUMOS, que ahora fusiona los
// pedidos de Insumos y de Activo Fijo (misma bodega/base SAP) de una misma
// tienda en una sola tarjeta, con cada tipo como un sub-bloque aparte.
// POLLO no usa esto, sigue con PedidoPosTienda/PedidoPosRuta tal cual.
// Tipos que viajan en el flujo de insumos: el bloque "insumos" de la tarjeta
// trae INSUMOS o VERDURA; el de "activo_fijo" siempre ACTIVO_FIJO.
export type TipoPedidoFlujoInsumos = 'INSUMOS' | 'ACTIVO_FIJO' | 'VERDURA';

export interface PedidoPosDetallePedido {
  pedido_id: string;
  numero_pedido: string;
  tipo_pedido: TipoPedidoFlujoInsumos;
  fecha_pedido: string;
  hora_pedido: string;
  fecha_requerida: string;
  estado: string;
  sap_docentry: number | null;
  sap_docnum: number | null;
  sap_error: string | null;
  items: PedidoPosItem[];
}

export interface PedidoPosTiendaInsumos {
  codigo_tienda: string | null;
  nombre_tienda: string | null;
  codigo_empresa: string | null;
  codigo_bodega: string | null;
  insumos: PedidoPosDetallePedido | null;
  activo_fijo: PedidoPosDetallePedido | null;
}

export interface PedidoPosRutaInsumos {
  ruta_id: string | null;
  nombre_ruta: string;
  camion_id: string | null;
  camion_placa: string | null;
  piloto_id: number | null;
  piloto_nombre: string | null;
  estado_general: string;
  sap_docnum: number | null;
  sap_docentry: number | null;
  // true cuando todos los pedidos de la ruta son de verduras (rutas 13/14)
  es_verdura: boolean;
  tiendas: PedidoPosTiendaInsumos[];
}

export interface PedidosPosInsumosResponse {
  success: boolean;
  tipo_pedido: 'INSUMOS';
  fecha_requerida: string;
  rutas: PedidoPosRutaInsumos[];
}