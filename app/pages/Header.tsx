"use client";

import { useEffect, useState, type Ref } from "react";
import { ChevronDown, KeyRound, LogOut, Menu, User, X } from "lucide-react";
import Image from "next/image";
import logo from "@/assets/img/imagen (4).png";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { cn } from "../ui/utils";

const NOMBRE_SISTEMA = "Administrador Core";

interface HeaderProps {
  userName: string | null;
  userPhotoUrl?: string | null;
  loginMethod: string | null;
  onGoHome: () => void;
  onLogout: () => void;
  onMenuToggle: () => void;
  isMobileMenuOpen: boolean;
  headerRef?: Ref<HTMLElement>;
}

const MicrosoftLogo = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <rect x="2" y="2" width="9" height="9" fill="#F25022" />
    <rect x="13" y="2" width="9" height="9" fill="#7FBA00" />
    <rect x="2" y="13" width="9" height="9" fill="#00A4EF" />
    <rect x="13" y="13" width="9" height="9" fill="#FFB900" />
  </svg>
);

function iniciales(nombre: string) {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "";
  const primera = partes[0].charAt(0);
  const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : partes[0].charAt(1);
  return (primera + ultima).toLocaleUpperCase("es");
}

// Foto de Microsoft si existe; si no, iniciales (o el ícono genérico si no hay nombre).
function Avatar({
  nombre,
  fotoUrl,
  className,
  textoClassName,
  iconSize,
}: {
  nombre: string;
  fotoUrl?: string | null;
  className: string;
  textoClassName: string;
  iconSize: number;
}) {
  const ini = iniciales(nombre);
  return (
    <span aria-hidden="true" className={cn("rounded-full overflow-hidden flex items-center justify-center flex-shrink-0", className)}>
      {fotoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={fotoUrl} alt="" className="w-full h-full object-cover" />
      ) : ini ? (
        <span className={cn("font-semibold leading-none", textoClassName)}>{ini}</span>
      ) : (
        <User size={iconSize} className={textoClassName} />
      )}
    </span>
  );
}

export function Header({
  userName,
  userPhotoUrl,
  loginMethod,
  onGoHome,
  onLogout,
  onMenuToggle,
  isMobileMenuOpen,
  headerRef,
}: HeaderProps) {
  const [nombreGuardado, setNombreGuardado] = useState("");
  const [puesto, setPuesto] = useState("");
  const [email, setEmail] = useState("");
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    setNombreGuardado(localStorage.getItem("nombre") ?? "");
    setPuesto(localStorage.getItem("puesto") ?? "");
    setEmail(localStorage.getItem("email") ?? "");
  }, []);

  const nombre = userName || nombreGuardado;
  const conMicrosoft = loginMethod === "microsoft";

  const cambiarMenu = (abierto: boolean) => {
    // El correo puede cambiar (p. ej. al registrarlo en Inicio): se relee al abrir.
    if (abierto) setEmail(localStorage.getItem("email") ?? "");
    setMenuAbierto(abierto);
  };

  return (
    <header ref={headerRef} className="fixed top-0 left-0 right-0 bg-gradient-to-r from-[#2183AE] to-[#1a6a8f] shadow-lg border-b border-blue-600/20 z-30 mb-10">
      <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
        <div className="flex justify-between items-center gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onMenuToggle}
              aria-expanded={isMobileMenuOpen}
              aria-controls="menu-lateral-movil"
              aria-label={isMobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
              className="lg:hidden -ml-2 p-2 hover:bg-blue-600/20 rounded-lg transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isMobileMenuOpen ? (
                <X size={24} aria-hidden="true" className="text-gray-900" />
              ) : (
                <Menu size={24} aria-hidden="true" className="text-gray-900" />
              )}
            </button>
            <button
              type="button"
              onClick={onGoHome}
              aria-label={`${NOMBRE_SISTEMA}, ir al inicio`}
              className="flex items-center gap-3 cursor-pointer min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1f7ca5]"
            >
              <div className="w-10 sm:w-12 flex-shrink-0">
                <Image
                src={logo}
                alt=""
                width={45}
                height={50}
                // El PNG de Core es cuadrado: se fija la proporción del logo de PioWeb (48:58)
                // para que el navbar mida lo mismo; object-contain lo centra sin deformarlo.
                className="object-contain aspect-[48/58]"
                priority
                />
              </div>
              <div className="flex flex-col justify-center text-left border-l border-white/20 pl-4 min-w-0">
                <span className="block truncate text-xl sm:text-2xl md:text-3xl text-white font-bold leading-none">
                  {NOMBRE_SISTEMA}
                </span>
                <span className="block truncate text-xs sm:text-sm md:text-base text-white/80 font-medium mt-1">
                  Sistema de Gestión Administrativa
                </span>
              </div>
            </button>
          </div>

          <Popover open={menuAbierto} onOpenChange={cambiarMenu}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`Menú de cuenta de ${nombre || "usuario"}`}
                className="group flex-shrink-0 flex items-center gap-3 p-1 md:px-4 md:py-2 bg-white/20 backdrop-blur-sm rounded-full md:rounded-xl border border-blue-600/30 cursor-pointer transition-colors hover:bg-white/30 data-[state=open]:bg-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {/* Móvil: solo el avatar */}
                <Avatar
                  nombre={nombre}
                  fotoUrl={userPhotoUrl}
                  className="md:hidden w-7 h-7 bg-gray-900"
                  textoClassName="text-white text-[11px]"
                  iconSize={14}
                />
                {/* Escritorio */}
                <Avatar
                  nombre={nombre}
                  fotoUrl={userPhotoUrl}
                  className="hidden md:flex w-9 h-9 bg-white"
                  textoClassName="text-[#2183AE] text-sm"
                  iconSize={18}
                />
                <span className="hidden md:block text-right leading-tight min-w-0 max-w-[16rem]">
                  <span className="block truncate text-white text-sm font-semibold" title={nombre}>
                    {nombre}
                  </span>
                  <span className="block truncate text-white text-xs" title={puesto}>
                    {puesto}
                  </span>
                </span>
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className="hidden md:block text-white transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none"
                />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              sideOffset={10}
              collisionPadding={8}
              hideWhenDetached={false}
              className="w-72 max-h-none overflow-hidden rounded-2xl border border-gray-200 bg-white p-0 shadow-xl"
            >
              <div className="flex items-center gap-3 bg-gray-50 p-4 border-b border-gray-200">
                <Avatar
                  nombre={nombre}
                  fotoUrl={userPhotoUrl}
                  className="w-12 h-12 bg-white ring-1 ring-gray-200"
                  textoClassName="text-[#2183AE] text-base"
                  iconSize={22}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-900" title={nombre}>{nombre}</p>
                  {puesto && <p className="truncate text-xs text-gray-600" title={puesto}>{puesto}</p>}
                  {email && <p className="truncate text-xs text-gray-500" title={email}>{email}</p>}
                </div>
              </div>
              <div className="px-4 py-3 border-b border-gray-200">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Sesión iniciada con
                </p>
                <p className="mt-2 flex items-center gap-2 text-sm text-gray-700">
                  {conMicrosoft ? (
                    <>
                      <MicrosoftLogo className="h-4 w-4 flex-shrink-0" />
                      Cuenta de Microsoft
                    </>
                  ) : (
                    <>
                      <KeyRound size={16} aria-hidden="true" className="flex-shrink-0 text-gray-500" />
                      Usuario y contraseña
                    </>
                  )}
                </p>
              </div>
              <div className="p-2">
                <button
                  type="button"
                  onClick={() => {
                    setMenuAbierto(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <LogOut size={16} aria-hidden="true" />
                  Cerrar sesión
                </button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </header>
  );
}
