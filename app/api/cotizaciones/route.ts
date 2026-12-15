import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { listCotizaciones, saveCotizacion } from "@/services/cotizacionService";
import type { ClienteCotizacion, ItemCotizacion } from "@/models/Cotizacion";

const MAX_TEXTO = 200;
const MAX_DESCRIPCION = 5000;
const MAX_ITEMS = 50;
const MAX_CANTIDAD = 10_000;
const MAX_VALOR_UNITARIO = 1_000_000_000;
const MAX_NOTAS = 5000;

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const cotizaciones = await listCotizaciones();
  return NextResponse.json(cotizaciones);
}

function isValidCliente(cliente: unknown): cliente is ClienteCotizacion {
  if (!cliente || typeof cliente !== "object") return false;
  const c = cliente as Record<string, unknown>;

  return (
    (c.tipoDocumento === "CC" || c.tipoDocumento === "NIT") &&
    (c.tratamiento === "Señor" || c.tratamiento === "Señora") &&
    typeof c.nombre === "string" &&
    c.nombre.trim().length > 0 &&
    c.nombre.length <= MAX_TEXTO &&
    typeof c.cedula === "string" &&
    c.cedula.length <= MAX_TEXTO &&
    typeof c.direccion === "string" &&
    c.direccion.length <= MAX_TEXTO &&
    typeof c.celular === "string" &&
    c.celular.trim().length > 0 &&
    c.celular.length <= MAX_TEXTO
  );
}

function isValidItems(items: unknown): items is ItemCotizacion[] {
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS)
    return false;

  return items.every((item) => {
    if (!item || typeof item !== "object") return false;
    const i = item as Record<string, unknown>;

    return (
      typeof i.descripcion === "string" &&
      i.descripcion.trim().length > 0 &&
      i.descripcion.length <= MAX_DESCRIPCION &&
      typeof i.cantidad === "number" &&
      Number.isFinite(i.cantidad) &&
      i.cantidad > 0 &&
      i.cantidad <= MAX_CANTIDAD &&
      typeof i.valorUnitario === "number" &&
      Number.isFinite(i.valorUnitario) &&
      i.valorUnitario > 0 &&
      i.valorUnitario <= MAX_VALOR_UNITARIO
    );
  });
}

function isValidAbono(abono: unknown): abono is number {
  return typeof abono === "number" && Number.isFinite(abono) && abono >= 0;
}

function isValidNotas(notas: unknown): notas is string | undefined {
  return (
    notas === undefined ||
    (typeof notas === "string" && notas.length <= MAX_NOTAS)
  );
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);

  if (
    !body ||
    !isValidCliente(body.cliente) ||
    !isValidItems(body.items) ||
    !isValidAbono(body.abono) ||
    !isValidNotas(body.notas)
  ) {
    return NextResponse.json(
      { error: "Datos de la cotización inválidos." },
      { status: 400 }
    );
  }

  const items = body.items as ItemCotizacion[];
  const total = items.reduce(
    (sum, item) => sum + item.cantidad * item.valorUnitario,
    0
  );

  if (body.abono > total) {
    return NextResponse.json(
      { error: "El abono no puede ser mayor al total de la cotización." },
      { status: 400 }
    );
  }

  const cotizacion = await saveCotizacion({
    cliente: body.cliente,
    items,
    abono: body.abono,
    notas: body.notas ?? "",
  });

  return NextResponse.json(cotizacion, { status: 201 });
}
