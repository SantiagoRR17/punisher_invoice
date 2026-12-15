import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  AbonosExcedenTotalError,
  CuentaCobroNoEncontradaError,
  SaldoInsuficienteError,
  registrarAbono,
  updateCuentaCobro,
} from "@/services/cuentaCobroService";
import type { ClienteCuentaCobro, ItemCuentaCobro } from "@/models/CuentaCobro";

const MAX_TEXTO = 200;
const MAX_DESCRIPCION = 5000;
const MAX_ITEMS = 50;
const MAX_CANTIDAD = 10_000;
const MAX_VALOR_UNITARIO = 1_000_000_000;
const MAX_NOTAS = 5000;

function isValidCliente(cliente: unknown): cliente is ClienteCuentaCobro {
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

function isValidItems(items: unknown): items is ItemCuentaCobro[] {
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

function isValidNotas(notas: unknown): notas is string | undefined {
  return (
    notas === undefined ||
    (typeof notas === "string" && notas.length <= MAX_NOTAS)
  );
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ consecutivo: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { consecutivo } = await params;
  const body = await request.json().catch(() => null);

  if (
    !body ||
    !isValidCliente(body.cliente) ||
    !isValidItems(body.items) ||
    !isValidNotas(body.notas)
  ) {
    return NextResponse.json(
      { error: "Datos de la cuenta de cobro inválidos." },
      { status: 400 }
    );
  }

  try {
    const cuenta = await updateCuentaCobro(consecutivo, {
      cliente: body.cliente,
      items: body.items,
      notas: body.notas ?? "",
    });
    return NextResponse.json(cuenta);
  } catch (error) {
    if (error instanceof CuentaCobroNoEncontradaError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof AbonosExcedenTotalError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ consecutivo: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { consecutivo } = await params;
  const body = await request.json().catch(() => null);
  const valor = body?.valor;

  if (typeof valor !== "number" || !Number.isFinite(valor) || valor <= 0) {
    return NextResponse.json(
      { error: "El valor del abono debe ser mayor a cero." },
      { status: 400 }
    );
  }

  try {
    const cuenta = await registrarAbono(consecutivo, valor);
    return NextResponse.json(cuenta);
  } catch (error) {
    if (error instanceof CuentaCobroNoEncontradaError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof SaldoInsuficienteError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
