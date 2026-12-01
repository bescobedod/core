import CuponBaseForm from "./CuponBaseForm";

export default function CuponDonacionForm() {
  return (
    <CuponBaseForm
      serieDefault="DONACION"
      campos={["motivo","monto"]}
      nombreReadOnly
    />
  );
}