import CuponBaseForm from "./CuponBaseForm";

export default function CuponDonacionForm() {
  return (
    <CuponBaseForm
      tipo="DONACION"
      serieDefault="DONACION"
      campos={["motivo","monto","fechaInicio","fechaFin","email_solicitante"]}
      nombreReadOnly
    />
  );
}