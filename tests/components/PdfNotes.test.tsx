import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import CotizacionPdf from "@/components/pdf/CotizacionPdf";
import CuentaCobroPdf from "@/components/pdf/CuentaCobroPdf";

vi.mock("@react-pdf/renderer", () => ({
  Font: { registerHyphenationCallback: vi.fn() },
  Document: "main",
  Page: "section",
  View: "div",
  Text: "span",
  Image: "img",
  Svg: "svg",
  Path: "path",
  Circle: "circle",
  StyleSheet: { create: (styles: unknown) => styles },
}));

describe("PDFs de documentos comerciales", () => {
  it("incluye las notas adicionales de una cotización", () => {
    const { container } = render(
      <CotizacionPdf
        cotizacion={{
          cliente: {
            tipoDocumento: "NIT",
            tratamiento: "Señora",
            nombre: "Empresa cliente",
            cedula: "900123456-7",
            direccion: "",
            celular: "3001234567",
          },
          items: [{ descripcion: "Trabajo", cantidad: 1, valorUnitario: 1000 }],
          consecutivo: "COT-2026-0001",
          fecha: new Date("2026-01-01"),
          total: 1000,
          abono: 0,
          notas: "Entregar en portería",
        }}
      />
    );

    const text = container.textContent ?? "";
    expect(text).toContain("Entregar en portería");
    expect(text).toContain("NIT 1015447307-0");
    expect(text).toContain("NIT 900123456-7");
    expect(container.querySelector('img[src="/logo.png"]')).not.toBeNull();
  });

  it("incluye las notas adicionales de una cuenta de cobro", () => {
    const { container } = render(
      <CuentaCobroPdf
        cuenta={{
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
        }}
      />
    );

    const text = container.textContent ?? "";
    expect(text).toContain("Llamar antes de entregar");
    expect(text).toContain("NIT 1015447307-0");
    expect(text).toContain("NIT 900123456");
    expect(container.querySelector('img[src="/logo.png"]')).not.toBeNull();
  });
});
