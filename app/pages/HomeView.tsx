"use client";

import { AlertCircle, Inbox, RefreshCw, Search, SearchX, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import logo from "@/assets/img/imagen (4).png";
import { updateUser } from "../api/UserApi";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { VIEW_MAP, getMenuIcon } from "../navegacion";
import type { ModulosState } from "../useModulos";

// Paleta del sistema (ver Header y botón `submit`).
// Acento #2183AE · acento oscuro #1a6a8f · secundario (logo) #3A5976 · fondo #1e213d.

const GRID_STYLE: CSSProperties = {
  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 20rem), 1fr))",
};

// El skeleton se muestra al menos este tiempo para que no parpadee.
const SKELETON_MINIMO_MS = 450;

const PUBLIC_EMAIL_DOMAINS = [
  "gmail.com",
  "outlook.com",
  "outlook.es",
  "hotmail.com",
  "yahoo.com",
  "live.com",
  "icloud.com",
  "msn.com"
];

/** Correo con formato válido y que no sea de un proveedor público. */
function isCorporateEmail(email: string) {
  const basicEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!basicEmailRegex.test(email)) return false;
  const domain = email.split("@")[1].toLowerCase();
  return !PUBLIC_EMAIL_DOMAINS.includes(domain);
}

/** Minúsculas y sin tildes, para que "papeleria" encuentre "Papelería". */
function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function saludoSegunHora(hora: number) {
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
}

function primerNombre(nombre: string | null | undefined) {
  const primero = (nombre ?? "").trim().split(/\s+/)[0] ?? "";
  if (!primero) return "";
  const minusculas = primero.toLocaleLowerCase("es");
  return minusculas.charAt(0).toLocaleUpperCase("es") + minusculas.slice(1);
}

interface HomeViewProps {
  onNavigate: (v: any) => void;
  modulosState: ModulosState;
  userName?: string | null;
}

export function HomeView({ onNavigate, modulosState, userName }: HomeViewProps) {
  const { modulos, cargando, error: menusError, recargar } = modulosState;

  const [actualizaInfo, setActualizaInfo] = useState(true);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [showUpdateErrorModal, setShowUpdateErrorModal] = useState(false);

  const [nombreGuardado, setNombreGuardado] = useState<string | null>(null);
  const [ahora] = useState(() => new Date());

  const [minimoCumplido, setMinimoCumplido] = useState(false);
  const [cicloSkeleton, setCicloSkeleton] = useState(0);

  const [busqueda, setBusqueda] = useState("");
  const buscadorRef = useRef<HTMLInputElement>(null);

  const canUpdate = isCorporateEmail(email);

  useEffect(() => {
    if (localStorage.getItem("email_office") === "0") {
      setActualizaInfo(false);
      setShowUpdateModal(true);
    }
    setNombreGuardado(localStorage.getItem("nombre"));
  }, []);

  // Atajo "/" para ir al buscador (salvo que ya se esté escribiendo en otro campo)
  useEffect(() => {
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const destino = e.target as HTMLElement | null;
      if (destino?.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      buscadorRef.current?.focus();
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, []);

  // Tiempo mínimo del skeleton: al entrar a Inicio y en cada reintento.
  useEffect(() => {
    const t = setTimeout(() => setMinimoCumplido(true), SKELETON_MINIMO_MS);
    return () => clearTimeout(t);
  }, [cicloSkeleton]);

  const reintentar = () => {
    setMinimoCumplido(false);
    setCicloSkeleton((c) => c + 1);
    recargar();
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);

    if (!value) {
      setEmailError("El correo es requerido");
    } else if (!isCorporateEmail(value)) {
      setEmailError(
        "No se permiten correos personales (Gmail, Outlook, Yahoo, etc.)"
      );
    } else {
      setEmailError("");
    }
  };

  const handleActualizar = async () => {
    try {
      if (!isCorporateEmail(email)) {
        setEmailError("Debes ingresar un correo corporativo");
        return;
      }

      await updateUser(email);

      localStorage.setItem("email_office", "1");
      localStorage.setItem("email", email);

      setActualizaInfo(true);
      setShowUpdateModal(false);
    } catch (error: unknown) {
      setUpdateError(error instanceof Error && error.message ? error.message : "Error al actualizar el usuario");
      setShowUpdateErrorModal(true);
    }
  };

  const fecha = ahora.toLocaleDateString("es-GT", { weekday: "long", day: "numeric", month: "long" });
  const saludo = saludoSegunHora(ahora.getHours());
  const nombre = primerNombre(userName || nombreGuardado);
  const loadingMenus = cargando || !minimoCumplido;

  // Filtra por nombre y descripción, sin importar mayúsculas ni tildes
  const modulosFiltrados = useMemo(() => {
    const termino = normalizar(busqueda);
    if (!termino) return modulos;
    return modulos.filter(m =>
      normalizar(`${m.nombre ?? ""} ${m.descripcion ?? ""}`).includes(termino)
    );
  }, [modulos, busqueda]);

  const mostrarBuscador = !menusError && (loadingMenus || modulos.length > 0);

  return (
    <div className="space-y-8 p-4 sm:p-8">
      {/* Encabezado */}
      <section
        aria-labelledby="home-saludo"
        className="home-fade-up relative overflow-hidden rounded-3xl bg-[#1e213d] px-6 py-8 sm:px-10 sm:py-10 shadow-2xl"
      >
        <div aria-hidden="true" className="absolute -top-24 -right-16 w-72 h-72 rounded-full bg-[#2183AE] opacity-20 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-28 right-24 w-64 h-64 rounded-full bg-[#3A5976] opacity-20 blur-3xl" />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -right-10 -top-16 w-[22rem] h-[26rem] rotate-[14deg] opacity-[0.07] bg-gradient-to-br from-[#2183AE] to-[#3A5976] pointer-events-none"
          style={{
            WebkitMaskImage: `url(${logo.src})`,
            maskImage: `url(${logo.src})`,
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
          }}
        />

        {/* Insignia con el logo a color */}
        <div
          aria-hidden="true"
          className="hidden sm:flex absolute right-10 md:right-14 top-1/2 -translate-y-1/2 w-32 h-32 md:w-36 md:h-36 items-center justify-center pointer-events-none select-none"
        >
          <span className="absolute inset-0 rounded-full bg-gradient-to-br from-white/10 to-white/0 ring-1 ring-white/15" />
          <span className="absolute -inset-3 rounded-full border border-dashed border-[#2183AE]/25" />
          <Image
            src={logo}
            alt=""
            priority
            sizes="96px"
            className="home-float relative w-[62%] h-auto rotate-[8deg] drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]"
          />
        </div>

        <div className="relative sm:pr-48 md:pr-56">
          <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-[#7cc3e3] mb-3">
            {fecha}
          </p>
          <h1 id="home-saludo" className="text-white font-bold text-3xl sm:text-4xl leading-tight">
            {saludo}{nombre ? `, ${nombre}` : ""}
          </h1>
          <p className="text-gray-300 mt-2 max-w-xl">
            ¿Qué quieres hacer hoy? Elige un módulo para comenzar.
          </p>
        </div>

        {/* Franja inferior con los colores de la marca */}
        <span aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-1 bg-gradient-to-r from-[#3A5976] via-[#2183AE] to-[#2183AE]" />
      </section>

      {/* Título de sección y buscador */}
      <div className="home-fade-up flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4" style={{ animationDelay: "80ms" }}>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span className="h-6 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-[#3A5976] to-[#2183AE]" />
          <h2 className="text-gray-900 font-bold text-xl whitespace-nowrap">Tus módulos</h2>
          <span className="flex-1 h-px bg-gradient-to-r from-gray-300 to-transparent" />
        </div>

        {mostrarBuscador && (
          <div className="relative w-full sm:w-80 shrink-0">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              ref={buscadorRef}
              type="search"
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Escape") {
                  setBusqueda("");
                  e.currentTarget.blur();
                }
              }}
              disabled={loadingMenus}
              placeholder="Buscar módulo…"
              aria-label="Buscar módulo"
              aria-controls="lista-modulos"
              autoComplete="off"
              className="w-full h-10 pl-9 pr-16 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#2183AE] focus:border-transparent disabled:opacity-60 [&::-webkit-search-cancel-button]:hidden"
            />
            {busqueda ? (
              <button
                type="button"
                onClick={() => {
                  setBusqueda("");
                  buscadorRef.current?.focus();
                }}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2183AE]"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 items-center justify-center h-5 min-w-5 px-1.5 rounded-md border border-gray-200 bg-gray-50 text-[11px] font-semibold text-gray-500"
              >
                /
              </kbd>
            )}
          </div>
        )}
      </div>

      {/* Resultado de la búsqueda, anunciado para lectores de pantalla */}
      <p className="sr-only" role="status" aria-live="polite">
        {busqueda && !loadingMenus
          ? `${modulosFiltrados.length} ${modulosFiltrados.length === 1 ? "módulo encontrado" : "módulos encontrados"}`
          : ""}
      </p>

      {/* Módulos */}
      {loadingMenus ? (
        <div className="home-fade-in grid gap-4" style={GRID_STYLE} aria-busy="true" aria-label="Cargando módulos">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-start gap-4 bg-white rounded-2xl p-5 shadow-md border border-gray-200 animate-pulse motion-reduce:animate-none">
              <div className="w-12 h-12 shrink-0 bg-gray-200 rounded-xl" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-4 bg-gray-200 rounded w-2/3" />
                <div className="h-3 bg-gray-100 rounded w-full" />
                <div className="h-3 bg-gray-100 rounded w-4/5" />
              </div>
            </div>
          ))}
        </div>
      ) : menusError ? (
        <div role="alert" className="home-fade-up bg-white rounded-2xl shadow-xl border border-red-200 p-8 flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-3">
            <AlertCircle aria-hidden="true" className="w-6 h-6 text-red-600" />
          </div>
          <h2 className="text-gray-900 font-semibold mb-1">No se pudieron cargar los módulos</h2>
          <p className="text-sm text-gray-600 mb-4">{menusError}</p>
          <Button
            onClick={reintentar}
            className="bg-[#2183AE] text-white hover:bg-[#1a6a8f] focus-visible:ring-[#2183AE]/50"
          >
            <RefreshCw aria-hidden="true" className="w-4 h-4 mr-2" />
            Reintentar
          </Button>
        </div>
      ) : modulos.length === 0 ? (
        <div className="home-fade-up bg-white rounded-2xl shadow-xl border border-gray-200 p-8 flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
            <Inbox aria-hidden="true" className="w-6 h-6 text-gray-500" />
          </div>
          <h2 className="text-gray-900 font-semibold mb-1">No tienes módulos asignados</h2>
          <p className="text-sm text-gray-600">
            Pide a un administrador que asigne permisos a tu rol.
          </p>
        </div>
      ) : modulosFiltrados.length === 0 ? (
        <div className="home-fade-in bg-white rounded-2xl shadow-md border border-gray-200 p-8 flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
            <SearchX className="w-6 h-6 text-gray-500" />
          </div>
          <h2 className="text-gray-900 font-semibold mb-1">Sin resultados</h2>
          <p className="text-sm text-gray-600 mb-4 break-words max-w-md">
            Ningún módulo coincide con “{busqueda.trim()}”.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setBusqueda("");
              buscadorRef.current?.focus();
            }}
            className="border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Limpiar búsqueda
          </Button>
        </div>
      ) : (
        <div id="lista-modulos" className="grid gap-4" style={GRID_STYLE}>
          {modulosFiltrados.map((m, i) => {
            const Icon = getMenuIcon(m.icono);
            const vista = VIEW_MAP[m.nombre_menu ?? ""];
            return (
              <button
                key={m.id_menu}
                type="button"
                onClick={() => onNavigate(vista)}
                style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}
                className="home-fade-up group relative overflow-hidden flex items-start gap-4 text-left bg-white rounded-2xl p-5 shadow-md border border-gray-200 hover:shadow-xl hover:border-[#2183AE]/60 hover:-translate-y-0.5 transition-[box-shadow,border-color,translate] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2183AE] focus-visible:ring-offset-2"
              >
                {/* Brillo del acento al pasar el mouse */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-[#2183AE]/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                />
                {/* Barra inferior que crece */}
                <span
                  aria-hidden="true"
                  className="absolute left-0 bottom-0 h-1 w-full bg-gradient-to-r from-[#3A5976] via-[#2183AE] to-[#2183AE] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300"
                />

                <span
                  aria-hidden="true"
                  className="relative w-12 h-12 shrink-0 bg-gradient-to-br from-[#2183AE] to-[#1a6a8f] rounded-xl flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(26,106,143,0.55)] group-hover:rotate-[-6deg] transition-transform duration-300"
                >
                  <Icon className="w-6 h-6 text-white" />
                </span>
                <span className="relative flex-1 min-w-0">
                  <span className="block font-semibold text-gray-900 group-hover:text-[#16607f] transition-colors">
                    {m.nombre}
                  </span>
                  <span className="block text-sm font-normal text-gray-600 mt-1">
                    {m.descripcion}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!actualizaInfo && (
        <Dialog open={showUpdateModal} onOpenChange={setShowUpdateModal}>
          <DialogContent
            onInteractOutside={(e) => e.preventDefault()}
            onEscapeKeyDown={(e) => e.preventDefault()}
            className="sm:max-w-md bg-white"
          >
            <DialogHeader>
              <DialogTitle className="text-center">
                Actualiza tu información
              </DialogTitle>
              <DialogDescription className="text-center">
                Por favor ingresa tu correo corporativo
              </DialogDescription>
            </DialogHeader>
            <div>
              <Label htmlFor="correo">
                Correo
              </Label>
              <input
                id="correo"
                type="email"
                value={email}
                onChange={handleEmailChange}
                placeholder="Escribe tu correo..."
                aria-invalid={emailError ? true : undefined}
                aria-describedby={emailError ? "correo-error" : undefined}
                className={`w-full px-4 py-3 rounded-lg border ${
                  emailError ? "border-red-500" : "border-gray-300"
                }`}
              />
              {emailError && (
                <p id="correo-error" className="mt-2 text-sm text-red-600">
                  {emailError}
                </p>
              )}
            </div>
            <Button
              disabled={!canUpdate}
              onClick={handleActualizar}
              className="w-full"
            >
              Actualizar
            </Button>
            <AnimatePresence>
              {showUpdateErrorModal && (
                <motion.div key="update-error-modal" className="fixed inset-0 flex items-center justify-center z-[60] p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <motion.div role="alertdialog" aria-labelledby="update-error-title" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} transition={{ duration: 0.25, ease: "easeOut" }} className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 text-center border border-gray-100">
                    <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <AlertCircle aria-hidden="true" className="h-12 w-12 text-red-600" />
                    </div>
                    <h3 id="update-error-title" className="text-2xl font-bold text-gray-900 mb-2">Error al actualizar</h3>
                    <p className="text-gray-600 mb-6">{updateError}</p>
                    <Button onClick={() => setShowUpdateErrorModal(false)} className="w-full bg-[#2183AE] text-white">Entendido</Button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
