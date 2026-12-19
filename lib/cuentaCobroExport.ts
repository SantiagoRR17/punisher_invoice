import type { CuentaCobro } from "@/models/CuentaCobro";

const TIME_ZONE = "America/Bogota";
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
export const MAX_PDF_FILENAME_LENGTH = 180;

export type PeriodMode = "until-today" | "month" | "range";

export interface PeriodInput {
  mode: PeriodMode;
  month: string;
  year: string;
  startDate: string;
  endDate: string;
}

export interface ExportPeriod {
  startDate: string | null;
  endDate: string;
  label: string;
  zipFilename: string;
}

export type PeriodResolution =
  { ok: true; period: ExportPeriod } | { ok: false; error: string };

export interface ExportableCuenta {
  consecutivo: string;
  cliente: Pick<CuentaCobro["cliente"], "nombre">;
  fecha: Date | string | null | undefined;
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function isValidDateKey(value: string): boolean {
  const match = DATE_KEY_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function getBogotaDateKey(value: Date | string): string | null {
  if (typeof value === "string" && isValidDateKey(value)) return value;

  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return null;

  const parts = dateFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) return null;

  const key = `${year.padStart(4, "0")}-${month}-${day}`;
  return isValidDateKey(key) ? key : null;
}

function displayDate(dateKey: string): string {
  const [, year, month, day] = DATE_KEY_PATTERN.exec(dateKey) ?? [];
  if (!year || !month || !day) {
    throw new Error("La fecha del periodo no es válida.");
  }
  return `${day}/${month}/${year}`;
}

export function resolveExportPeriod(
  input: PeriodInput,
  now: Date = new Date()
): PeriodResolution {
  let startDate: string | null;
  let endDate: string;
  let label: string;
  let zipFilename: string;

  if (input.mode === "until-today") {
    const today = getBogotaDateKey(now);
    if (!today) {
      return { ok: false, error: "No se pudo determinar la fecha de hoy." };
    }
    startDate = null;
    endDate = today;
    label = `Todas hasta ${displayDate(today)}`;
    zipFilename = `cuentas-cobro_hasta-${today}.zip`;
  } else if (input.mode === "month") {
    const month = Number(input.month);
    const year = Number(input.year);
    if (
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isInteger(year) ||
      year < 1900 ||
      year > 9999
    ) {
      return {
        ok: false,
        error: "Selecciona un mes y un año válidos.",
      };
    }
    startDate = `${year}-${String(month).padStart(2, "0")}-01`;
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    endDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    const monthName = new Intl.DateTimeFormat("es-CO", {
      month: "long",
      timeZone: TIME_ZONE,
    }).format(new Date(Date.UTC(year, month - 1, 15, 12)));
    label = `${monthName} de ${year}`;
    zipFilename = `cuentas-cobro_${startDate}_a_${endDate}.zip`;
  } else {
    if (!isValidDateKey(input.startDate) || !isValidDateKey(input.endDate)) {
      return {
        ok: false,
        error: "Ingresa fechas válidas para el periodo.",
      };
    }
    if (input.startDate > input.endDate) {
      return {
        ok: false,
        error: "La fecha inicial no puede ser posterior a la fecha final.",
      };
    }
    startDate = input.startDate;
    endDate = input.endDate;
    label = `Del ${displayDate(startDate)} al ${displayDate(endDate)}`;
    zipFilename = `cuentas-cobro_${startDate}_a_${endDate}.zip`;
  }

  return {
    ok: true,
    period: { startDate, endDate, label, zipFilename },
  };
}

export function filterCuentasByPeriod<T extends ExportableCuenta>(
  cuentas: T[],
  period: ExportPeriod
): { cuentas: T[]; invalidDateCount: number } {
  let invalidDateCount = 0;
  const filtered = cuentas.filter((cuenta) => {
    const dateKey = cuenta.fecha ? getBogotaDateKey(cuenta.fecha) : null;
    if (!dateKey) {
      invalidDateCount += 1;
      return false;
    }
    return (
      dateKey <= period.endDate &&
      (period.startDate === null || dateKey >= period.startDate)
    );
  });

  return { cuentas: filtered, invalidDateCount };
}

function normalizeFilenamePart(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildPdfFilename(
  cuenta: ExportableCuenta,
  duplicateSuffix: string
): string {
  const consecutivo = normalizeFilenamePart(cuenta.consecutivo);
  if (!consecutivo) {
    throw new Error(
      "Una cuenta no tiene un consecutivo válido para nombrar el PDF."
    );
  }

  const dateKey = cuenta.fecha ? getBogotaDateKey(cuenta.fecha) : null;
  if (!dateKey) {
    throw new Error(
      `La cuenta ${cuenta.consecutivo} no tiene una fecha de emisión válida.`
    );
  }

  const fixedPartsLength =
    consecutivo.length + dateKey.length + 2 + 4 + duplicateSuffix.length;
  const clientNameLength = MAX_PDF_FILENAME_LENGTH - fixedPartsLength;
  if (clientNameLength < 1) {
    throw new Error(
      `El consecutivo ${cuenta.consecutivo} es demasiado largo para el nombre del archivo.`
    );
  }

  const normalizedName =
    normalizeFilenamePart(cuenta.cliente.nombre) || "cliente";
  const baseNameLength = clientNameLength - duplicateSuffix.length;
  if (baseNameLength < 1) {
    throw new Error("No hay espacio suficiente para un nombre PDF único.");
  }
  const clientName =
    (normalizedName.slice(0, baseNameLength).replace(/-+$/g, "") ||
      "cliente".slice(0, baseNameLength)) + duplicateSuffix;
  const filename = `${consecutivo}_${clientName}_${dateKey}.pdf`;

  if (filename.length > MAX_PDF_FILENAME_LENGTH) {
    throw new Error("No se pudo limitar la longitud del nombre del PDF.");
  }
  return filename;
}

export function createUniquePdfFilename(
  cuenta: ExportableCuenta,
  usedFilenames: Set<string>
): string {
  let duplicateNumber = 1;
  while (duplicateNumber < Number.MAX_SAFE_INTEGER) {
    const suffix = duplicateNumber === 1 ? "" : `-${duplicateNumber}`;
    const filename = buildPdfFilename(cuenta, suffix);
    const normalizedFilename = filename.toLowerCase();
    if (!usedFilenames.has(normalizedFilename)) {
      usedFilenames.add(normalizedFilename);
      return filename;
    }
    duplicateNumber += 1;
  }

  throw new Error("No se pudo crear un nombre único para un PDF.");
}

export async function createCuentaCobroZip(
  files: Array<{ name: string; blob: Blob }>,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  if (files.length === 0) {
    throw new Error("No hay cuentas de cobro para exportar.");
  }

  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const file of files) {
    zip.file(file.name, file.blob);
  }

  return zip.generateAsync(
    { type: "blob", compression: "STORE" },
    ({ percent }) => onProgress?.(percent)
  );
}
