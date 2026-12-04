import CuponBaseForm from "./CuponBaseForm";

export default function CuponInternoForm() {
  return (
    <CuponBaseForm
      tipo="INTERNO"
      serieDefault="INTERNO"
      campos={["nombreEmpleado", "motivo", "monto", "fechaInicio", "fechaFin","email_aprobador","email_solicitante"]}
      nombreReadOnly
    />
  );
}