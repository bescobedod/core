"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { format } from "date-fns";
import { Check, Eye, EyeOff, Loader2, X } from "lucide-react";
import { olvidePassword } from "../api/LoginApi";
import { Button } from "../ui/button";

// Mismas reglas que backend/services/passwordPolicy.js: si cambian allá, cambiarlas aquí.
// El servidor siempre vuelve a validar todo.
const PASSWORD_MAX_LENGTH = 72;

const REQUISITOS_PASSWORD = [
  { texto: "Al menos 8 caracteres", cumple: (p: string) => p.length >= 8 },
  { texto: "Al menos un número", cumple: (p: string) => /\d/.test(p) },
  { texto: "Sin espacios al inicio o al final", cumple: (p: string) => p.length > 0 && p === p.trim() },
];

function validarPassword(password: string): string | null {
  if (!password) return "La contraseña es obligatoria";
  if (password !== password.trim()) return "La contraseña no puede tener espacios al inicio ni al final";
  if (password.length > PASSWORD_MAX_LENGTH) return `La contraseña no puede tener más de ${PASSWORD_MAX_LENGTH} caracteres`;
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password)) {
    return "La contraseña debe tener al menos 8 caracteres, con al menos una letra y un número";
  }
  return null;
}

const inputClassName =
  "w-full h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-800 placeholder:text-gray-400 outline-none transition-colors focus:border-[#2183AE] focus:ring-2 focus:ring-[#2183AE]/20 disabled:opacity-60";

function Campo({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-xs font-semibold text-gray-700">
        {label} <span className="text-red-500">*</span>
      </label>
      {children}
    </div>
  );
}

interface CampoPasswordProps {
  id: string;
  value: string;
  onChange: (valor: string) => void;
  visible: boolean;
  onToggle: () => void;
  disabled: boolean;
}

function CampoPassword({ id, value, onChange, visible, onToggle, disabled }: CampoPasswordProps) {
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={PASSWORD_MAX_LENGTH}
        autoComplete="new-password"
        required
        disabled={disabled}
        className={`${inputClassName} pr-11`}
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute inset-y-0 right-0 flex items-center px-3.5 text-gray-500 hover:text-gray-800"
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        tabIndex={-1}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

interface OlvidePasswordModalProps {
  open: boolean;
  onClose: () => void;
  // Recibe el código ya limpio para llenarlo en el login.
  onActualizado: (codigo: string) => void;
}

export function OlvidePasswordModal({ open, onClose, onActualizado }: OlvidePasswordModalProps) {
  const [codigo, setCodigo] = useState("");
  const [dpi, setDpi] = useState("");
  const [fechaNacimiento, setFechaNacimiento] = useState("");
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [verPassword, setVerPassword] = useState(false);
  const [verConfirmacion, setVerConfirmacion] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada vez que se abre, empieza limpio.
  useEffect(() => {
    if (open) {
      setCodigo("");
      setDpi("");
      setFechaNacimiento("");
      setPassword("");
      setConfirmacion("");
      setVerPassword(false);
      setVerConfirmacion(false);
      setError(null);
    }
  }, [open]);

  const hoy = format(new Date(), "yyyy-MM-dd");

  function cerrar() {
    if (!enviando) onClose();
  }

  function validarFormulario(codigoLimpio: string, dpiLimpio: string): string | null {
    if (!codigoLimpio || !dpiLimpio || !fechaNacimiento || !password || !confirmacion) {
      return "Todos los campos son obligatorios";
    }
    if (!/^[a-zA-Z]{2}\d+$/.test(codigoLimpio)) return "El código de empleado no es válido (ej. AL1234)";
    if (!/^\d{13}$/.test(dpiLimpio)) return "El DPI debe tener exactamente 13 dígitos";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaNacimiento)) return "La fecha de nacimiento no es válida";
    if (fechaNacimiento > hoy) return "La fecha de nacimiento no puede ser futura";
    const errorPassword = validarPassword(password);
    if (errorPassword) return errorPassword;
    if (password !== confirmacion) return "Las contraseñas no coinciden";
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;

    const codigoLimpio = codigo.replace(/\s+/g, "");
    const dpiLimpio = dpi.replace(/[\s-]+/g, "");

    const errorValidacion = validarFormulario(codigoLimpio, dpiLimpio);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    try {
      setEnviando(true);
      setError(null);
      await olvidePassword(codigoLimpio, dpiLimpio, fechaNacimiento, password);
      onActualizado(codigoLimpio);
    } catch (err: any) {
      setError(err.message || "Error al restablecer la contraseña");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(abierto) => { if (!abierto) cerrar(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
        <DialogPrimitive.Content
          // Igual que el resto de modales del sistema: no se cierra al hacer clic afuera ni con Escape.
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
          className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl bg-white shadow-2xl duration-200"
        >
          <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
            {/* Encabezado */}
            <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
              <div>
                <DialogPrimitive.Title className="text-lg font-bold text-gray-900">
                  Recuperar contraseña
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-1 text-sm text-gray-600">
                  Confirma tus datos para crear una nueva contraseña
                </DialogPrimitive.Description>
              </div>
              <button
                type="button"
                onClick={cerrar}
                disabled={enviando}
                className="rounded-full p-1 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            {/* Cuerpo */}
            <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-5">
              <Campo id="olvide-codigo" label="Código de empleado">
                <input
                  id="olvide-codigo"
                  type="text"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  placeholder="Ej. AL1234"
                  maxLength={20}
                  autoComplete="username"
                  required
                  disabled={enviando}
                  className={inputClassName}
                />
              </Campo>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Campo id="olvide-dpi" label="DPI">
                  <input
                    id="olvide-dpi"
                    type="text"
                    inputMode="numeric"
                    value={dpi}
                    onChange={(e) => setDpi(e.target.value)}
                    placeholder="13 dígitos"
                    maxLength={17}
                    autoComplete="off"
                    required
                    disabled={enviando}
                    className={inputClassName}
                  />
                </Campo>
                <Campo id="olvide-fecha" label="Fecha de nacimiento">
                  <input
                    id="olvide-fecha"
                    type="date"
                    value={fechaNacimiento}
                    onChange={(e) => setFechaNacimiento(e.target.value)}
                    max={hoy}
                    required
                    disabled={enviando}
                    className={inputClassName}
                  />
                </Campo>
              </div>

              <hr className="border-gray-100" />

              <Campo id="olvide-password" label="Nueva contraseña">
                <CampoPassword
                  id="olvide-password"
                  value={password}
                  onChange={setPassword}
                  visible={verPassword}
                  onToggle={() => setVerPassword((v) => !v)}
                  disabled={enviando}
                />
                <ul className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                  {REQUISITOS_PASSWORD.map((req) => {
                    const ok = req.cumple(password);
                    return (
                      <li
                        key={req.texto}
                        className={`flex items-center gap-1.5 text-xs transition-colors ${ok ? "text-green-600" : "text-gray-500"}`}
                      >
                        <Check size={13} className={ok ? "text-green-600" : "text-gray-300"} />
                        {req.texto}
                      </li>
                    );
                  })}
                </ul>
              </Campo>

              <Campo id="olvide-confirmacion" label="Confirmar contraseña">
                <CampoPassword
                  id="olvide-confirmacion"
                  value={confirmacion}
                  onChange={setConfirmacion}
                  visible={verConfirmacion}
                  onToggle={() => setVerConfirmacion((v) => !v)}
                  disabled={enviando}
                />
              </Campo>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-center text-sm text-red-600">
                  {error}
                </div>
              )}
            </div>

            {/* Pie */}
            <div className="flex justify-end gap-3 px-6 py-3.5">
              <Button
                type="button"
                onClick={cerrar}
                disabled={enviando}
                className="h-10 px-4 text-sm font-semibold transition-colors disabled:opacity-60"
                variant="cancel"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={enviando}
                className="flex h-10 items-center gap-2 px-4 text-sm font-semibold disabled:opacity-60"
                variant="submit"
              >
                {enviando && <Loader2 size={14} className="animate-spin" />}
                {enviando ? "Guardando..." : "Cambiar contraseña"}
              </Button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
