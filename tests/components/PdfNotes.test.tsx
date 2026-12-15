import { isValidElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import CotizacionPdf from "@/components/pdf/CotizacionPdf";
import CuentaCobroPdf from "@/components/pdf/CuentaCobroPdf";

vi.mock("@react-pdf/renderer", () => ({
  Font: { registerHyphenationCallback: vi.fn() },
  Document: "document",
  Page: "page",
  View: "view",
  Text: "text",
  Image: "image",
  StyleSheet: { create: (styles: unknown) => styles },
}));

function getTextContent(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getTextContent).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return getTextContent(node.props.children);
  }
  return "";
}

describe("PDFs de documentos comerciales", () => {
  it("incluye las notas adicionales de una cotización", () => {
    const pdf = CotizacionPdf({
      cotizacion: {
        cliente: {
          tipoDocumento: "CC",
          tratamiento: "Señora",
          nombre: "Cliente",
          cedula: "",
          direccion: "",
          celular: "3001234567",
        },
        items: [{ descripcion: "Trabajo", cantidad: 1, valorUnitario: 1000 }],
        consecutivo: "COT-2026-0001",
        fecha: new Date("2026-01-01"),
        total: 1000,
        abono: 0,
        notas: "Entregar en portería",
      },
    });

    expect(getTextContent(pdf)).toContain("Entregar en portería");
  });

  it("incluye las notas adicionales de una cuenta de cobro", () => {
    const pdf = CuentaCobroPdf({
      cuenta: {
        cliente: {
          tipoDocumento: "NIT",
          tratamiento: "Señora",
          nombre: "Empresa",
          cedula: "900123456",
          direccion: "",
          celular: "3001234567",
        },
        items: [{ descripcion: "Trabajo", cantidad: 1, valorUnitario: 1000 }],
        consecutivo: "CC-2026-0001",
        fecha: new Date("2026-01-01"),
        total: 1000,
        abonos: [],
        saldo: 1000,
        notas: "Llamar antes de entregar",
      },
    });

    expect(getTextContent(pdf)).toContain("Llamar antes de entregar");
  });
});
