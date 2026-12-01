"use client";

import { useEffect, useMemo, useState } from "react";
import { Warehouse, Plus, Trash2, Loader2, AlertCircle, User, Truck, UserX, Pencil, AlertTriangle } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { SelectBuscable } from "../ui/select-buscable";
import { getPilotos } from "../api/TrasporteApi";
import { getAllCamiones, crearCamion, actualizarCamion, CamionPayload } from "../api/CamionApi";
import {
  getAsignacionesSede,
  asignarPilotoSede,
  quitarPilotoSede,
  asignarCamionSede,
  quitarCamionSede,
  darDeBajaPiloto,
  PilotoSede,
  CamionSede,
} from "../api/SedeTransporteApi";
import { PilotoUsuario } from "../types/TransporteModel";
import { CamionModel } from "../types/CamionModel";
import { nombrePilotoTransporte } from "./transporteOpciones";

// Sedes de Pollo (misma lista fija que Usuarios de Muelle) más Insumos, que
// no es una bodega: agrupa los pilotos y camiones de las rutas de insumos.
const SEDES: { whs_code: string; nombre: string; detalle?: string }[] = [
  { whs_code: "RAS-002", nombre: "Central" },
  { whs_code: "RAS-003", nombre: "Zacapa" },
  { whs_code: "RAS-004", nombre: "Xela" },
  { whs_code: "INSUMOS", nombre: "Insumos", detalle: "Rutas de insumos" },
];

const ESTADOS_CAMION: { value: CamionModel["estado"]; label: string }[] = [
  { value: "ACTIVO", label: "Activo" },
  { value: "EN_MANTENIMIENTO", label: "En mantenimiento" },
  { value: "INACTIVO", label: "Inactivo" },
];

const ETIQUETA_ESTADO_CAMION: Record<string, string> = Object.fromEntries(ESTADOS_CAMION.map((e) => [e.value, e.label]));

interface PilotoParaBaja {
  piloto_id: number;
  nombre: string;
}

// Mantenimiento de a qué sede pertenece cada piloto y cada camión. En
// Pedidos de Pollo e Insumos, los dropdowns de transporte muestran primero
// los de la sede que se despacha y aparte los que no tienen sede.
export function SedeTransporteView() {
  const [sedeSeleccionada, setSedeSeleccionada] = useState(SEDES[0].whs_code);

  const [todosPilotos, setTodosPilotos] = useState<PilotoUsuario[]>([]);
  const [todosCamiones, setTodosCamiones] = useState<CamionModel[]>([]);

  const [pilotosSede, setPilotosSede] = useState<PilotoSede[]>([]);
  const [camionesSede, setCamionesSede] = useState<CamionSede[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pilotoParaAgregar, setPilotoParaAgregar] = useState("");
  const [camionParaAgregar, setCamionParaAgregar] = useState("");
  const [guardando, setGuardando] = useState(false);

  const [pilotoParaBaja, setPilotoParaBaja] = useState<PilotoParaBaja | null>(null);
  // undefined = modal cerrado; null = camión nuevo.
  const [camionEnEdicion, setCamionEnEdicion] = useState<CamionModel | null | undefined>(undefined);

  const cargarPilotos = () => getPilotos().then(setTodosPilotos).catch(() => setTodosPilotos([]));
  const cargarCamiones = () => getAllCamiones().then(setTodosCamiones).catch(() => setTodosCamiones([]));

  useEffect(() => {
    cargarPilotos();
    cargarCamiones();
  }, []);

  const cargarSede = (whsCode: string) => {
    setCargando(true);
    setError(null);

    getAsignacionesSede(whsCode)
      .then((data) => {
        setPilotosSede(data.pilotos);
        setCamionesSede(data.camiones);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Error al obtener la sede"))
      .finally(() => setCargando(false));
  };

  useEffect(() => {
    cargarSede(sedeSeleccionada);
    setPilotoParaAgregar("");
    setCamionParaAgregar("");
  }, [sedeSeleccionada]);

  const opcionesPilotos = useMemo(() => {
    const yaEnSede = new Set(pilotosSede.map((p) => String(p.piloto_id)));
    return [{
      opciones: todosPilotos
        .filter((p) => !yaEnSede.has(String(p.id_users)))
        .map((p) => ({ value: String(p.id_users), label: `${nombrePilotoTransporte(p) || p.codigo_user} (${p.codigo_user})` }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    }];
  }, [todosPilotos, pilotosSede]);

  const opcionesCamiones = useMemo(() => {
    const yaEnSede = new Set(camionesSede.map((c) => c.id_camion));
    return [{
      opciones: todosCamiones
        .filter((c) => !yaEnSede.has(c.id_camion))
        .map((c) => ({ value: c.id_camion, label: c.placa, detalle: [c.marca, c.linea].filter(Boolean).join(" ") || undefined }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    }];
  }, [todosCamiones, camionesSede]);

  const ejecutar = async (accion: () => Promise<void>, despues: () => void) => {
    setGuardando(true);
    setError(null);

    try {
      await accion();
      despues();
      cargarSede(sedeSeleccionada);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar el cambio");
    } finally {
      setGuardando(false);
    }
  };

  const abrirBajaDesdeSelector = () => {
    const piloto = todosPilotos.find((p) => String(p.id_users) === pilotoParaAgregar);
    if (piloto) setPilotoParaBaja({ piloto_id: piloto.id_users, nombre: nombrePilotoTransporte(piloto) || piloto.codigo_user });
  };

  const abrirEdicionCamion = (idCamion: string) => {
    const camion = todosCamiones.find((c) => c.id_camion === idCamion);
    if (camion) setCamionEnEdicion(camion);
  };

  const sede = SEDES.find((s) => s.whs_code === sedeSeleccionada);

  return (
    <div className="py-4 sm:py-6 lg:py-2 px-2 sm:px-4">
      <div className="mb-6 bg-gradient-to-r from-[#2183AE] to-[#1a6a8f] rounded-2xl shadow-lg p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm shrink-0">
            <Warehouse className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-white text-lg font-semibold leading-tight">Pilotos y Camiones por Sede</h2>
            <p className="text-sm text-white/90 mt-0.5">
              Define qué pilotos y qué camiones trabajan en cada sede de pollo y en las rutas de insumos. Un piloto o camión puede estar en varias.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-200 p-4 h-fit">
          <h3 className="text-sm font-medium text-gray-800 mb-3">Sedes</h3>
          <div className="space-y-1.5">
            {SEDES.map((s) => (
              <button
                key={s.whs_code}
                onClick={() => setSedeSeleccionada(s.whs_code)}
                className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors ${
                  sedeSeleccionada === s.whs_code ? "border-[#2183AE] bg-[#2183AE]/5" : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <p className="text-sm text-gray-800">{s.nombre}</p>
                <p className="text-xs text-gray-400">{s.detalle ?? s.whs_code}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          {error && (
            <p className="text-xs text-red-600 flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertCircle size={13} className="shrink-0" /> {error}
            </p>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Pilotos */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <h3 className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                <User size={15} className="text-gray-400" /> Pilotos de {sede?.nombre}
              </h3>
              <div className="flex flex-wrap sm:flex-nowrap gap-2 mt-3">
                <div className="flex-1 min-w-0 basis-full sm:basis-auto">
                  <SelectBuscable
                    grupos={opcionesPilotos}
                    value={pilotoParaAgregar}
                    onChange={setPilotoParaAgregar}
                    placeholder="Seleccionar piloto…"
                    placeholderBusqueda="Buscar por nombre o código…"
                    mensajeVacio="No hay pilotos con ese nombre"
                  />
                </div>
                <Button
                  size="sm"
                  variant="submit"
                  disabled={guardando || !pilotoParaAgregar}
                  onClick={() => ejecutar(
                    () => asignarPilotoSede(sedeSeleccionada, Number(pilotoParaAgregar)),
                    () => setPilotoParaAgregar("")
                  )}
                >
                  <Plus size={14} className="mr-1" /> Agregar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={guardando || !pilotoParaAgregar}
                  onClick={abrirBajaDesdeSelector}
                  title="El piloto seleccionado deja de ser piloto"
                >
                  <UserX size={14} className="mr-1" /> Ya no es piloto
                </Button>
              </div>

              {cargando ? (
                <div className="flex items-center justify-center gap-2 text-sm text-gray-400 py-8">
                  <Loader2 size={16} className="animate-spin" /> Cargando…
                </div>
              ) : pilotosSede.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">Ningún piloto asignado a esta sede.</p>
              ) : (
                <div className="divide-y divide-gray-100 mt-3">
                  {pilotosSede.map((p) => (
                    <div key={p.piloto_id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm text-gray-800 truncate">{p.nombre}</p>
                        {p.codigo_user && <p className="text-xs text-gray-400">{p.codigo_user}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setPilotoParaBaja({ piloto_id: p.piloto_id, nombre: p.nombre })}
                          disabled={guardando}
                          className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Ya no es piloto"
                        >
                          <UserX size={14} />
                        </button>
                        <button
                          onClick={() => ejecutar(() => quitarPilotoSede(sedeSeleccionada, p.piloto_id), () => {})}
                          disabled={guardando}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Quitar de la sede"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Camiones */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                  <Truck size={15} className="text-gray-400" /> Camiones de {sede?.nombre}
                </h3>
                <button
                  onClick={() => setCamionEnEdicion(null)}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#2183AE] hover:bg-[#2183AE]/10 rounded-lg transition-colors shrink-0"
                >
                  <Plus size={12} /> Nuevo camión
                </button>
              </div>
              <div className="flex flex-wrap sm:flex-nowrap gap-2 mt-3">
                <div className="flex-1 min-w-0 basis-full sm:basis-auto">
                  <SelectBuscable
                    grupos={opcionesCamiones}
                    value={camionParaAgregar}
                    onChange={setCamionParaAgregar}
                    placeholder="Seleccionar camión…"
                    placeholderBusqueda="Buscar placa…"
                    mensajeVacio="No hay camiones con esa placa"
                  />
                </div>
                <Button
                  size="sm"
                  variant="submit"
                  disabled={guardando || !camionParaAgregar}
                  onClick={() => ejecutar(
                    () => asignarCamionSede(sedeSeleccionada, camionParaAgregar),
                    () => setCamionParaAgregar("")
                  )}
                >
                  <Plus size={14} className="mr-1" /> Agregar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={guardando || !camionParaAgregar}
                  onClick={() => abrirEdicionCamion(camionParaAgregar)}
                  title="Editar el camión seleccionado"
                >
                  <Pencil size={14} className="mr-1" /> Editar
                </Button>
              </div>

              {cargando ? (
                <div className="flex items-center justify-center gap-2 text-sm text-gray-400 py-8">
                  <Loader2 size={16} className="animate-spin" /> Cargando…
                </div>
              ) : camionesSede.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">Ningún camión asignado a esta sede.</p>
              ) : (
                <div className="divide-y divide-gray-100 mt-3">
                  {camionesSede.map((c) => (
                    <div key={c.id_camion} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm text-gray-800 truncate">{c.placa}</p>
                        {(c.descripcion || c.estado) && (
                          <p className="text-xs text-gray-400 truncate">
                            {[c.descripcion, c.estado ? ETIQUETA_ESTADO_CAMION[c.estado] ?? c.estado : null].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => abrirEdicionCamion(c.id_camion)}
                          disabled={guardando || !todosCamiones.some((t) => t.id_camion === c.id_camion)}
                          className="p-1.5 text-gray-400 hover:text-[#2183AE] hover:bg-[#2183AE]/10 rounded-lg transition-colors disabled:opacity-50"
                          title="Editar camión"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => ejecutar(() => quitarCamionSede(sedeSeleccionada, c.id_camion), () => {})}
                          disabled={guardando}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Quitar de la sede"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <BajaPilotoModal
        piloto={pilotoParaBaja}
        onClose={() => setPilotoParaBaja(null)}
        onDadoDeBaja={() => {
          setPilotoParaAgregar("");
          cargarPilotos();
          cargarSede(sedeSeleccionada);
        }}
      />

      {camionEnEdicion !== undefined && (
        <CamionFormModal
          camion={camionEnEdicion}
          onClose={() => setCamionEnEdicion(undefined)}
          onGuardado={() => {
            cargarCamiones();
            cargarSede(sedeSeleccionada);
          }}
        />
      )}
    </div>
  );
}

// Confirmación para que un usuario deje de ser piloto (rol 3 en PioApp).
function BajaPilotoModal({ piloto, onClose, onDadoDeBaja }: {
  piloto: PilotoParaBaja | null;
  onClose: () => void;
  onDadoDeBaja: () => void;
}) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setGuardando(false);
    setError(null);
  }, [piloto?.piloto_id]);

  if (!piloto) return null;

  const cerrar = () => {
    if (!guardando) onClose();
  };

  const confirmar = async () => {
    setGuardando(true);
    setError(null);

    try {
      await darDeBajaPiloto(piloto.piloto_id);
      onDadoDeBaja();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al dar de baja al piloto");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open onOpenChange={(abierto) => { if (!abierto) cerrar(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserX size={18} className="text-amber-600" /> Ya no es piloto
          </DialogTitle>
          <DialogDescription className="text-gray-600">{piloto.nombre}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 text-sm text-gray-600">
          <p>
            Se le cambiará el rol en PioApp a <span className="font-medium text-gray-800">empleado</span> y se quitará de todas sus sedes.
            Ya no aparecerá en la lista de pilotos para asignar transporte.
          </p>
          <p className="text-xs text-gray-500">
            Los pedidos y rutas que ya despachó no cambian. Si tiene rutas por despachar o pedidos en tránsito, no se podrá hacer el cambio.
          </p>
          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-start gap-1.5">
              <AlertTriangle size={13} className="shrink-0 mt-0.5" /> {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="cancel" size="sm" onClick={cerrar} disabled={guardando}>Cancelar</Button>
          <Button variant="submit" size="sm" onClick={confirmar} disabled={guardando}>
            {guardando ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Crear (camion = null) o editar los datos generales de un camión.
function CamionFormModal({ camion, onClose, onGuardado }: {
  camion: CamionModel | null;
  onClose: () => void;
  onGuardado: () => void;
}) {
  const [placa, setPlaca] = useState(camion?.placa ?? "");
  const [marca, setMarca] = useState(camion?.marca ?? "");
  const [linea, setLinea] = useState(camion?.linea ?? "");
  const [modelo, setModelo] = useState(camion?.modelo ? String(camion.modelo) : "");
  const [color, setColor] = useState(camion?.color ?? "");
  const [estado, setEstado] = useState<CamionModel["estado"]>(camion?.estado ?? "ACTIVO");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const placaLimpia = placa.replace(/\s+/g, "").toUpperCase();
  const modeloValido = modelo.trim() === "" || /^\d{4}$/.test(modelo.trim());

  const cerrar = () => {
    if (!guardando) onClose();
  };

  const guardar = async () => {
    if (!placaLimpia || !modeloValido) return;

    const datos: CamionPayload = {
      placa: placaLimpia,
      marca: marca.trim() || null,
      linea: linea.trim() || null,
      modelo: modelo.trim() ? Number(modelo.trim()) : null,
      color: color.trim() || null,
      estado,
    };

    setGuardando(true);
    setError(null);

    try {
      if (camion) {
        await actualizarCamion(camion.id_camion, datos);
      } else {
        await crearCamion(datos);
      }
      onGuardado();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar el camión");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open onOpenChange={(abierto) => { if (!abierto) cerrar(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck size={18} className="text-[#2183AE]" /> {camion ? `Editar camión ${camion.placa}` : "Nuevo camión"}
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            {camion
              ? "Las rutas ya despachadas conservan la placa con la que salieron."
              : "Después de crearlo, agrégalo a la sede donde trabaja."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <Label htmlFor="camion-placa" className="text-xs text-gray-700 mb-1.5 block">Placa *</Label>
            <Input id="camion-placa" value={placa} onChange={(e) => setPlaca(e.target.value)} maxLength={20} placeholder="C123ABC" />
          </div>
          <div>
            <Label htmlFor="camion-marca" className="text-xs text-gray-700 mb-1.5 block">Marca</Label>
            <Input id="camion-marca" value={marca} onChange={(e) => setMarca(e.target.value)} maxLength={100} />
          </div>
          <div>
            <Label htmlFor="camion-linea" className="text-xs text-gray-700 mb-1.5 block">Línea</Label>
            <Input id="camion-linea" value={linea} onChange={(e) => setLinea(e.target.value)} maxLength={100} />
          </div>
          <div>
            <Label htmlFor="camion-modelo" className="text-xs text-gray-700 mb-1.5 block">Modelo (año)</Label>
            <Input id="camion-modelo" inputMode="numeric" value={modelo} onChange={(e) => setModelo(e.target.value)} maxLength={4} />
            {!modeloValido && <p className="text-xs text-red-600 mt-1">Escribe el año con 4 dígitos.</p>}
          </div>
          <div>
            <Label htmlFor="camion-color" className="text-xs text-gray-700 mb-1.5 block">Color</Label>
            <Input id="camion-color" value={color} onChange={(e) => setColor(e.target.value)} maxLength={50} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="camion-estado" className="text-xs text-gray-700 mb-1.5 block">Estado</Label>
            <select
              id="camion-estado"
              value={estado}
              onChange={(e) => setEstado(e.target.value as CamionModel["estado"])}
              className="w-full h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#2183AE]/30"
            >
              {ESTADOS_CAMION.map((e) => (
                <option key={e.value} value={e.value}>{e.label}</option>
              ))}
            </select>
          </div>
        </div>
        {error && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-start gap-1.5">
            <AlertTriangle size={13} className="shrink-0 mt-0.5" /> {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="cancel" size="sm" onClick={cerrar} disabled={guardando}>Cancelar</Button>
          <Button variant="submit" size="sm" onClick={guardar} disabled={guardando || !placaLimpia || !modeloValido}>
            {guardando ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
