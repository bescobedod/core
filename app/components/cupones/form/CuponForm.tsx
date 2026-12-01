import { Input } from "@/app/ui/input";
import { getEmpresasActivas } from "@/app/api/EmpresaApi";
import { EmpresaModel } from "@/app/types/EmpresaModel";
import { SelectBuscable } from "@/app/ui/select-buscable";
import { useState, useMemo, useEffect, SubmitEvent } from "react";
import CuponInternoForm from "./CuponInternoForm";
import CuponExternoForm from "./CuponExternoForm";
import CuponDonacionForm from "./CuponDonacionForm";


const GRUPOS_TIPOS = [
    {
        opciones: [
            { value: "Interno", label: "Interno" },
            { value: "Externo", label: "Externo" },
            { value: "Donacion", label:"Donacion" },

        ],
    },
];


export default function CuponForm() {
    const [tipoVale, setTipoVale] = useState("");



    return (
        <div>
            <div className="flex flex-col gap-4 w-full max-w-4xl mx-auto [&>*]:w-full">
                <SelectBuscable
                    grupos={GRUPOS_TIPOS}
                    value={tipoVale}
                    onChange={setTipoVale}
                    placeholder="Seleccionar tipo de vale"
                    placeholderBusqueda="Tipo de vale"
                    mensajeVacio="No hay ese tipo de vale"
                />


            </div>

            <div className="flex flex-col gap-4 w-full max-w-4xl mx-auto [&>*]:w-full">
                {tipoVale === "Interno" && <CuponInternoForm />}

                {tipoVale === "Externo" && <CuponExternoForm />}

                {tipoVale === "Donacion" && <CuponDonacionForm />}


            </div>
        </div>



    );





}