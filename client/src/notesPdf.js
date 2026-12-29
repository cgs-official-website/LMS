import courseText from "./courseText.js";

// builds a simple one page PDF of course notes in the browser
export function buildPdf(c) {
  const info = courseText(c);
  const lines = [c.title + " - Course notes", "", ...info["Course information"].split("\n"), "", "Course outline", ...info["Course outline"].split("\n")];
  const clean = (s) => s.replace(/[^\x20-\x7e]/g, "").slice(0, 90).replace(/[\\()]/g, "\\$&");
  const size = Math.min(11, Math.floor(700 / lines.length));
  const body = "BT /F1 " + size + " Tf " + (size + 3) + " TL 50 800 Td " + lines.map((l) => "(" + clean(l) + ") Tj T*").join(" ") + " ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + body.length + " >>\nstream\n" + body + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  const at = objects.map((o, i) => { const start = pdf.length; pdf += i + 1 + " 0 obj\n" + o + "\nendobj\n"; return start; });
  const xref = pdf.length;
  pdf += "xref\n0 6\n0000000000 65535 f \n" + at.map((n) => String(n).padStart(10, "0") + " 00000 n \n").join("");
  return pdf + "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
}

export default function openNotes(c) {
  window.open(URL.createObjectURL(new Blob([buildPdf(c)], { type: "application/pdf" })), "_blank");
}
