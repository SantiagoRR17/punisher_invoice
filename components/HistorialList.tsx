"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { formatCurrencyCOP } from "@/lib/currency";
import { fetchFirmaDataUrl, fetchQrDataUrl } from "@/lib/brandAssets";
import {
  createCuentaCobroZip,
  createUniquePdfFilename,
  filterCuentasByPeriod,
  getBogotaDateKey,
  resolveExportPeriod,
  type ExportPeriod,
  type PeriodMode,
} from "@/lib/cuentaCobroExport";
import type { ClienteCuentaCobro, ItemCuentaCobro } from "@/models/CuentaCobro";
import styles from "./HistorialList.module.css";

type EstadoFiltro = "todas" | "pendientes" | "pagadas";

interface AbonoApi {
  valor: number;
  fecha: string;
}

interface CuentaCobroApi {
  _id?: string;
  consecutivo: string;
  cliente: ClienteCuentaCobro;
  items: ItemCuentaCobro[];
  total: number;
  abonos: AbonoApi[];
  saldo: number;
  fecha: string;
  notas?: string;
}

interface OpcionesExportacion {
  period: ExportPeriod;
  todas: CuentaCobroApi[];
  conFiltros: CuentaCobroApi[];
  invalidDateCount: number;
  filtrosDescripcion: string;
}

interface ProgresoExportacion {
  fase: "pdf" | "zip";
  actual: number;
  total: number;
  porcentaje: number;
}

function formatFechaCorta(fecha: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeZone: "America/Bogota",
  }).format(new Date(fecha));
}

function getFechaInicialBogota(): string {
  const fecha = getBogotaDateKey(new Date());
  if (!fecha) {
    throw new Error("No se pudo determinar la fecha actual de Colombia.");
  }
  return fecha;
}

function coincideFiltrosActuales(
  cuenta: CuentaCobroApi,
  searchText: string,
  estadoFiltro: EstadoFiltro
): boolean {
  const texto = searchText.trim().toLocaleLowerCase("es-CO");
  const coincideTexto =
    !texto ||
    (cuenta.consecutivo ?? "").toLocaleLowerCase("es-CO").includes(texto) ||
    (cuenta.cliente?.nombre ?? "").toLocaleLowerCase("es-CO").includes(texto);

  const pagada = cuenta.saldo <= 0;
  const coincideEstado =
    estadoFiltro === "todas" ||
    (estadoFiltro === "pagadas" && pagada) ||
    (estadoFiltro === "pendientes" && !pagada);

  return coincideTexto && coincideEstado;
}

export default function HistorialList() {
  const [cuentas, setCuentas] = useState<CuentaCobroApi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoFiltro>("todas");
  const [expandido, setExpandido] = useState<string | null>(null);
  const [abonoInputs, setAbonoInputs] = useState<Record<string, string>>({});
  const [rowMessages, setRowMessages] = useState<Record<string, string>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [busyConsecutivo, setBusyConsecutivo] = useState<string | null>(null);
  const [fechaActual] = useState(getFechaInicialBogota);
  const [modoPeriodo, setModoPeriodo] = useState<PeriodMode>("until-today");
  const [mesPeriodo, setMesPeriodo] = useState(fechaActual.slice(5, 7));
  const [anioPeriodo, setAnioPeriodo] = useState(fechaActual.slice(0, 4));
  const [fechaInicio, setFechaInicio] = useState(
    `${fechaActual.slice(0, 7)}-01`
  );
  const [fechaFin, setFechaFin] = useState(fechaActual);
  const [errorPeriodo, setErrorPeriodo] = useState<string | null>(null);
  const [exportOptions, setExportOptions] =
    useState<OpcionesExportacion | null>(null);
  const [mostrarDialogoExportacion, setMostrarDialogoExportacion] =
    useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportProgress, setExportProgress] =
    useState<ProgresoExportacion | null>(null);

  useEffect(() => {
    fetch("/api/cuentas-cobro")
      .then((response) => {
        if (!response.ok) throw new Error("No se pudo cargar el historial.");
        return response.json();
      })
      .then((data: CuentaCobroApi[]) => setCuentas(data))
      .catch(() =>
        setLoadError("No se pudo cargar el historial de cuentas de cobro.")
      )
      .finally(() => setIsLoading(false));
  }, []);

  const cuentasFiltradas = cuentas.filter((cuenta) =>
    coincideFiltrosActuales(cuenta, searchText, estadoFiltro)
  );

  function abrirDialogoExportacion() {
    setErrorPeriodo(null);
    setExportError(null);
    setExportMessage(null);

    const resolved = resolveExportPeriod({
      mode: modoPeriodo,
      month: mesPeriodo,
      year: anioPeriodo,
      startDate: fechaInicio,
      endDate: fechaFin,
    });
    if (!resolved.ok) {
      setErrorPeriodo(resolved.error);
      return;
    }

    const resultado = filterCuentasByPeriod(cuentas, resolved.period);
    const estadoDescripcion =
      estadoFiltro === "todas"
        ? "todas"
        : estadoFiltro === "pagadas"
          ? "pagadas"
          : "pendientes";
    setExportOptions({
      period: resolved.period,
      todas: resultado.cuentas,
      conFiltros: resultado.cuentas.filter((cuenta) =>
        coincideFiltrosActuales(cuenta, searchText, estadoFiltro)
      ),
      invalidDateCount: resultado.invalidDateCount,
      filtrosDescripcion: `búsqueda: ${searchText.trim() || "ninguna"}; estado: ${estadoDescripcion}`,
    });
    setMostrarDialogoExportacion(true);
  }

  function cerrarDialogoExportacion() {
    if (isExporting) return;
    setMostrarDialogoExportacion(false);
    setExportError(null);
  }

  async function exportarCuentas(scope: "filtered" | "all") {
    if (isExporting || !exportOptions) return;

    const cuentasAExportar =
      scope === "filtered" ? exportOptions.conFiltros : exportOptions.todas;
    if (cuentasAExportar.length === 0) {
      setExportError("No hay cuentas de cobro para exportar en esta opción.");
      return;
    }

    setExportError(null);
    setExportMessage(null);
    setIsExporting(true);
    setExportProgress({
      fase: "pdf",
      actual: 0,
      total: cuentasAExportar.length,
      porcentaje: 0,
    });

    try {
      const [{ pdf }, { default: CuentaCobroPdf }, firmaUrl, qrUrl] =
        await Promise.all([
          import("@react-pdf/renderer"),
          import("@/components/pdf/CuentaCobroPdf"),
          fetchFirmaDataUrl(),
          fetchQrDataUrl(),
        ]);

      const archivos: Array<{ name: string; blob: Blob }> = [];
      const nombresUsados = new Set<string>();

      for (const [index, cuenta] of cuentasAExportar.entries()) {
        setExportProgress({
          fase: "pdf",
          actual: index + 1,
          total: cuentasAExportar.length,
          porcentaje: Math.round(((index + 1) / cuentasAExportar.length) * 100),
        });

        const archivo = await pdf(
          <CuentaCobroPdf
            cuenta={{
              cliente: cuenta.cliente,
              items: cuenta.items,
              consecutivo: cuenta.consecutivo,
              fecha: new Date(cuenta.fecha),
              total: cuenta.total,
              abonos: cuenta.abonos.map((abono) => ({
                valor: abono.valor,
                fecha: new Date(abono.fecha),
              })),
              saldo: cuenta.saldo,
              notas: cuenta.notas,
            }}
            firmaUrl={firmaUrl}
            qrUrl={qrUrl}
          />
        ).toBlob();

        archivos.push({
          name: createUniquePdfFilename(cuenta, nombresUsados),
          blob: archivo,
        });
      }

      const zipBlob = await createCuentaCobroZip(archivos, (porcentaje) => {
        setExportProgress({
          fase: "zip",
          actual: cuentasAExportar.length,
          total: cuentasAExportar.length,
          porcentaje: Math.round(porcentaje),
        });
      });

      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");
      try {
        link.href = url;
        link.download = exportOptions.period.zipFilename;
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }

      setMostrarDialogoExportacion(false);
      setExportMessage(
        `ZIP descargado: ${exportOptions.period.zipFilename} (${cuentasAExportar.length} PDF).`
      );
    } catch (error) {
      const detalle =
        error instanceof Error
          ? error.message
          : "Ocurrió un error inesperado durante la exportación.";
      setExportError(`No se pudo completar el ZIP. ${detalle}`);
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  }

  async function registrarAbono(consecutivo: string, valor: number) {
    setRowErrors((prev) => ({ ...prev, [consecutivo]: "" }));
    setRowMessages((prev) => ({ ...prev, [consecutivo]: "" }));
    setBusyConsecutivo(consecutivo);

    try {
      const response = await fetch(`/api/cuentas-cobro/${consecutivo}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ valor }),
      });

      const data = await response.json();

      if (!response.ok) {
        setRowErrors((prev) => ({
          ...prev,
          [consecutivo]: data.error ?? "No se pudo registrar el abono.",
        }));
        return;
      }

      setCuentas((prev) =>
        prev.map((c) => (c.consecutivo === consecutivo ? data : c))
      );
      setAbonoInputs((prev) => ({ ...prev, [consecutivo]: "" }));
      setRowMessages((prev) => ({
        ...prev,
        [consecutivo]: "Abono registrado correctamente.",
      }));
    } catch {
      setRowErrors((prev) => ({
        ...prev,
        [consecutivo]: "Ocurrió un error inesperado.",
      }));
    } finally {
      setBusyConsecutivo(null);
    }
  }

  function handleRegistrarAbonoManual(cuenta: CuentaCobroApi) {
    const valor = Number(abonoInputs[cuenta.consecutivo]);
    if (!Number.isFinite(valor) || valor <= 0) {
      setRowErrors((prev) => ({
        ...prev,
        [cuenta.consecutivo]: "Ingresa un valor de abono válido mayor a cero.",
      }));
      return;
    }
    if (valor > cuenta.saldo) {
      setRowErrors((prev) => ({
        ...prev,
        [cuenta.consecutivo]: "El abono no puede ser mayor al saldo pendiente.",
      }));
      return;
    }
    registrarAbono(cuenta.consecutivo, valor);
  }

  async function handleDescargarPdf(cuenta: CuentaCobroApi) {
    const [{ pdf }, { default: CuentaCobroPdf }, firmaUrl, qrUrl] =
      await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/pdf/CuentaCobroPdf"),
        fetchFirmaDataUrl(),
        fetchQrDataUrl(),
      ]);

    const blob = await pdf(
      <CuentaCobroPdf
        cuenta={{
          cliente: cuenta.cliente,
          items: cuenta.items,
          consecutivo: cuenta.consecutivo,
          fecha: new Date(cuenta.fecha),
          total: cuenta.total,
          abonos: cuenta.abonos.map((abono) => ({
            valor: abono.valor,
            fecha: new Date(abono.fecha),
          })),
          saldo: cuenta.saldo,
          notas: cuenta.notas,
        }}
        firmaUrl={firmaUrl}
        qrUrl={qrUrl}
      />
    ).toBlob();

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cuenta-cobro-${cuenta.consecutivo}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  if (isLoading) {
    return <p className={styles.info}>Cargando historial...</p>;
  }

  if (loadError) {
    return (
      <p className={styles.info} role="alert">
        {loadError}
      </p>
    );
  }

  return (
    <div className={styles.container}>
      <section
        className={styles.exportPanel}
        aria-labelledby="export-period-title"
      >
        <div>
          <h2 className={styles.exportTitle} id="export-period-title">
            Exportar cuentas de cobro
          </h2>
          <p className={styles.exportDescription}>
            Descarga los PDF de un periodo en un solo archivo ZIP.
          </p>
        </div>

        <fieldset className={styles.periodOptions}>
          <legend>Periodo de descarga</legend>
          <label className={styles.periodOption}>
            <input
              type="radio"
              name="exportPeriod"
              checked={modoPeriodo === "until-today"}
              onChange={() => {
                setModoPeriodo("until-today");
                setErrorPeriodo(null);
              }}
            />
            Todas hasta hoy
          </label>
          <label className={styles.periodOption}>
            <input
              type="radio"
              name="exportPeriod"
              checked={modoPeriodo === "month"}
              onChange={() => {
                setModoPeriodo("month");
                setErrorPeriodo(null);
              }}
            />
            Un mes
          </label>
          <label className={styles.periodOption}>
            <input
              type="radio"
              name="exportPeriod"
              checked={modoPeriodo === "range"}
              onChange={() => {
                setModoPeriodo("range");
                setErrorPeriodo(null);
              }}
            />
            Rango personalizado
          </label>
        </fieldset>

        {modoPeriodo === "month" && (
          <div className={styles.periodFields}>
            <label className={styles.periodField}>
              <span>Mes</span>
              <select
                value={mesPeriodo}
                onChange={(event) => {
                  setMesPeriodo(event.target.value);
                  setErrorPeriodo(null);
                }}
              >
                {Array.from({ length: 12 }, (_, index) => {
                  const month = String(index + 1).padStart(2, "0");
                  const name = new Intl.DateTimeFormat("es-CO", {
                    month: "long",
                    timeZone: "UTC",
                  }).format(new Date(Date.UTC(2024, index, 15, 12)));
                  return (
                    <option key={month} value={month}>
                      {name}
                    </option>
                  );
                })}
              </select>
            </label>
            <label className={styles.periodField}>
              <span>Año</span>
              <input
                type="number"
                min="1900"
                max="9999"
                value={anioPeriodo}
                onChange={(event) => {
                  setAnioPeriodo(event.target.value);
                  setErrorPeriodo(null);
                }}
              />
            </label>
          </div>
        )}

        {modoPeriodo === "range" && (
          <div className={styles.periodFields}>
            <label className={styles.periodField}>
              <span>Desde</span>
              <input
                type="date"
                value={fechaInicio}
                onChange={(event) => {
                  setFechaInicio(event.target.value);
                  setErrorPeriodo(null);
                }}
              />
            </label>
            <label className={styles.periodField}>
              <span>Hasta</span>
              <input
                type="date"
                value={fechaFin}
                onChange={(event) => {
                  setFechaFin(event.target.value);
                  setErrorPeriodo(null);
                }}
              />
            </label>
          </div>
        )}

        <button
          type="button"
          className={styles.exportButton}
          onClick={abrirDialogoExportacion}
          disabled={isExporting}
        >
          Exportar ZIP
        </button>
        {errorPeriodo && (
          <p className={styles.error} role="alert">
            {errorPeriodo}
          </p>
        )}
        {exportMessage && (
          <p className={styles.success} role="status">
            {exportMessage}
          </p>
        )}
      </section>

      <div className={styles.filters}>
        <input
          className={styles.searchInput}
          type="text"
          placeholder="Buscar por consecutivo o cliente"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <div className={styles.estadoOptions}>
          <label className={styles.radioOption}>
            <input
              type="radio"
              name="estadoFiltro"
              checked={estadoFiltro === "todas"}
              onChange={() => setEstadoFiltro("todas")}
            />
            Todas
          </label>
          <label className={styles.radioOption}>
            <input
              type="radio"
              name="estadoFiltro"
              checked={estadoFiltro === "pendientes"}
              onChange={() => setEstadoFiltro("pendientes")}
            />
            Pendientes
          </label>
          <label className={styles.radioOption}>
            <input
              type="radio"
              name="estadoFiltro"
              checked={estadoFiltro === "pagadas"}
              onChange={() => setEstadoFiltro("pagadas")}
            />
            Pagadas
          </label>
        </div>
      </div>

      {cuentasFiltradas.length === 0 ? (
        <p className={styles.info}>
          No hay cuentas de cobro que coincidan con la búsqueda.
        </p>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Consecutivo</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Saldo</th>
                <th>Estado</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {cuentasFiltradas.map((cuenta) => {
                const pagada = cuenta.saldo <= 0;
                const estaExpandido = expandido === cuenta.consecutivo;

                return (
                  <Fragment key={cuenta.consecutivo}>
                    <tr>
                      <td data-label="Consecutivo">{cuenta.consecutivo}</td>
                      <td data-label="Cliente">{cuenta.cliente.nombre}</td>
                      <td data-label="Fecha">
                        {formatFechaCorta(cuenta.fecha)}
                      </td>
                      <td data-label="Total">
                        {formatCurrencyCOP(cuenta.total)}
                      </td>
                      <td data-label="Saldo">
                        {formatCurrencyCOP(cuenta.saldo)}
                      </td>
                      <td data-label="Estado">
                        <span
                          className={
                            pagada ? styles.badgePagada : styles.badgePendiente
                          }
                        >
                          {pagada ? "Pagada" : "Pendiente"}
                        </span>
                      </td>
                      <td className={styles.actions}>
                        <button
                          type="button"
                          className={styles.linkButton}
                          onClick={() =>
                            setExpandido(
                              estaExpandido ? null : cuenta.consecutivo
                            )
                          }
                        >
                          {estaExpandido ? "Ocultar" : "Ver detalle"}
                        </button>
                        <button
                          type="button"
                          className={styles.linkButton}
                          onClick={() => handleDescargarPdf(cuenta)}
                        >
                          Descargar PDF
                        </button>
                        <Link
                          className={styles.linkButton}
                          href={`/cuenta-cobro/${encodeURIComponent(cuenta.consecutivo)}/editar`}
                        >
                          Editar
                        </Link>
                      </td>
                    </tr>

                    {estaExpandido && (
                      <tr>
                        <td colSpan={7} className={styles.detailCell}>
                          <div className={styles.detailContent}>
                            <table className={styles.itemsTable}>
                              <thead>
                                <tr>
                                  <th>Descripción</th>
                                  <th>Cantidad</th>
                                  <th>Valor unitario</th>
                                  <th>Valor total</th>
                                </tr>
                              </thead>
                              <tbody>
                                {cuenta.items.map((item, index) => (
                                  <tr key={index}>
                                    <td data-label="Descripción">
                                      {item.descripcion}
                                    </td>
                                    <td data-label="Cantidad">
                                      {item.cantidad}
                                    </td>
                                    <td data-label="Valor unitario">
                                      {formatCurrencyCOP(item.valorUnitario)}
                                    </td>
                                    <td data-label="Valor total">
                                      {formatCurrencyCOP(
                                        item.cantidad * item.valorUnitario
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            {cuenta.notas?.trim() && (
                              <p className={styles.info}>
                                Notas adicionales: {cuenta.notas}
                              </p>
                            )}

                            <div className={styles.abonosBlock}>
                              <h3 className={styles.abonosTitle}>
                                Abonos registrados
                              </h3>
                              {cuenta.abonos.length === 0 ? (
                                <p className={styles.info}>
                                  Sin abonos registrados todavía.
                                </p>
                              ) : (
                                <ul className={styles.abonosList}>
                                  {cuenta.abonos.map((abono, index) => (
                                    <li key={index}>
                                      {formatCurrencyCOP(abono.valor)} —{" "}
                                      {formatFechaCorta(abono.fecha)}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>

                            {!pagada && (
                              <div className={styles.abonoForm}>
                                <label className={styles.field}>
                                  <span className={styles.label}>
                                    Nuevo abono
                                  </span>
                                  <input
                                    className={styles.numberInput}
                                    type="number"
                                    min="0"
                                    value={
                                      abonoInputs[cuenta.consecutivo] ?? ""
                                    }
                                    onChange={(event) =>
                                      setAbonoInputs((prev) => ({
                                        ...prev,
                                        [cuenta.consecutivo]:
                                          event.target.value,
                                      }))
                                    }
                                  />
                                </label>
                                <button
                                  type="button"
                                  className={styles.secondaryButton}
                                  disabled={
                                    busyConsecutivo === cuenta.consecutivo
                                  }
                                  onClick={() =>
                                    handleRegistrarAbonoManual(cuenta)
                                  }
                                >
                                  Registrar abono
                                </button>
                                <button
                                  type="button"
                                  className={styles.primaryButton}
                                  disabled={
                                    busyConsecutivo === cuenta.consecutivo
                                  }
                                  onClick={() =>
                                    registrarAbono(
                                      cuenta.consecutivo,
                                      cuenta.saldo
                                    )
                                  }
                                >
                                  Marcar como pagada
                                </button>
                              </div>
                            )}

                            {rowErrors[cuenta.consecutivo] && (
                              <p className={styles.error} role="alert">
                                {rowErrors[cuenta.consecutivo]}
                              </p>
                            )}
                            {rowMessages[cuenta.consecutivo] && (
                              <p className={styles.success}>
                                {rowMessages[cuenta.consecutivo]}
                              </p>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {mostrarDialogoExportacion && exportOptions && (
        <div className={styles.modalBackdrop}>
          <section
            className={styles.exportDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-dialog-title"
            onKeyDown={(event) => {
              if (event.key === "Escape") cerrarDialogoExportacion();
            }}
          >
            <h2 id="export-dialog-title">¿Qué cuentas deseas incluir?</h2>
            <p>Periodo: {exportOptions.period.label}.</p>
            <p>Filtros actuales: {exportOptions.filtrosDescripcion}.</p>

            {exportOptions.invalidDateCount > 0 && (
              <p className={styles.warning} role="alert">
                {exportOptions.invalidDateCount} cuenta(s) no tienen una fecha
                válida y no se incluirán.
              </p>
            )}

            {exportOptions.todas.length === 0 && (
              <p className={styles.info} role="status">
                No hay cuentas de cobro en este periodo.
              </p>
            )}

            {isExporting && exportProgress ? (
              <div className={styles.progressBlock} aria-live="polite">
                <p>
                  {exportProgress.fase === "pdf"
                    ? `Generando PDF ${exportProgress.actual} de ${exportProgress.total}...`
                    : `Comprimiendo ZIP: ${exportProgress.porcentaje}%`}
                </p>
                <progress
                  aria-label="Progreso de exportación"
                  value={exportProgress.porcentaje}
                  max="100"
                />
              </div>
            ) : (
              <div className={styles.exportChoices}>
                <button
                  type="button"
                  className={styles.exportChoiceButton}
                  onClick={() => exportarCuentas("filtered")}
                  disabled={exportOptions.conFiltros.length === 0}
                  autoFocus={exportOptions.conFiltros.length > 0}
                >
                  Respetar filtros actuales ({exportOptions.conFiltros.length})
                </button>
                <button
                  type="button"
                  className={styles.exportChoiceButton}
                  onClick={() => exportarCuentas("all")}
                  disabled={exportOptions.todas.length === 0}
                  autoFocus={
                    exportOptions.conFiltros.length === 0 &&
                    exportOptions.todas.length > 0
                  }
                >
                  Todas las cuentas del periodo ({exportOptions.todas.length})
                </button>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={cerrarDialogoExportacion}
                  autoFocus={exportOptions.todas.length === 0}
                >
                  Cancelar
                </button>
              </div>
            )}

            {exportError && (
              <p className={styles.error} role="alert">
                {exportError}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
