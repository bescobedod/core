import { useState, useEffect, useMemo } from "react";
import { Input } from "@/app/ui/input";
import { SelectBuscable } from "@/app/ui/select-buscable";
import { getEmpresasActivas } from "@/app/api/EmpresaApi";
import { solicitarCupon } from "@/app/api/CuponApi";
import { EmpresaModel } from "@/app/types/EmpresaModel";
import AlertModal from "../../alerts/AlertModal";
import { getAprobador } from "@/app/api/CuponApi";
import { ModalAprobador } from "../CuponModal";
import { CuponInternoPayload } from "@/app/types/CuponesModel";

export type CampoCupon =
  | "empresa"
  | "nombreEmpleado"
  | "motivo"
  | "serie"
  | "fechaInicio"
  | "fechaFin"
  | "documento"
  | "portador"
  | "cantidad"
  | "monto"
  | "montoTotal"
  | "email_solicitante"
  | "email_aprobador";


interface CuponBaseFormProps {
  tipo: string;
  serieDefault?: string;
  campos: CampoCupon[];
  montoMax?: number;
  nombreReadOnly?: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const emailValido = (v: string) => EMAIL_REGEX.test(v.trim());

const today = new Date();
const numberOfDaysToAdd = 3;
const date = today.setDate(today.getDate() + numberOfDaysToAdd);
const defaultValue = new Date(date).toISOString().split('T')[0]


export default function CuponBaseForm({
  tipo,
  serieDefault = "",
  campos,
  montoMax = 20000,
  nombreReadOnly = false,
}: CuponBaseFormProps) {
  const [empresas, setEmpresas] = useState<EmpresaModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [solicitud, setSolicitud] = useState<CuponInternoPayload | null>(null);
  const [empresaId, setEmpresaId] = useState("");
  const [nombreEmpleado, setNombreEmpleado] = useState("");
  const [motivo, setMotivo] = useState("");
  const [monto, setMonto] = useState("0");
  const [fechaInicio, setFechaInicio] = useState(defaultValue);
  const [fechaFin, setFechaFin] = useState(defaultValue);
  const [cantidad, setCantidad] = useState("1");
  const [emailSolicitante, setEmailSolicitante] = useState("");
  const [emailAprobador, setEmailAprobador] = useState("");
  const [tipoc, setTipoc] = useState(tipo);
  const [serie, setSerie] = useState(serieDefault);
  const [documento, setDocumento] = useState("Verificar DPI");
  const [portador, setPortador] = useState("Al Portador");
  const [messageModal, setMessageModal] = useState<{
    title: string; message: string; type: "success" | "error";
  } | null>(null);


  const ver = (c: CampoCupon) => campos.includes(c);

  useEffect(() => {
    if (ver("nombreEmpleado")) setNombreEmpleado(localStorage.getItem("nombre") ?? "");
  }, []);

  const montoTotal = useMemo(() => {
    const total = Number(cantidad || 0) * Number(monto || 0);
    return Number.isFinite(total) ? total : 0;
  }, [cantidad, monto]);

  // Solo carga empresas si el campo se muestra
  useEffect(() => {
    if (!ver("empresa")) { setLoading(false); return; }
    let activo = true;
    (async () => {
      try {
        const data = await getEmpresasActivas();
        if (activo) setEmpresas(data);
      } catch {
        if (activo) setError("No se pudieron cargar las empresas");
      } finally {
        if (activo) setLoading(false);
      }
    })();
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    if (!ver("email_solicitante") && !ver("email_aprobador")) return;
    let activo = true;
    (async () => {
      try {
        const aprobador = await getAprobador(controller.signal);
        if (!activo) return;
        setEmailAprobador(aprobador.mail_jefe ?? "");
        setEmailSolicitante(aprobador.mail_solicitante ?? "");
      } catch {
        if (activo) setError("No se pudo cargar la información del aprobador");
      }
    })();
    return () => { activo = false; };
  }, []);

  const grupos = useMemo(
    () => [{ opciones: empresas.map((e) => ({ value: String(e.id), label: e.nombre })) }],
    [empresas]
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (ver("empresa") && !empresaId) return setError("Selecciona una empresa");
    if (ver("nombreEmpleado") && !nombreEmpleado.trim()) return setError("Ingresa el nombre del empleado");
    if (ver("motivo") && !motivo.trim()) return setError("Ingresa el motivo del vale");
    if (ver("serie")) {
      if (!serie.trim()) return setError("Ingresa la serie");
      if (/^\d/.test(serie.trim())) return setError("La serie no puede iniciar con un número");
      if (/ñ/i.test(serie.normalize("NFC"))) return setError("La serie no puede contener la letra Ñ");
    
  }
  if (ver("documento") && !documento.trim()) return setError("Ingresa el documento");
  if (ver("portador") && !portador.trim()) return setError("Ingresa el portador");
  if (ver("monto") && !(Number(monto) > 0)) return setError("El monto debe ser mayor a 0");
  if (ver("cantidad") && (!Number.isInteger(Number(cantidad)) || Number(cantidad) < 1))
    return setError("La cantidad debe ser un entero mayor a 0");
  if (ver("fechaInicio") && !fechaInicio) return setError("Selecciona la fecha inicial");
  if (ver("fechaFin") && !fechaFin) return setError("Selecciona la fecha final");
  if (ver("fechaInicio") && ver("fechaFin") && fechaFin < fechaInicio)
    return setError("La fecha final no puede ser anterior a la inicial");
  if (ver("email_solicitante")) {
    //if (!emailSolicitante.trim()) return setError("Ingresa el correo de notificación de la solicitud");
    if (!emailValido(emailSolicitante) && emailAprobador.trim()) return setError("El correo de notificación de la solicitud no es válido");
  }
  if (ver("email_aprobador")) {
    //if (!emailAprobador.trim()) return setError("Ingresa el correo del jefe inmediato");
    if (!emailValido(emailAprobador) && emailAprobador.trim()) return setError("El correo del jefe inmediato no es válido");
  }

  const cant = ver("cantidad") ? Number(cantidad) : 1;
  const mont = Number(monto);

  setSolicitud({
    tipo: tipo.toUpperCase(),
    serie: ver("serie") ? serie.trim() : serieDefault,
    empresaId,
    nombreEmpleado: nombreEmpleado.trim(),
    motivo: motivo.trim(),
    documento: documento.trim(),
    portador: portador.trim(),
    monto: mont,
    cantidad: cant,
    fecha_inicio: fechaInicio,
    fecha_vencimiento: fechaFin,
    email_solicitante: emailSolicitante.trim(),
    email_aprobador: emailAprobador.trim()
  });
};
const handleConfirmar = async () => {
  if (!solicitud) return;
  const data = await solicitarCupon(solicitud);
  setSolicitud(null);
  setMessageModal(
    data.success
      ? { type: "success", title: "Éxito", message: "Cupón solicitado correctamente." }
      : { type: "error", title: "Error", message: "No se pudo solicitar el cupón." }
  );
};

const labelClass = "block mb-1 text-sm font-medium text-gray-700";
const editableInputClass =
  "bg-white border border-gray-300 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20 transition";

const readOnlyInputClass =
  "bg-gray-100 border border-gray-200 text-gray-500 cursor-not-allowed";

return (
  <>
    <AlertModal
      open={messageModal !== null}
      title={messageModal?.title ?? ""}
      message={messageModal?.message ?? ""}
      type={messageModal?.type ?? "success"}
      onClose={() => setMessageModal(null)}
    />

    <form onSubmit={handleSubmit} noValidate>
      <div className="flex flex-col gap-4 pb-4">

      

        {ver("serie") && (
          <label className="min-w-0">
            <span className={labelClass}>Serie</span>
            <Input
              type="text"
              value={serie}
              maxLength={10}
              onChange={(e) => setSerie(e.target.value.toUpperCase().trimEnd())}
              className="bg-white border-[#2183AE]/50 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20"
            />
          </label>
        )}

        {ver("empresa") && (
          <div className="min-w-0">
            <span className={labelClass}>Empresa</span>
            <SelectBuscable
              grupos={grupos}
              value={empresaId}
              onChange={setEmpresaId}
              disabled={loading}
              placeholder={loading ? "Cargando empresas…" : "Seleccionar empresa…"}
              placeholderBusqueda="Buscar empresa…"
              mensajeVacio="No hay empresas con ese nombre"
            />
          </div>
        )}

        {ver("nombreEmpleado") && (
          <label className="min-w-0">
            <div className="flex justify-between items-center">
              <span className={labelClass}>Nombre del empleado</span>
              {nombreReadOnly && (
                <span className="text-xs text-gray-400">🔒 Solo lectura</span>
              )}
            </div>
            <Input
              type="text"
              value={nombreEmpleado}
              onChange={(e) => setNombreEmpleado(e.target.value)}
              readOnly={nombreReadOnly}
              className={
                nombreReadOnly
                  ? "bg-gray-100 border-gray-200 text-gray-500 cursor-not-allowed"
                  : "bg-white border-[#2183AE]/50 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20"
              }
            />
          </label>
        )}

        {ver("motivo") && (
          <label className="min-w-0">
            <span className={labelClass}>
              {tipo === "DONACION" ? "Concepto de la donación" : "Motivo del vale"}
            </span>
            <Input
              type="text"
              value={motivo}
              maxLength={100}
              id="motivo"
              onChange={(e) => setMotivo(e.target.value)}
              className="bg-white border-[#2183AE]/50 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20"
            />
          </label>
        )}

        {ver("monto") && (
          <label className="min-w-0">
            <span className={labelClass}>Monto del vale</span>
            <Input
              type="number"
              min="1.00"
              step="0.5"
              value={monto}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "" || Number(v) <= montoMax) setMonto(v);
              }}
              className="bg-white border-[#2183AE]/50 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20"
            />
          </label>
        )}

        {ver("cantidad") && (
          <label className="min-w-0">
            <span className={labelClass}>Cantidad de vales</span>
            <Input
              type="number"
              min="1"
              step="1"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              className="bg-white border-[#2183AE]/50 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20"
            />
          </label>
        )}

        {ver("montoTotal") && (
          <label className="min-w-0">
            <div className="flex justify-between items-center">
              <span className={labelClass}>Monto total</span>
              <span className="text-xs text-gray-400">🔒 Calculado automáticamente</span>
            </div>
            <Input
              type="text"
              value={montoTotal.toFixed(2)}
              readOnly
              className="bg-gray-100 border-gray-200 text-gray-600 cursor-not-allowed font-medium"
            />
          </label>
        )}

        {ver("fechaInicio") && (
          <label className="min-w-0">
            <span className={labelClass}>Fecha inicial</span>
            <Input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="bg-white border-[#2183AE]/50 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20"
            />
          </label>
        )}

        {ver("fechaFin") && (
          <label className="min-w-0">
            <span className={labelClass}>Fecha final</span>
            <Input
              type="date"
              min={fechaInicio}
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="bg-white border-[#2183AE]/50 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20"
            />
          </label>
        )}

        {ver("documento") && (
          <label className="min-w-0">
            <span className={labelClass}>Documento</span>
            <Input
              type="text"
              value={documento}
              onChange={(e) => setDocumento(e.target.value)}
              className="bg-white border-[#2183AE]/50 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20"
            />
          </label>
        )}

        {ver("portador") && (
          <label className="min-w-0">
            <span className={labelClass}>Portador</span>
            <Input
              type="text"
              value={portador}
              onChange={(e) => setPortador(e.target.value)}
              className="bg-white border-[#2183AE]/50 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20"
            />
          </label>
        )}

        {ver("email_solicitante") && (
          <label className="min-w-0">
            <span className={labelClass}>
              {(tipoc === "EXTERNO" || tipoc === "DONACION")
                ? "Correo llegada cupón"
                : "Correo notificación status cupón"}
            </span>
            <Input
              type="email"
              value={emailSolicitante}
              maxLength={60}
              onChange={(e) => setEmailSolicitante(e.target.value)}
              className="bg-white border-[#2183AE]/50 focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20"
            />
          </label>
        )}

        {ver("email_aprobador") && (
          <label className="min-w-0">
            <div className="flex justify-between items-center">
              <span className={labelClass}>Correo notificación Jefe Inmediato</span>
              <span className="text-xs text-gray-400">🔒 Solo lectura</span>
            </div>
            <Input
              type="email"
              value={emailAprobador}
              maxLength={60}
              readOnly
              className="bg-gray-100 border-gray-200 text-gray-500 cursor-not-allowed"
            />
          </label>
        )}

      </div>

      {error && (
        <p role="alert" className="pb-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-2 pt-4 border-t border-gray-200">
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#2183AE] text-white hover:bg-[#1a6a8f] disabled:opacity-50"
        >
          {(tipoc === "EXTERNO" || tipoc === "DONACION")
            ? "Creación de cupón"
            : "Solicitud de cupón"}
        </button>
      </div>
    </form>

    {solicitud && (
      <ModalAprobador
        monto={monto}
        cantidad={cantidad}
        tipo={tipo}
        onConfirmar={handleConfirmar}
        onCerrar={() => setSolicitud(null)}
      />
    )}
  </>
);

}