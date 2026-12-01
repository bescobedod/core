"use client";

import { useEffect, useState } from "react";
import {
  Layers,
  Plus,
  Search,
  Trash2,
  Loader2,
  AlertCircle,
  AlertTriangle,
  FolderPlus,
  Pencil,
  Check,
  X as XIcon,
  Package,
} from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  getGruposArticulosInsumos,
  crearGrupoArticulosInsumos,
  actualizarGrupoArticulosInsumos,
  buscarArticuloSapPorCodigo,
  asignarArticuloAGrupo,
  quitarArticuloDeGrupo,
} from "../api/GrupoArticulosInsumosApi";
import {
  GrupoArticulosInsumos,
  ArticuloSapBusqueda,
  EstadoArticuloSap,
} from "../types/GrupoArticulosInsumosModel";

const ESTADO_SAP_CFG: Record<Exclude<EstadoArticuloSap, null>, { label: string; chip: string; title: string }> = {
  ACTIVO: {
    label: "Activo",
    chip: "bg-green-50 text-green-700 border-green-200",
    title: "Se muestra en el catálogo de Pedidos de Insumos",
  },
  INACTIVO_SAP: {
    label: "Inactivo en SAP",
    chip: "bg-amber-50 text-amber-700 border-amber-200",
    title: "Congelado o no válido en SAP: no se muestra en el catálogo hasta que se reactive en SAP",
  },
  NO_EXISTE_SAP: {
    label: "No existe en SAP",
    chip: "bg-red-50 text-red-700 border-red-200",
    title: "El código ya no existe en SAP: no se muestra en el catálogo",
  },
};

function mensajeError(err: unknown, defecto: string) {
  return err instanceof Error ? err.message : defecto;
}

export function GruposArticulosInsumosView() {
  const [grupos, setGrupos] = useState<GrupoArticulosInsumos[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorGrupos, setErrorGrupos] = useState<string | null>(null);
  const [avisoSap, setAvisoSap] = useState<string | null>(null);
  const [grupoSeleccionadoId, setGrupoSeleccionadoId] = useState<number | null>(null);

  const [mostrarFormGrupo, setMostrarFormGrupo] = useState(false);
  const [nombreNuevoGrupo, setNombreNuevoGrupo] = useState("");
  const [creandoGrupo, setCreandoGrupo] = useState(false);
  const [errorCrearGrupo, setErrorCrearGrupo] = useState<string | null>(null);

  const [editandoNombre, setEditandoNombre] = useState(false);
  const [nombreEditado, setNombreEditado] = useState("");
  const [guardandoGrupo, setGuardandoGrupo] = useState(false);
  const [errorGrupo, setErrorGrupo] = useState<string | null>(null);

  const [codigoBusqueda, setCodigoBusqueda] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ArticuloSapBusqueda | null>(null);
  const [asignando, setAsignando] = useState(false);

  const [errorArticulos, setErrorArticulos] = useState<string | null>(null);
  const [codigoAQuitar, setCodigoAQuitar] = useState<string | null>(null);
  const [quitando, setQuitando] = useState(false);

  const cargarGrupos = (seleccionarId?: number) => {
    setCargando(true);
    setErrorGrupos(null);

    getGruposArticulosInsumos()
      .then(({ grupos: data, aviso_sap }) => {
        setGrupos(data);
        setAvisoSap(aviso_sap);
        setGrupoSeleccionadoId((actual) => {
          const id = seleccionarId ?? actual;
          if (id && data.some((g) => g.id === id)) return id;
          return data.length > 0 ? data[0].id : null;
        });
      })
      .catch((err) => setErrorGrupos(mensajeError(err, "Error al obtener los grupos")))
      .finally(() => setCargando(false));
  };

  useEffect(() => {
    cargarGrupos();
  }, []);

  const grupoActual = grupos.find((g) => g.id === grupoSeleccionadoId) || null;

  // Al cambiar de grupo se limpia todo lo que era del grupo anterior.
  useEffect(() => {
    setEditandoNombre(false);
    setErrorGrupo(null);
    setCodigoBusqueda("");
    setResultado(null);
    setErrorBusqueda(null);
    setErrorArticulos(null);
    setCodigoAQuitar(null);
  }, [grupoSeleccionadoId]);

  const handleCrearGrupo = async () => {
    const nombre = nombreNuevoGrupo.trim();
    if (!nombre) return;

    setCreandoGrupo(true);
    setErrorCrearGrupo(null);

    try {
      await crearGrupoArticulosInsumos(nombre);
      setNombreNuevoGrupo("");
      setMostrarFormGrupo(false);
      // El backend no devuelve el grupo con artículos: se recarga y se
      // selecciona por nombre.
      const { grupos: data, aviso_sap } = await getGruposArticulosInsumos();
      setGrupos(data);
      setAvisoSap(aviso_sap);
      const nuevo = data.find((g) => g.nombre.trim().toUpperCase() === nombre.toUpperCase());
      if (nuevo) setGrupoSeleccionadoId(nuevo.id);
    } catch (err) {
      setErrorCrearGrupo(mensajeError(err, "Error al crear el grupo"));
    } finally {
      setCreandoGrupo(false);
    }
  };

  const handleGuardarNombre = async () => {
    if (!grupoActual) return;
    const nombre = nombreEditado.trim();
    if (!nombre || nombre === grupoActual.nombre) {
      setEditandoNombre(false);
      return;
    }

    setGuardandoGrupo(true);
    setErrorGrupo(null);

    try {
      await actualizarGrupoArticulosInsumos(grupoActual.id, { nombre });
      setGrupos((prev) => prev.map((g) => (g.id === grupoActual.id ? { ...g, nombre } : g)));
      setEditandoNombre(false);
    } catch (err) {
      setErrorGrupo(mensajeError(err, "Error al renombrar el grupo"));
    } finally {
      setGuardandoGrupo(false);
    }
  };

  const handleToggleActivo = async () => {
    if (!grupoActual) return;
    const nuevoActivo = !grupoActual.activo;

    setGuardandoGrupo(true);
    setErrorGrupo(null);

    try {
      await actualizarGrupoArticulosInsumos(grupoActual.id, { activo: nuevoActivo });
      setGrupos((prev) => prev.map((g) => (g.id === grupoActual.id ? { ...g, activo: nuevoActivo } : g)));
    } catch (err) {
      setErrorGrupo(mensajeError(err, "Error al actualizar el grupo"));
    } finally {
      setGuardandoGrupo(false);
    }
  };

  const handleBuscar = async () => {
    const codigo = codigoBusqueda.trim();
    if (!codigo) return;

    setBuscando(true);
    setErrorBusqueda(null);
    setResultado(null);

    try {
      setResultado(await buscarArticuloSapPorCodigo(codigo));
    } catch (err) {
      setErrorBusqueda(mensajeError(err, "Error al buscar el artículo"));
    } finally {
      setBuscando(false);
    }
  };

  const handleAsignar = async () => {
    if (!grupoActual || !resultado) return;

    setAsignando(true);
    setErrorBusqueda(null);

    try {
      await asignarArticuloAGrupo(grupoActual.id, resultado.codigo_producto);
      setResultado(null);
      setCodigoBusqueda("");
      cargarGrupos(grupoActual.id);
    } catch (err) {
      setErrorBusqueda(mensajeError(err, "Error al asignar el artículo"));
    } finally {
      setAsignando(false);
    }
  };

  const handleQuitar = async (codigo: string) => {
    if (!grupoActual) return;

    setQuitando(true);
    setErrorArticulos(null);

    try {
      await quitarArticuloDeGrupo(grupoActual.id, codigo);
      setGrupos((prev) =>
        prev.map((g) =>
          g.id === grupoActual.id ? { ...g, articulos: g.articulos.filter((a) => a.codigo_producto !== codigo) } : g
        )
      );
      setCodigoAQuitar(null);
    } catch (err) {
      setErrorArticulos(mensajeError(err, "Error al quitar el artículo"));
    } finally {
      setQuitando(false);
    }
  };

  const yaEnEsteGrupo = !!resultado?.grupo_asignado && resultado.grupo_asignado.id === grupoActual?.id;
  const enOtroGrupo = !!resultado?.grupo_asignado && resultado.grupo_asignado.id !== grupoActual?.id;
  const puedeAsignar = !!resultado && resultado.activo_sap && !resultado.grupo_asignado;

  return (
    <div className="py-4 sm:py-6 lg:py-2 px-2 sm:px-4">
      <div className="mb-6 bg-gradient-to-r from-[#2183AE] to-[#1a6a8f] rounded-2xl shadow-lg p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm shrink-0">
            <Layers className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-white text-lg font-semibold leading-tight">Grupos de Artículos</h2>
            <p className="text-sm text-white/90 mt-0.5">
              Grupos adicionales que se muestran en el catálogo de Pedidos de Insumos, debajo de las categorías de SAP
            </p>
          </div>
        </div>
      </div>

      {avisoSap && (
        <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 flex items-start gap-2">
          <AlertTriangle size={15} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800">{avisoSap}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Columna izquierda: grupos */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-800">Grupos</h3>
            <Button size="sm" variant="submit" onClick={() => setMostrarFormGrupo((v) => !v)}>
              <FolderPlus size={14} className="mr-1" /> Nuevo
            </Button>
          </div>

          {mostrarFormGrupo && (
            <div className="mb-3 p-3 border border-gray-200 rounded-lg space-y-2 bg-gray-50">
              <Input
                placeholder="Nombre del grupo"
                value={nombreNuevoGrupo}
                maxLength={100}
                onChange={(e) => setNombreNuevoGrupo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCrearGrupo()}
                className="h-8 text-xs"
              />
              {errorCrearGrupo && (
                <p className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle size={12} /> {errorCrearGrupo}
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="submit"
                  onClick={handleCrearGrupo}
                  disabled={creandoGrupo || !nombreNuevoGrupo.trim()}
                >
                  {creandoGrupo ? <Loader2 size={12} className="animate-spin mr-1" /> : null}
                  Crear
                </Button>
                <Button size="sm" variant="cancel" onClick={() => setMostrarFormGrupo(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          {errorGrupos && (
            <p className="text-xs text-red-600 mb-2 flex items-center gap-1">
              <AlertCircle size={12} /> {errorGrupos}
            </p>
          )}

          {cargando && grupos.length === 0 ? (
            <div className="flex justify-center py-6">
              <Loader2 size={20} className="animate-spin text-[#2183AE]" />
            </div>
          ) : grupos.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-6">No hay grupos todavía. Crea el primero.</p>
          ) : (
            <div className="space-y-1.5">
              {grupos.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGrupoSeleccionadoId(g.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors ${
                    grupoSeleccionadoId === g.id ? "border-[#2183AE] bg-[#2183AE]/5" : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-sm truncate ${g.activo ? "text-gray-800" : "text-gray-400"}`}>{g.nombre}</p>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {!g.activo && (
                        <span className="text-[10px] text-gray-500 bg-gray-100 border border-gray-200 rounded-full px-2 py-0.5">
                          Inactivo
                        </span>
                      )}
                      <span className="text-[10px] text-gray-500 bg-white border border-gray-200 rounded-full px-2 py-0.5">
                        {g.articulos.length}
                      </span>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Columna derecha: artículos del grupo seleccionado */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          {!grupoActual ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Layers size={28} className="text-gray-300 mb-2" />
              <p className="text-sm text-gray-400">Selecciona o crea un grupo para asignarle artículos.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                {editandoNombre ? (
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Input
                      value={nombreEditado}
                      maxLength={100}
                      autoFocus
                      onChange={(e) => setNombreEditado(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleGuardarNombre();
                        if (e.key === "Escape") setEditandoNombre(false);
                      }}
                      className="h-8 text-sm"
                    />
                    <button
                      onClick={handleGuardarNombre}
                      disabled={guardandoGrupo}
                      className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg"
                      title="Guardar"
                    >
                      {guardandoGrupo ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                    </button>
                    <button
                      onClick={() => setEditandoNombre(false)}
                      className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg"
                      title="Cancelar"
                    >
                      <XIcon size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-sm font-medium text-gray-800 truncate">{grupoActual.nombre}</h3>
                    <button
                      onClick={() => {
                        setNombreEditado(grupoActual.nombre);
                        setEditandoNombre(true);
                      }}
                      className="p-1 text-gray-400 hover:text-[#2183AE] hover:bg-gray-100 rounded"
                      title="Renombrar"
                    >
                      <Pencil size={13} />
                    </button>
                  </div>
                )}
                <button
                  onClick={handleToggleActivo}
                  disabled={guardandoGrupo}
                  title={
                    grupoActual.activo
                      ? "Al desactivarlo deja de mostrarse en el catálogo"
                      : "Al activarlo vuelve a mostrarse en el catálogo"
                  }
                  className={`text-xs font-medium px-2.5 py-1 rounded-full border transition-colors shrink-0 w-fit ${
                    grupoActual.activo
                      ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                      : "bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {grupoActual.activo ? "Activo" : "Inactivo"}
                </button>
              </div>
              {!grupoActual.activo && (
                <p className="text-xs text-gray-400 mt-1">
                  Este grupo no se muestra en el catálogo. Sus artículos con prefijo de SAP (UL, UC…) aparecen en su
                  categoría de SAP.
                </p>
              )}
              {errorGrupo && (
                <p className="text-xs text-red-600 mt-2 flex items-center gap-1.5">
                  <AlertCircle size={13} className="shrink-0" /> {errorGrupo}
                </p>
              )}

              {/* Búsqueda por código en SAP */}
              <div className="mt-4 p-3 border border-gray-200 rounded-lg bg-gray-50">
                <p className="text-xs font-medium text-gray-700 mb-2">Agregar artículo por código de SAP</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    placeholder="Código exacto del artículo"
                    value={codigoBusqueda}
                    onChange={(e) => {
                      setCodigoBusqueda(e.target.value);
                      setResultado(null);
                      setErrorBusqueda(null);
                    }}
                    onKeyDown={(e) => e.key === "Enter" && handleBuscar()}
                    className="sm:flex-1 bg-white font-mono"
                  />
                  <Button variant="submit" onClick={handleBuscar} disabled={buscando || !codigoBusqueda.trim()}>
                    {buscando ? (
                      <Loader2 size={14} className="animate-spin mr-1.5" />
                    ) : (
                      <Search size={14} className="mr-1.5" />
                    )}
                    Buscar
                  </Button>
                </div>

                {errorBusqueda && (
                  <p className="text-xs text-red-600 mt-2 flex items-center gap-1.5">
                    <AlertCircle size={13} className="shrink-0" /> {errorBusqueda}
                  </p>
                )}

                {resultado && (
                  <div className="mt-3 bg-white border border-gray-200 rounded-lg p-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 break-words">{resultado.descripcion}</p>
                        <p className="text-xs text-gray-500 font-mono">{resultado.codigo_producto}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {resultado.grupo_sap ? `Grupo en SAP: ${resultado.grupo_sap}` : "Sin grupo en SAP"}
                          {resultado.unidad ? ` · Unidad: ${resultado.unidad}` : ""}
                        </p>
                      </div>
                      <Button
                        variant="submit"
                        size="sm"
                        onClick={handleAsignar}
                        disabled={!puedeAsignar || asignando}
                        className="shrink-0 w-full sm:w-auto"
                      >
                        {asignando ? (
                          <Loader2 size={14} className="animate-spin mr-1.5" />
                        ) : (
                          <Plus size={14} className="mr-1.5" />
                        )}
                        Asignar
                      </Button>
                    </div>
                    {!resultado.activo_sap && (
                      <p className="text-xs text-amber-700 mt-2 flex items-center gap-1.5">
                        <AlertTriangle size={13} className="shrink-0" /> Está inactivo o no es válido en SAP; no se
                        puede asignar.
                      </p>
                    )}
                    {yaEnEsteGrupo && (
                      <p className="text-xs text-gray-500 mt-2">Ya está en este grupo.</p>
                    )}
                    {enOtroGrupo && (
                      <p className="text-xs text-amber-700 mt-2 flex items-center gap-1.5">
                        <AlertTriangle size={13} className="shrink-0" /> Ya está asignado al grupo "
                        {resultado.grupo_asignado?.nombre}". Quítalo de ese grupo primero.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Artículos asignados */}
              <div className="mt-4">
                {errorArticulos && (
                  <p className="text-xs text-red-600 mb-3 flex items-center gap-1.5">
                    <AlertCircle size={13} className="shrink-0" /> {errorArticulos}
                  </p>
                )}

                {grupoActual.articulos.length === 0 ? (
                  <div className="flex flex-col items-center py-10 text-center">
                    <Package size={24} className="text-gray-300 mb-2" />
                    <p className="text-sm text-gray-400">Este grupo todavía no tiene artículos.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {grupoActual.articulos.map((a) => {
                      const cfg = a.estado_sap ? ESTADO_SAP_CFG[a.estado_sap] : null;
                      const confirmando = codigoAQuitar === a.codigo_producto;
                      return (
                        <div
                          key={a.codigo_producto}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm text-gray-800 break-words">{a.descripcion || a.codigo_producto}</p>
                            <p className="text-xs text-gray-400 font-mono">
                              {a.codigo_producto}
                              {a.grupo_sap ? <span className="font-sans"> · SAP: {a.grupo_sap}</span> : null}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {cfg && (
                              <span
                                title={cfg.title}
                                className={`text-xs font-medium px-2.5 py-1 rounded-full border ${cfg.chip}`}
                              >
                                {cfg.label}
                              </span>
                            )}
                            {confirmando ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="cancel"
                                  onClick={() => handleQuitar(a.codigo_producto)}
                                  disabled={quitando}
                                >
                                  {quitando ? <Loader2 size={12} className="animate-spin mr-1" /> : null}
                                  Quitar
                                </Button>
                                <button
                                  onClick={() => setCodigoAQuitar(null)}
                                  className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg"
                                  title="Cancelar"
                                >
                                  <XIcon size={14} />
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => setCodigoAQuitar(a.codigo_producto)}
                                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                title="Quitar del grupo"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
