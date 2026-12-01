import CuponBaseForm from "./CuponBaseForm";

export default function CuponExternoForm() {
  return (
    <CuponBaseForm
    
      campos={["serie","motivo", "documento","portador","monto", "fechaInicio", "fechaFin", "cantidad","montoTotal"]}
      montoMax={5000}
    />
  );
}