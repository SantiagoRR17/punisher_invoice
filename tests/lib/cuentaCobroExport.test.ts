import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import {
  createCuentaCobroZip,
  createUniquePdfFilename,
  filterCuentasByPeriod,
  getBogotaDateKey,
  resolveExportPeriod,
  type ExportableCuenta,
  type ExportPeriod,
  type PeriodInput,
} from "@/lib/cuentaCobroExport";

function getPeriod(input: PeriodInput, now?: Date): ExportPeriod {
  const result = resolveExportPeriod(input, now);
  if (!result.ok) throw new Error(result.error);
  return result.period;
}

function createCuenta(
  fecha: string | null,
  overrides: Partial<ExportableCuenta> = {}
): ExportableCuenta {
  return {
    consecutivo: "CC-2026-0001",
    cliente: { nombre: "Cliente de prueba" },
    fecha,
    ...overrides,
  };
}

function createRange(startDate: string, endDate: string): ExportPeriod {
  return getPeriod({
    mode: "range",
    month: "",
    year: "",
    startDate,
    endDate,
  });
}

function addDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

describe("exportación de cuentas de cobro", () => {
  it("resuelve todo hasta hoy usando el día calendario de Bogotá", () => {
    const result = resolveExportPeriod(
      {
        mode: "until-today",
        month: "",
        year: "",
        startDate: "",
        endDate: "",
      },
      new Date("2026-12-19T02:00:00.000Z")
    );

    expect(result).toEqual({
      ok: true,
      period: expect.objectContaining({
        startDate: null,
        endDate: "2026-12-18",
        zipFilename: "cuentas-cobro_hasta-2026-12-18.zip",
      }),
    });
  });

  it("excluye cuentas futuras del periodo hasta hoy y conserva la del mismo día", () => {
    const period = getPeriod(
      {
        mode: "until-today",
        month: "",
        year: "",
        startDate: "",
        endDate: "",
      },
      new Date("2026-12-19T17:00:00.000Z")
    );
    const result = filterCuentasByPeriod(
      [
        createCuenta("2026-12-18"),
        createCuenta("2026-12-19", { consecutivo: "CC-2026-0002" }),
        createCuenta("2026-12-20", { consecutivo: "CC-2026-0003" }),
      ],
      period
    );

    expect(result.cuentas.map((account) => account.fecha)).toEqual([
      "2026-12-18",
      "2026-12-19",
    ]);
  });

  it("calcula el mes completo incluyendo el 29 de febrero en año bisiesto", () => {
    const period = getPeriod({
      mode: "month",
      month: "2",
      year: "2024",
      startDate: "",
      endDate: "",
    });

    expect(period.startDate).toBe("2024-02-01");
    expect(period.endDate).toBe("2024-02-29");
    expect(period.zipFilename).toBe(
      "cuentas-cobro_2024-02-01_a_2024-02-29.zip"
    );
  });

  it.each([
    ["una semana", "2026-03-02", "2026-03-08", 7],
    ["dos semanas", "2026-03-02", "2026-03-15", 14],
    ["un mes", "2026-03-01", "2026-03-31", 31],
    ["dos meses", "2026-01-01", "2026-02-28", 59],
    ["cruce de año", "2025-12-29", "2026-01-04", 7],
  ])("incluye ambos límites en un periodo de %s", (_, start, end, count) => {
    const period = createRange(start, end);
    const dates = Array.from({ length: Number(count) }, (_, index) => {
      return addDays(start, index);
    });
    const accounts = dates.map((date, index) =>
      createCuenta(date, { consecutivo: `CC-2026-${index + 1}` })
    );

    const result = filterCuentasByPeriod(accounts, period);
    expect(result.cuentas).toHaveLength(Number(count));
    expect(result.cuentas[0].fecha).toBe(start);
    expect(result.cuentas[result.cuentas.length - 1].fecha).toBe(end);
    expect(
      filterCuentasByPeriod(
        [createCuenta(addDays(start, -1)), createCuenta(addDays(end, 1))],
        period
      ).cuentas
    ).toHaveLength(0);
  });

  it("no incluye cuentas anteriores o posteriores al periodo y reporta fechas inválidas", () => {
    const result = filterCuentasByPeriod(
      [
        createCuenta("2026-04-30"),
        createCuenta("2026-05-01", { consecutivo: "CC-2026-0002" }),
        createCuenta("2026-05-31", { consecutivo: "CC-2026-0003" }),
        createCuenta("2026-06-01", { consecutivo: "CC-2026-0004" }),
        createCuenta(null, { consecutivo: "CC-2026-0005" }),
      ],
      createRange("2026-05-01", "2026-05-31")
    );

    expect(result.cuentas.map((account) => account.consecutivo)).toEqual([
      "CC-2026-0002",
      "CC-2026-0003",
    ]);
    expect(result.invalidDateCount).toBe(1);
  });

  it("rechaza fechas inexistentes, incompletas e invertidas", () => {
    const base = {
      month: "",
      year: "",
      startDate: "2026-02-30",
      endDate: "2026-03-01",
    };

    expect(resolveExportPeriod({ ...base, mode: "range" }).ok).toBe(false);
    expect(
      resolveExportPeriod({
        ...base,
        mode: "range",
        startDate: "2026-04-01",
        endDate: "2026-03-31",
      })
    ).toMatchObject({ ok: false });
    expect(
      resolveExportPeriod({
        ...base,
        mode: "month",
        month: "13",
        year: "2026",
      })
    ).toMatchObject({ ok: false });
  });

  it("convierte fechas ISO al día de emisión de Colombia", () => {
    expect(getBogotaDateKey("2026-12-19T02:00:00.000Z")).toBe("2026-12-18");
    expect(getBogotaDateKey("2026-12-19")).toBe("2026-12-19");
  });

  it("sanea caracteres peligrosos y deja una sola extensión PDF", () => {
    const filename = createUniquePdfFilename(
      createCuenta("2026-03-19", {
        cliente: {
          nombre: 'Ácme / Norte: "Especial"?\\*|.pdf',
        },
      }),
      new Set()
    );

    expect(filename).toMatch(
      /^CC-2026-0001_Acme-Norte-Especial-pdf_2026-03-19\.pdf$/
    );
    expect(filename).not.toMatch(/[<>:"/\\|?*\u0000-\u001f]/);
    expect(filename.match(/\.pdf/g)).toHaveLength(1);
  });

  it("acorta nombres largos sin perder consecutivo, fecha ni extensión", () => {
    const filename = createUniquePdfFilename(
      createCuenta("2026-03-19", {
        cliente: { nombre: "Cliente".repeat(100) },
      }),
      new Set()
    );

    expect(filename.length).toBeLessThanOrEqual(180);
    expect(filename.startsWith("CC-2026-0001_")).toBe(true);
    expect(filename.endsWith("_2026-03-19.pdf")).toBe(true);
  });

  it("usa un nombre seguro si el cliente no tiene nombre y evita colisiones", () => {
    const used = new Set<string>();
    const account = createCuenta("2026-03-19", {
      cliente: { nombre: "???" },
    });
    const first = createUniquePdfFilename(account, used);
    const second = createUniquePdfFilename(account, used);

    expect(first).toContain("_cliente_");
    expect(second).toContain("_cliente-2_");
    expect(second.length).toBeLessThanOrEqual(180);
  });

  it("crea un ZIP válido con entradas PDF legibles", async () => {
    const zipBlob = await createCuentaCobroZip([
      {
        name: "CC-2026-0001_Cliente_2026-03-19.pdf",
        blob: new Blob(["pdf-uno"]),
      },
      {
        name: "CC-2026-0002_Cliente-2_2026-03-20.pdf",
        blob: new Blob(["pdf-dos"]),
      },
    ]);
    const zip = await JSZip.loadAsync(zipBlob);

    expect(Object.keys(zip.files).sort()).toEqual([
      "CC-2026-0001_Cliente_2026-03-19.pdf",
      "CC-2026-0002_Cliente-2_2026-03-20.pdf",
    ]);
    expect(
      await zip.file("CC-2026-0001_Cliente_2026-03-19.pdf")?.async("text")
    ).toBe("pdf-uno");
    expect(
      await zip.file("CC-2026-0002_Cliente-2_2026-03-20.pdf")?.async("text")
    ).toBe("pdf-dos");
  });

  it("no crea un ZIP vacío", async () => {
    await expect(createCuentaCobroZip([])).rejects.toThrow(
      "No hay cuentas de cobro para exportar."
    );
  });
});
