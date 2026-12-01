export interface Product {
    id: string;
    name: string;
    unit: string;
    currentStock: number;
    salesUnit: string;
    cantidad?: number;
}

export interface SupplySAPCategory {
    id: string;
    name: string;
    products: Product[];
}

export interface ValidarPedidoResponse {
    nuevoPedido: boolean;
    id_pedido: string;
    header?: any;
    categorias: SupplySAPCategory[];
}

export interface ItemGroups {
    id: string;
    name: string;
}

export interface Item {
    ItemCode: string;
    ItemName: string;
    SalesUnit: string;
}

export interface ActivoFijoCategoria {
    id: string;
    name: string;
    items: Item[];
    // SAP: grupo de artículos de SAP (prefijos UL, UC...). CORE: grupo
    // creado en Core (Grupos de Artículos), se muestra debajo de los de SAP.
    origen?: "SAP" | "CORE";
}