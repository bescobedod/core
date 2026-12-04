import { useState, useEffect } from "react";
import { Ticket, Plus, X, Eye, Check, HistoryIcon } from "lucide-react";
import CuponForm from "../components/cupones/form/CuponForm";
import { Button } from "../ui/button";
import RegistroCupones from "../components/cupones/RegistroCupones";
import { getAreaCupon } from "../api/CuponApi";

interface CuponProps {
  onBack: () => void;
}



const AREAS_CONSULTAS = ["Desarrollo e Innovación","Mercadeo"];

export function CuponView({ onBack }: CuponProps) {
  const [segment, setSegment] = useState<"inicio" | "crear" | "historial" | "aprobaciones" | "consultas">("inicio");

  const [area, setArea] = useState<string>("*");


  useEffect(() => {
    getAreaCupon()
      .then(setArea)
      .catch(console.error);
  }, []);


  return (
    <div className="w-full max-w-7xl mx-auto">
      <div className="mb-6 bg-gradient-to-r from-[#2183AE] to-[#1a6a8f] rounded-2xl shadow-lg p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
            <Ticket className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-white mb-0 text-lg">Gestión de Cupones</h2>
            <p className="text-sm text-white/90">Realiza solicitudes de cupones</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="order-2 lg:order-2 lg:col-span-2">
          {segment == "crear" && (
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Solicitud de cupón</h3>
                <Button
                  onClick={() => setSegment("inicio")}
                  size="sm"
                  variant="ghost"
                  aria-label="Cerrar formulario"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <CuponForm area={area} />
            </div>
          )}

          {segment == "inicio" && (
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-12 text-center">
              <Ticket className="h-16 w-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-gray-900 mb-2">Crea una solicitud</h3>
              <p className="text-gray-600 text-sm">
                Presiona el botón + para solicitar un cupón
              </p>
            </div>
          )}

          {segment == "historial" && (
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">
                  Historial de cupones
                   <br></br>
                  <small>Sección para consultar todos los cupones solicitados</small>  
                  
                </h3>

              </div>
              <RegistroCupones tipo="solicitante" />

            </div>
          )}

          {segment == "aprobaciones" && (
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">
                  Aprobaciones de cupones
                  <br></br>
                  <small>Sección para aprobar</small>  
                </h3>

              </div>
              <RegistroCupones tipo="aprobador" />

            </div>
          )}

          {segment == "consultas" && (
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">
                  Consulta cupones <br></br>
                  <small>Sección para consultar todos los cupones solicitados</small>  
                </h3>

              </div>
              {AREAS_CONSULTAS.includes(area) &&(      <RegistroCupones tipo="consulta" />)}
              {!AREAS_CONSULTAS.includes(area) &&(     <RegistroCupones tipo="solicitante" />)}
        

            </div>
          )}
        </div>
        <div className="order-1 lg:order-1p lg:col-span-1">
          <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Crear cupones</h3>
              <Button
                onClick={() => setSegment("crear")}
                size="sm"
                aria-label="Crear cupón"
                className="border border-[#2183AE] bg-[#2183AE] text-white hover:bg-white hover:text-[#2183AE]"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <br />
            <hr></hr>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">
                Aprobar cupones
                
              </h3>
              <Button
                onClick={() => setSegment("aprobaciones")}
                size="sm"
                aria-label="Ver cupones"
                className="border border-[#2183AE] bg-[#2183AE] text-white hover:bg-white hover:text-[#2183AE]"
              >
                <Check className="h-4 w-4" />
              </Button>
            </div>
            <br />

          

            <hr></hr>
          
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Consultar cupones</h3>
              <Button
                onClick={() => setSegment("consultas")}
                size="sm"
                aria-label="Ver cupones"
                className="border border-[#2183AE] bg-[#2183AE] text-white hover:bg-white hover:text-[#2183AE]"
              >
                <Eye className="h-4 w-4" />
              </Button>
            </div>
           
            


          </div>
        </div>


      </div>
    </div>
  );
}