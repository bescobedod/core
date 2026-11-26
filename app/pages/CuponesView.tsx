import { Ticket } from "lucide-react";
import CuponForm from "../components/form/CuponForm";

interface CuponProps {
  onBack: () => void;
}

export function CuponView({ onBack }: CuponProps) {

  return (
    <div className="w-full max-w-7xl mx-auto">
      <div className="mb-6 bg-gradient-to-r from-[#2183AE] to-[#1a6a8f] rounded-2xl shadow-lg p-6 text-white">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
            <Ticket className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-white mb-0 text-lg">Gestión de Cupones</h2>
            <p className="text-sm text-white/90">Realiza solicitudes de cupones</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Solicitud de cupon</h3>
        <div className="space-y-4">
          <div className="flex gap-2 pt-4 border-t border-gray-200">


            <CuponForm/>
         
          </div>
        </div>
      </div>
    </div>
  );
}