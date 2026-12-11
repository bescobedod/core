import { jsPDF, GState } from "jspdf";
import { Cupon } from "@/app/types/CuponesModel";
import QRCode from "qrcode";
import logo from "@/assets/img/logo-pinulito.png";

const formatoFecha = (fecha: string | null) =>
  fecha ? new Date(fecha).toLocaleDateString("es-GT", { timeZone: "UTC" }) : "—";


function agregarMarcaDeAgua(doc: jsPDF, texto: string) {
  const totalPaginas = doc.getNumberOfPages();

  for (let i = 1; i <= totalPaginas; i++) {
    doc.setPage(i);
    doc.saveGraphicsState();
    doc.setGState(new GState({ opacity: 0.8 }));

    doc.setFont("helvetica", "bold");
    doc.setFontSize(50);
    doc.setTextColor(120, 120, 120);
    doc.setTextColor(120, 120, 120);

    const ancho = doc.internal.pageSize.getWidth();
    const alto = doc.internal.pageSize.getHeight();

    // Calcula el punto inicial para que el texto girado quede centrado
    const angulo = 30;
    const radianes = (angulo * Math.PI) / 180;
    const mitad = doc.getTextWidth(texto) / 2;

    const x = ancho / 2 - mitad * Math.cos(radianes);
    const y = alto / 2 + mitad * Math.sin(radianes);

    doc.text(texto, x, y, { angle: angulo });

    doc.restoreGraphicsState();
  }
}

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
 
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

export async function descargarCupon(cupon: Cupon) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [100, 110]
  });

  const W = 100;
  const H = 110;


  doc.setDrawColor(150, 150, 150);

  // Outer border
  doc.rect(2, 2, 96, 106);

  // --------------------------------
  // LOGO PLACEHOLDER
  // --------------------------------

  const img = await loadImage(logo.src);
  doc.addImage(img, "PNG", 4, 9, 24, 24);

  // --------------------------------
  // COMPANY HEADER
  // --------------------------------

  doc.setTextColor(0, 0, 0);

  doc.setFont("times", "bold");
  doc.setFontSize(11);

  doc.text("CORPORACION R.M. S.A.", 96, 10, {
    align: "right"
  });
  doc.text(`Serie: ${cupon.serie}`, 50, 17);
  doc.text(`Numero: ${cupon.numero}`, 50, 22);
  doc.text(`Verificador: ${cupon.verificador}`, 50, 27);

  // --------------------------------
  // PRODUCT / BRANCH
  // --------------------------------

  doc.setFont("times", "bold");
  doc.setFontSize(12);

  //doc.text("POLLO PINULITO", 2, 39);

  // --------------------------------
  // AMOUNT
  // --------------------------------

  doc.setFontSize(17);

  doc.text("MONTO:", 36, 49, {
    align: "center"
  });

  doc.text(`Q. ${cupon.monto}`, 36, 57, {
    align: "center"
  });

  // --------------------------------
  // QR CODE
  // --------------------------------

  const qrData = await QRCode.toDataURL(
     `{no:${cupon.id}, key:"${cupon.verificador}, tipo:${cupon.tipo}}`
  );

  doc.setFont("times", "normal");
  doc.setFontSize(9);



  doc.addImage(
    qrData,
    "PNG",
    66,
    42,
    17,
    17
  );

  // --------------------------------
  // BENEFICIARY
  // --------------------------------

  doc.setFontSize(9);

  doc.text("VALE A:", 4, 65);

  if (cupon.tipo == "EXTERNO" || cupon.tipo == "DONACION") {

    doc.text(
      `${cupon.documento} - ${cupon.portador}`,
      30,
      65
    );


  }

  if (cupon.tipo == "INTERNO") {
    doc.text(
      `${cupon.usuarioS?.codigo_user}: ${[
        cupon.usuarioS?.first_name,
        cupon.usuarioS?.second_name,
        cupon.usuarioS?.first_last_name,
        cupon.usuarioS?.second_last_name
      ].filter(Boolean).join(" ")
      }`,
      30,
      65
    );

  }





  doc.setDrawColor(150, 150, 150);
  doc.line(30, 66, 97, 66);

  // --------------------------------
  // DESCRIPTION
  // --------------------------------

  doc.text("POR LO", 4, 72);
  doc.text("SIGUIENTE:", 4, 78);

  // Description box
  doc.rect(31, 68, 18, 9);

  doc.rect(50, 68, 47, 9);

  doc.text(`${cupon.motivo}`, 51, 72);



  // --------------------------------
  // RESTRICTIONS
  // --------------------------------

  doc.setFont("times", "bold");
  doc.setFontSize(9);

  doc.text(
    "PUEDE SER CANJEABLE UNICAMENTE POR LAS",
    50,
    84,
    { align: "center" }
  );

  doc.text(
    "PERSONAS INDICADAS EN ESTE VALE",
    50,
    91,
    { align: "center" }
  );

  // --------------------------------
  // VALIDITY
  // --------------------------------

  doc.text("VIGENCIA:", 4, 97);

  doc.setFont("times", "normal");

  doc.text(
    `Del ${new Date(cupon.fecha_inicio).toLocaleDateString('es-GT')} al ${new Date(cupon.fecha_vencimiento).toLocaleDateString('es-GT')}`,
    52,
    97,
    { align: "center" }
  );

  // --------------------------------
  // AUTHORIZATION
  // --------------------------------

  doc.setFontSize(9);

  doc.text(
    `Autorizado por: ${[
      cupon.usuarioA?.first_name,
      cupon.usuarioA?.second_name,
      cupon.usuarioA?.first_last_name,
      cupon.usuarioA?.second_last_name
    ].filter(Boolean).join(" ")
    }`,
    50,
    105,
    { align: "center" }
  );

  // --------------------------------
  // SAVE PDF
  // --------------------------------

  doc.save("voucher.pdf");
  //agregarMarcaDeAgua(doc, "CANJEADO PAPA");
  doc.save(`CUPON-${cupon.serie}-${cupon.id} - ${cupon.verificador}.pdf`);
}