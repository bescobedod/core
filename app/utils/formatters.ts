const formatoFechaHora = new Intl.DateTimeFormat("es-GT", {
  dateStyle: "short",
  timeStyle: "medium",
  timeZone: "America/Guatemala",
});

export const formatearFecha = (fecha?: string | Date | null) =>
  fecha ? formatoFechaHora.format(new Date(fecha)) : "—";