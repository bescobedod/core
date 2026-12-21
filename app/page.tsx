"use client"

import { useState, useEffect, useCallback } from "react";
import { Header } from "./pages/Header";
import { HomeView } from "./pages/HomeView";
import { PendingOrdersView } from "./pages/PendingOrdersView";
import { RegisterView } from "./pages/RegisterView";
import { ChevronLeft } from "lucide-react";
import { PedidosPolloView } from "./pages/PedidosPolloView";
import { LoginView } from "./pages/LoginView";
import { useMsal } from "@azure/msal-react"
import { loginRequest, msalConfig } from "../authConfig";
import { validateLogin } from "./api/LoginApi";
import { PurchaseRequestView } from "./pages/PurchaseRequestView";
import { FixedAssetsAllocationView } from "./pages/FixedAssetsAllocationView";
import { PurchasesView } from "./pages/PurchasesView";
import { AcquisitionStrategiesView } from "./pages/AcquisitionStrategiesView";
import { DepartmentsView } from "./pages/DepartmentsView";
import { ExternalPersonnelView } from "./pages/ExternalPersonnelView";
import { UserModel } from "./types/UserModel";
import { OrderListView } from "./pages/OrderListView";
import { TruckInspectionHistoryView } from "./pages/TruckInspectionHistoryView";
import { RoutesPolloView } from "./pages/RoutesPolloView";
import { RoutesInsumoView } from "./pages/RoutesInsumoView";
import { PedidosInsumosView } from "./pages/PedidosInsumoView";
import { FixedAssetsView } from "./pages/FixedAssetsView";
import { GruposArticulosInsumosView } from "./pages/GruposArticulosInsumosView";
import { CamionesEnRutaPolloView } from "./pages/CamionesEnRutaPolloView";
import { CamionesEnRutaInsumoView } from "./pages/CamionesEnRutaInsumoView";
import { NotificacionDestinatariosView } from "./pages/NotificacionDestinatariosView";
import { PilotoClienteSapPolloView } from "./pages/PilotoClienteSapPolloView";
import { PilotoClienteSapInsumoView } from "./pages/PilotoClienteSapInsumoView";
import { MenuPermisosView } from "./pages/MenuPermisosView";
import { UsuarioMuellePolloView } from "./pages/UsuarioMuellePolloView";
import { SedeTransporteView } from "./pages/SedeTransporteView";
import { PedidosPolloLecturaView } from "./pages/PedidosPolloLecturaView";
import { PedidosInsumoLecturaView } from "./pages/PedidosInsumoLecturaView";
import { VisitasView } from "./pages/VisitasView";
import { MarcajeView } from "./pages/MarcajeView";
import { AutorizarPedidosEspecialesView } from "./pages/AutorizarPedidosEspecialesView";
import { PedidosEspecialesView } from "./pages/PedidosEspecialesView";
import { PedidosArtesanoView } from "./pages/PedidosArtesanoView";
import { RastroPedidosArtesanoView } from "./pages/RastroPedidosArtesanoView";
import { SidebarMenu } from "./SidebarMenu";
import { useModulos } from "./useModulos";
import { cn } from "./ui/utils";

type View =
  "login"
  | "home"
  | "compras"
  | "pedidos"
  | "gestionar-pedidos"
  | "asignacion-af"
  | "solicitudes"
  | "estrategias"
  | "departamentos"
  | "personal"
  | "ordenes-compra"
  | "inspecciones-camiones"
  | "rutas-pollo"
  | "rutas-insumo"
  | "pedidos-insumo"
  | "pedidos-af"
  | "grupos-articulos-insumos"
  | "camiones-en-ruta-pollo"
  | "camiones-en-ruta-insumos"
  | "destinatarios-notificacion"
  | "piloto-cliente-sap-pollo"
  | "piloto-cliente-sap-insumos"
  | "menu-permisos"
  | "usuario-muelle-pollo"
  | "sede-transporte"
  | "reporte-pedidos-pollo"
  | "reporte-pedidos-insumo"
  | "visitas"
  | "marcaje"
  | "autorizar-pedidos-especiales"
  | "pedidos-especiales"
  | "pedidos-artesano"
  | "rastro-pedidos-artesano";

export default function App() {
  const [isClient, setIsClient] = useState(false);
  const [loginMethod, setLoginMethod] = useState<string | null>(null);
  const [viewHistory, setViewHistory] = useState<View[]>(["home"]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { instance, accounts } = useMsal();
  const [userData, setUserData] = useState<{nombre: string | null}>({nombre: null});
  const [userPhotoUrl, setUserPhotoUrl] = useState<string | null>(null);
  const [isValidated, setIsValidated] = useState<boolean | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [msLoginAttempted, setMsLoginAttempted] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<UserModel | null>(null);
  const [menuColapsado, setMenuColapsado] = useState(false);
  const [altoHeader, setAltoHeader] = useState(0);

  // Una sola consulta de módulos, compartida por HomeView y el menú lateral.
  const modulosState = useModulos(isValidated === true);

  useEffect(() => {
    setMenuColapsado(localStorage.getItem("menu_colapsado") === "1");
  }, []);

  const toggleMenuColapsado = () => {
    setMenuColapsado((actual) => {
      const nuevo = !actual;
      try { localStorage.setItem("menu_colapsado", nuevo ? "1" : "0"); } catch {}
      return nuevo;
    });
  };

  const cerrarMenuMovil = useCallback(() => setIsMobileMenuOpen(false), []);

  // Escape cierra el menú lateral móvil.
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [isMobileMenuOpen]);

  // Altura real del navbar (cambia entre móvil y escritorio): el contenido y el
  // menú lateral empiezan justo debajo, sin hueco ni encimarse.
  const headerRef = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const medir = () => setAltoHeader(el.getBoundingClientRect().height);
    medir();
    const observer = new ResizeObserver(medir);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const getMsErrorMessage = (errorMessage?: string | null) => {
    if (!errorMessage) return "Error en el inicio de sesión con Microsoft";

    const normalized = errorMessage.toLowerCase();
    if (/token|permiso|autorizado|unauthorized|denied|invalid|expired/.test(normalized)) {
      return "No autorizado por Microsoft";
    }

    return "Error en el inicio de sesión con Microsoft";
  };

  const currentView = viewHistory[viewHistory.length - 1];

  useEffect(() => {
    setIsClient(true);
    const method = localStorage.getItem("login_method");
    setLoginMethod(method);
    try {
      const cachedError = localStorage.getItem("ms_login_error");
      if (cachedError) {
        setLoginError(cachedError);
      }
    } catch {
      // ignore localStorage errors
    }
  }, []);

  useEffect(() => {
    if (!isClient) return;

    if (accounts.length > 0) {
      const email = accounts[0].username;
      const attemptedMsLogin = msLoginAttempted || localStorage.getItem("ms_login_attempted") === "1";

      validateLogin(email)
        .then((data) => {
          if (data.ok) {
            setUserData({ nombre: data.user.nombre });
            setIsValidated(true);
            setLoginMethod("microsoft");
            setMsLoginAttempted(false);
            try {
              localStorage.removeItem("ms_login_attempted");
            } catch {}
            setLoginError(null);
          } else {
            localStorage.clear();
            setLoginMethod(null);
            if (attemptedMsLogin) {
              const message = getMsErrorMessage(data.error ?? null);
              setLoginError(message);
              try { localStorage.setItem("ms_login_error", message); } catch {}
            }
            setIsValidated(null);
          }
        })
        .catch((err: any) => {
          localStorage.clear();
          setLoginMethod(null);
          if (attemptedMsLogin) {
            const message = getMsErrorMessage(err?.message ?? null);
            setLoginError(message);
            try { localStorage.setItem("ms_login_error", message); } catch {}
          }
          setIsValidated(null);
        });
    }
  }, [accounts, isClient, msLoginAttempted]);

  useEffect(() => {
    if (!isClient) return;

    if (loginMethod === "internal") {
      const token = localStorage.getItem("token");

      if (token) {
        setUserData({ nombre: localStorage.getItem("nombre") });
        setIsValidated(true);
      } else {
        setIsValidated(false);
      }
    }
  }, [loginMethod, isClient]);

  useEffect(() => {
    let objectUrl: string | null = null;

    const loadProfilePhoto = async () => {
      if (accounts.length === 0 || loginMethod !== "microsoft") {
        setUserPhotoUrl(null);
        return;
      }

      try {
        const response = await instance.acquireTokenSilent({
          scopes: loginRequest.scopes,
          account: accounts[0],
        });

        const graphResponse = await fetch("https://graph.microsoft.com/v1.0/me/photo/$value", {
          headers: {
            Authorization: `Bearer ${response.accessToken}`,
          },
        });

        if (!graphResponse.ok) {
          setUserPhotoUrl(null);
          return;
        }

        const blob = await graphResponse.blob();
        objectUrl = URL.createObjectURL(blob);
        setUserPhotoUrl(objectUrl);
      } catch (error) {
        console.error("Error cargando la foto de perfil de Microsoft Graph:", error);
        setUserPhotoUrl(null);
      }
    };

    loadProfilePhoto();

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [accounts, loginMethod, instance]);

  const navigateTo = (newView: View) => {
    setViewHistory([...viewHistory, newView]);
  };

  const goBack = () => {
    if (viewHistory.length > 1) {
      setViewHistory(viewHistory.slice(0, -1));
    }
  };

  const handleLogout = async () => {
    const method = localStorage.getItem("login_method");

    if (method === "microsoft") {
      // Solo cierra sesión en Core: MSAL limpia su caché local sin
      // redirigir a Microsoft, así la sesión de Microsoft del navegador sigue abierta.
      try {
        await instance.clearCache({ account: accounts[0] });
      } catch {}
      localStorage.clear();
      window.location.href = msalConfig.auth.postLogoutRedirectUri;
    } else {
      localStorage.clear();
      window.location.reload();
    }
  };

  if (!isClient) return null;

  if (!loginMethod) {
    return (
      <LoginView
        onMicrosoftLogin={() => {
          setMsLoginAttempted(true);
          try {
            localStorage.setItem("ms_login_attempted", "1");
          } catch {}
          setLoginError(null);
          instance.loginRedirect(loginRequest);
        }}
        onAuthenticated={() => {
          const method = localStorage.getItem("login_method");
          setLoginMethod(method);
        }}
        errorMessage={loginError}
      />
    );
  }

  if (isValidated === null) {
    return (
      <div className="flex items-center justify-center h-screen">
        Validando sesión...
      </div>
    );
  }

  if (isValidated === false) {
    return <RegisterView />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Header
      headerRef={headerRef}
      onGoHome={() => navigateTo("home")}
      onLogout={handleLogout}
      onMenuToggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      isMobileMenuOpen={isMobileMenuOpen}
      userName={userData.nombre}
      userPhotoUrl={userPhotoUrl}
      loginMethod={loginMethod}
      />
      {/* Menú lateral de escritorio: fijo a la izquierda, debajo del navbar; 256 px o 80 px */}
      <aside
      id="menu-lateral"
      aria-label="Menú principal"
      style={{ top: altoHeader }}
      className={cn(
        "hidden lg:block fixed left-0 bottom-0 z-20 bg-white border-r border-gray-200 shadow-2xl overflow-hidden",
        "transition-[width] duration-300 ease-in-out motion-reduce:transition-none",
        menuColapsado ? "w-20" : "w-64"
      )}
      >
        <SidebarMenu
        currentView={currentView}
        onNavigate={navigateTo}
        modulosState={modulosState}
        colapsado={menuColapsado}
        onToggleColapsado={toggleMenuColapsado}
        />
      </aside>
      {/* Menú lateral móvil: fondo oscuro + panel desde la izquierda, siempre expandido */}
      <div
      aria-hidden="true"
      style={{ top: altoHeader }}
      onClick={cerrarMenuMovil}
      className={cn(
        "lg:hidden fixed inset-x-0 bottom-0 z-40 bg-black/50 transition-opacity duration-300 motion-reduce:transition-none",
        isMobileMenuOpen ? "opacity-100" : "pointer-events-none opacity-0"
      )}
      />
      <aside
      id="menu-lateral-movil"
      aria-label="Menú principal"
      inert={!isMobileMenuOpen}
      style={{ top: altoHeader }}
      className={cn(
        "lg:hidden fixed left-0 bottom-0 z-50 w-72 max-w-[85vw] bg-white shadow-2xl border-r border-gray-200",
        "transition-[translate,visibility] duration-300 ease-in-out motion-reduce:transition-none",
        isMobileMenuOpen ? "visible translate-x-0" : "invisible -translate-x-full"
      )}
      >
        <SidebarMenu
        currentView={currentView}
        onNavigate={navigateTo}
        modulosState={modulosState}
        onNavegado={cerrarMenuMovil}
        />
      </aside>
      <div style={{ paddingTop: altoHeader }}>
        <main
        className={cn(
          "transition-[margin] duration-300 ease-in-out motion-reduce:transition-none",
          menuColapsado ? "lg:ml-20" : "lg:ml-64",
          // Mismo relleno que PioWeb; Inicio queda a ~24 px del navbar (su propio p-8 hace el resto)
          "min-w-0 px-4 sm:px-6 lg:px-8 pb-4 sm:pb-6 lg:pb-8",
          currentView === "home" ? "sm:-mt-1.5 lg:-mt-2" : "pt-2"
        )}
        >
          <div className={currentView === "home" ? "w-full" : "max-w-6xl mx-auto"}>
            {currentView !== "home" && (
              <button
              onClick={goBack}
              className="mb-6 flex items-center text-[#2183AE] hover:text-[#1a6391] transition-colors py-2"
              >
                <ChevronLeft size={20} className="mr-2" />
                <span className="font-medium">Atrás</span>
              </button>
            )}
            {currentView === "home" && <HomeView onNavigate={navigateTo} modulosState={modulosState} userName={userData.nombre} />}
            {currentView === "pedidos" && <PedidosPolloView />}
            {currentView === "gestionar-pedidos" && <PendingOrdersView />}
            {currentView === "compras" && <PurchaseRequestView onBack={goBack} />}
            {currentView === "asignacion-af" && <FixedAssetsAllocationView onBack={goBack} />}
            {currentView === "solicitudes" && <PurchasesView onBack={goBack} />}
            {currentView === "estrategias" && <AcquisitionStrategiesView onBack={goBack} />}
            {currentView === "departamentos" && <DepartmentsView onBack={goBack} />}
            {currentView === "personal" && <ExternalPersonnelView onBack={goBack}  />}
            {currentView === "ordenes-compra" && <OrderListView onBack={goBack}  />}
            {currentView === "inspecciones-camiones" && <TruckInspectionHistoryView onBack={goBack}  />}
            {currentView === "rutas-pollo" && <RoutesPolloView/>}
            {currentView === "rutas-insumo" && <RoutesInsumoView/>}
            {currentView === "pedidos-insumo" && <PedidosInsumosView/>}
            {currentView === "pedidos-af" && <FixedAssetsView onBack={goBack} />}
            {currentView === "grupos-articulos-insumos" && <GruposArticulosInsumosView />}
            {currentView === "camiones-en-ruta-pollo" && <CamionesEnRutaPolloView />}
            {currentView === "camiones-en-ruta-insumos" && <CamionesEnRutaInsumoView />}
            {currentView === "destinatarios-notificacion" && <NotificacionDestinatariosView />}
            {currentView === "piloto-cliente-sap-pollo" && <PilotoClienteSapPolloView />}
            {currentView === "piloto-cliente-sap-insumos" && <PilotoClienteSapInsumoView />}
            {currentView === "menu-permisos" && <MenuPermisosView />}
            {currentView === "usuario-muelle-pollo" && <UsuarioMuellePolloView />}
            {currentView === "sede-transporte" && <SedeTransporteView />}
            {currentView === "visitas" && <VisitasView />}
            {currentView === "marcaje" && <MarcajeView />}
            {currentView === "autorizar-pedidos-especiales" && <AutorizarPedidosEspecialesView />}
            {currentView === "pedidos-especiales" && <PedidosEspecialesView />}
            {currentView === "pedidos-artesano" && <PedidosArtesanoView />}
            {currentView === "rastro-pedidos-artesano" && <RastroPedidosArtesanoView />}
          </div>
        </main>
      </div>
    </div>
  );
}