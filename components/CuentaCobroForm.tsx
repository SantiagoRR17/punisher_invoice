"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { formatCurrencyCOP } from "@/lib/currency";
import { fetchFirmaDataUrl, fetchQrDataUrl } from "@/lib/brandAssets";
import type {
  AbonoCuentaCobro,
  ClienteCuentaCobro,
  ItemCuentaCobro,
  TipoDocumento,
  TratamientoCliente,
} from "@/models/CuentaCobro";
import styles from "./CuentaCobroForm.module.css";

type TipoAbono = "ninguno" | "50" | "60" | "manual";

interface ItemRow {
  id: number;
  descripcion: string;
  cantidad: string;
  valorUnitario: string;
}

interface ClienteFormState {
  tipoDocumento: TipoDocumento;
  tratamiento: TratamientoCliente;
  nombre: string;
  cedula: string;
  direccion: string;
  celular: string;
}

interface ParsedItem {
  descripcion: string;
  cantidad: number;
  valorUnitario: number;
}

/** Datos de una cotización aprobada para precargar la cuenta de cobro. */
export interface CuentaCobroInicial {
  cliente: ClienteCuentaCobro;
  items: ItemCuentaCobro[];
  abono: number;
  notas?: string;
}

export interface CuentaCobroEdicion {
  consecutivo: string;
  abonos: AbonoCuentaCobro[];
}

interface CuentaCobroFormProps {
  initial?: CuentaCobroInicial;
  edicion?: CuentaCobroEdicion;
}

let nextRowId = 1;

function createEmptyRow(): ItemRow {
  return { id: nextRowId++, descripcion: "", cantidad: "", valorUnitario: "" };
}

function rowsFromItems(items: ItemCuentaCobro[]): ItemRow[] {
  return items.map((item) => ({
    id: nextRowId++,
    descripcion: item.descripcion,
    cantidad: String(item.cantidad),
    valorUnitario: String(item.valorUnitario),
  }));
}

function parsePositiveNumber(value: string): number | null {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

export default function CuentaCobroForm({
  initial,
  edicion,
}: CuentaCobroFormProps = {}) {
  const [cliente, setCliente] = useState<ClienteFormState>(() =>
    initial
      ? { ...initial.cliente }
      : {
          tipoDocumento: "CC",
          tratamiento: "Señora",
          nombre: "",
          cedula: "",
          direccion: "",
          celular: "",
        }
  );
  const [items, setItems] = useState<ItemRow[]>(() =>
    initial && initial.items.length > 0
      ? rowsFromItems(initial.items)
      : [createEmptyRow()]
  );
  const [tipoAbono, setTipoAbono] = useState<TipoAbono>(() =>
    initial && initial.abono > 0 ? "manual" : "ninguno"
  );
  const [abonoManual, setAbonoManual] = useState(() =>
    initial && initial.abono > 0 ? String(initial.abono) : ""
  );
  const [notas, setNotas] = useState(initial?.notas ?? "");
  const [errors, setErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function updateCliente(field: keyof ClienteFormState, value: string) {
    setCliente((prev) => ({ ...prev, [field]: value }));
  }

  function updateItem(
    id: number,
    field: keyof Omit<ItemRow, "id">,
    value: string
  ) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  }

  function addItem() {
    setItems((prev) => [...prev, createEmptyRow()]);
  }

  function removeItem(id: number) {
    setItems((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== id) : prev
    );
  }

  function rowTotal(item: ItemRow): number {
    const cantidad = parsePositiveNumber(item.cantidad);
    const valorUnitario = parsePositiveNumber(item.valorUnitario);
    if (cantidad === null || valorUnitario === null) return 0;
    return cantidad * valorUnitario;
  }

  const totalGeneral = items.reduce((sum, item) => sum + rowTotal(item), 0);
  const abonosRegistrados =
    edicion?.abonos.reduce((sum, abono) => sum + abono.valor, 0) ?? 0;

  function computeAbono(total: number): number {
    if (tipoAbono === "50") return total * 0.5;
    if (tipoAbono === "60") return total * 0.6;
    if (tipoAbono === "manual") return parsePositiveNumber(abonoManual) ?? 0;
    return 0;
  }

  const abonoCalculado = edicion
    ? abonosRegistrados
    : computeAbono(totalGeneral);
  const saldoCalculado = totalGeneral - abonoCalculado;

  function validate(): {
    cliente: ClienteFormState;
    items: ParsedItem[];
    notas: string;
    abonoInicial?: number;
  } | null {
    const newErrors: string[] = [];

    if (!cliente.nombre.trim())
      newErrors.push("El nombre del cliente es obligatorio.");
    if (!cliente.celular.trim())
      newErrors.push("El celular del cliente es obligatorio.");
    if (notas.length > 5000)
      newErrors.push(
        "Las notas adicionales no pueden superar 5000 caracteres."
      );

    const parsedItems: ParsedItem[] = [];
    items.forEach((item, index) => {
      if (!item.descripcion.trim()) {
        newErrors.push(`El ítem ${index + 1} necesita una descripción.`);
        return;
      }
      const cantidad = parsePositiveNumber(item.cantidad);
      if (cantidad === null) {
        newErrors.push(
          `El ítem ${index + 1} necesita una cantidad válida mayor a cero.`
        );
        return;
      }
      const valorUnitario = parsePositiveNumber(item.valorUnitario);
      if (valorUnitario === null) {
        newErrors.push(
          `El ítem ${index + 1} necesita un valor unitario válido mayor a cero.`
        );
        return;
      }
      parsedItems.push({
        descripcion: item.descripcion.trim(),
        cantidad,
        valorUnitario,
      });
    });

    const total = parsedItems.reduce(
      (sum, item) => sum + item.cantidad * item.valorUnitario,
      0
    );

    let abonoInicial = 0;
    if (!edicion) {
      if (tipoAbono === "manual") {
        const manual = parsePositiveNumber(abonoManual);
        if (manual === null) {
          newErrors.push("El valor de abono manual debe ser mayor a cero.");
        } else {
          abonoInicial = manual;
        }
      } else if (tipoAbono === "50") {
        abonoInicial = total * 0.5;
      } else if (tipoAbono === "60") {
        abonoInicial = total * 0.6;
      }
    }

    if (newErrors.length === 0) {
      const pagosAplicados = edicion ? abonosRegistrados : abonoInicial;
      if (pagosAplicados > total) {
        newErrors.push(
          edicion
            ? "El total no puede ser menor que los abonos ya registrados."
            : "El abono no puede ser mayor al total de la cuenta."
        );
      }
    }

    setErrors(newErrors);
    if (newErrors.length > 0) return null;

    return {
      cliente,
      items: parsedItems,
      notas: notas.trim(),
      ...(edicion ? {} : { abonoInicial }),
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccessMessage(null);

    const validated = validate();
    if (!validated) return;

    setIsSubmitting(true);

    try {
      const response = await fetch(
        edicion
          ? `/api/cuentas-cobro/${encodeURIComponent(edicion.consecutivo)}`
          : "/api/cuentas-cobro",
        {
          method: edicion ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(validated),
        }
      );

      const data = (await response.json()) as {
        consecutivo: string;
        total: number;
        saldo: number;
        fecha: string;
        abonos?: AbonoCuentaCobro[];
        error?: string;
      };

      if (!response.ok) {
        setErrors([
          data.error ??
            (edicion
              ? "No se pudo actualizar la cuenta de cobro."
              : "No se pudo guardar la cuenta de cobro. Intenta de nuevo."),
        ]);
        return;
      }

      const [{ pdf }, { default: CuentaCobroPdf }, firmaUrl, qrUrl] =
        await Promise.all([
          import("@react-pdf/renderer"),
          import("@/components/pdf/CuentaCobroPdf"),
          fetchFirmaDataUrl(),
          fetchQrDataUrl(),
        ]);

      const fecha = new Date(data.fecha);
      const blob = await pdf(
        <CuentaCobroPdf
          cuenta={{
            cliente: validated.cliente,
            items: validated.items,
            consecutivo: data.consecutivo,
            fecha,
            total: data.total,
            abonos: edicion
              ? edicion.abonos
              : validated.abonoInicial && validated.abonoInicial > 0
                ? [{ valor: validated.abonoInicial, fecha }]
                : [],
            saldo: data.saldo,
            notas: validated.notas,
          }}
          firmaUrl={firmaUrl}
          qrUrl={qrUrl}
        />
      ).toBlob();

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `cuenta-cobro-${data.consecutivo}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setSuccessMessage(
        edicion
          ? `Cuenta de cobro ${data.consecutivo} actualizada y PDF descargado correctamente.`
          : `Cuenta de cobro ${data.consecutivo} guardada y PDF descargado correctamente.`
      );
    } catch {
      setErrors(["Ocurrió un error inesperado al generar la cuenta de cobro."]);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Datos del cliente</legend>

        <div className={styles.grid}>
          {cliente.tipoDocumento !== "NIT" && (
            <label className={styles.field}>
              <span className={styles.label}>Tratamiento</span>
              <select
                className={styles.input}
                value={cliente.tratamiento}
                onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                  updateCliente("tratamiento", event.target.value)
                }
              >
                <option value="Señora">Señora</option>
                <option value="Señor">Señor</option>
              </select>
            </label>
          )}

          <label className={styles.field}>
            <span className={styles.label}>Nombre completo</span>
            <input
              className={styles.input}
              type="text"
              value={cliente.nombre}
              onChange={(event) => updateCliente("nombre", event.target.value)}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Tipo de documento</span>
            <select
              className={styles.input}
              value={cliente.tipoDocumento}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                updateCliente("tipoDocumento", event.target.value)
              }
            >
              <option value="CC">Cédula</option>
              <option value="NIT">NIT</option>
            </select>
          </label>

          <label className={styles.field}>
            <span className={styles.label}>
              {cliente.tipoDocumento === "NIT" ? "NIT" : "Cédula"}
            </span>
            <input
              className={styles.input}
              type="text"
              value={cliente.cedula}
              onChange={(event) => updateCliente("cedula", event.target.value)}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Dirección</span>
            <input
              className={styles.input}
              type="text"
              value={cliente.direccion}
              onChange={(event) =>
                updateCliente("direccion", event.target.value)
              }
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Celular</span>
            <input
              className={styles.input}
              type="text"
              value={cliente.celular}
              onChange={(event) => updateCliente("celular", event.target.value)}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Ítems</legend>

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Descripción</th>
                <th>Cantidad</th>
                <th>Valor unitario</th>
                <th>Valor total</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={item.id}>
                  <td data-label="Descripción">
                    <textarea
                      className={styles.textarea}
                      aria-label={`Descripción del ítem ${index + 1}`}
                      value={item.descripcion}
                      onChange={(event) =>
                        updateItem(item.id, "descripcion", event.target.value)
                      }
                      rows={2}
                    />
                  </td>
                  <td data-label="Cantidad">
                    <input
                      className={styles.numberInput}
                      aria-label={`Cantidad del ítem ${index + 1}`}
                      type="number"
                      min="0"
                      value={item.cantidad}
                      onChange={(event) =>
                        updateItem(item.id, "cantidad", event.target.value)
                      }
                    />
                  </td>
                  <td data-label="Valor unitario">
                    <input
                      className={styles.numberInput}
                      aria-label={`Valor unitario del ítem ${index + 1}`}
                      type="number"
                      min="0"
                      value={item.valorUnitario}
                      onChange={(event) =>
                        updateItem(item.id, "valorUnitario", event.target.value)
                      }
                    />
                  </td>
                  <td className={styles.rowTotal} data-label="Valor total">
                    {formatCurrencyCOP(rowTotal(item))}
                  </td>
                  <td className={styles.actionCell}>
                    <button
                      type="button"
                      className={styles.removeButton}
                      onClick={() => removeItem(item.id)}
                      disabled={items.length === 1}
                      aria-label={`Eliminar ítem ${index + 1}`}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button type="button" className={styles.addButton} onClick={addItem}>
          + Agregar ítem
        </button>

        <p className={styles.total}>Total: {formatCurrencyCOP(totalGeneral)}</p>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Notas adicionales</legend>
        <label className={styles.field}>
          <span className={styles.label}>
            Notas específicas para el cliente (opcional)
          </span>
          <textarea
            className={styles.textarea}
            aria-label="Notas adicionales"
            maxLength={5000}
            rows={4}
            value={notas}
            onChange={(event) => setNotas(event.target.value)}
          />
        </label>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>
          {edicion ? "Abonos y saldo" : "Abono inicial"}
        </legend>

        {!edicion && (
          <div className={styles.abonoOptions}>
            <label className={styles.radioOption}>
              <input
                type="radio"
                name="tipoAbono"
                value="ninguno"
                checked={tipoAbono === "ninguno"}
                onChange={() => setTipoAbono("ninguno")}
              />
              Ninguno
            </label>
            <label className={styles.radioOption}>
              <input
                type="radio"
                name="tipoAbono"
                value="50"
                checked={tipoAbono === "50"}
                onChange={() => setTipoAbono("50")}
              />
              50%
            </label>
            <label className={styles.radioOption}>
              <input
                type="radio"
                name="tipoAbono"
                value="60"
                checked={tipoAbono === "60"}
                onChange={() => setTipoAbono("60")}
              />
              60%
            </label>
            <label className={styles.radioOption}>
              <input
                type="radio"
                name="tipoAbono"
                value="manual"
                checked={tipoAbono === "manual"}
                onChange={() => setTipoAbono("manual")}
              />
              Valor manual
            </label>
          </div>
        )}

        {!edicion && tipoAbono === "manual" && (
          <label className={styles.field}>
            <span className={styles.label}>Valor del abono</span>
            <input
              className={styles.numberInput}
              type="number"
              min="0"
              value={abonoManual}
              onChange={(event) => setAbonoManual(event.target.value)}
            />
          </label>
        )}

        <div className={styles.resumen}>
          <p>
            {edicion ? "Abonos registrados:" : "Abono:"}{" "}
            {formatCurrencyCOP(abonoCalculado)}
          </p>
          <p className={styles.saldo}>
            Saldo pendiente: {formatCurrencyCOP(saldoCalculado)}
          </p>
        </div>
      </fieldset>

      {errors.length > 0 && (
        <ul className={styles.errors} role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}

      {successMessage && <p className={styles.success}>{successMessage}</p>}

      <button className={styles.submit} type="submit" disabled={isSubmitting}>
        {isSubmitting
          ? edicion
            ? "Guardando cambios..."
            : "Generando..."
          : edicion
            ? "Guardar cambios y descargar PDF"
            : "Descargar PDF"}
      </button>
    </form>
  );
}
