import CuponBaseForm from "./CuponBaseForm";

export default function CuponInternoForm() {
  return (
    <CuponBaseForm
      serieDefault="INTERNO"
      campos={["nombreEmpleado", "motivo", "monto", "fechaInicio", "fechaFin","email_aprobador","email_solicitante"]}
      nombreReadOnly
    />
  );
}