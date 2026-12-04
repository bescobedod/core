import CuponBaseForm from "./CuponBaseForm";

export default function CuponExternoForm() {
  return (
    <CuponBaseForm
      tipo="EXTERNO"
      campos={["serie","motivo", "documento","portador","monto","montoTotal", "fechaInicio", "fechaFin", "cantidad","email_solicitante"]}
      montoMax={5000}
    />
  );
}