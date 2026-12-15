import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CuentaCobroForm from "@/components/CuentaCobroForm";

vi.mock("@react-pdf/renderer", () => ({
  pdf: () => ({
    toBlob: async () => new Blob(["pdf"], { type: "application/pdf" }),
  }),
  Document: () => null,
  Page: () => null,
  View: () => null,
  Text: () => null,
  Svg: () => null,
  Path: () => null,
  StyleSheet: { create: (styles: unknown) => styles },
}));

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  URL.createObjectURL = vi.fn(() => "blob:mock-url");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.restoreAllMocks();
});

async function fillCliente(user: ReturnType<typeof userEvent.setup>) {
  await user.type(
    screen.getByLabelText("Nombre completo"),
    "Nohora Stella Coronado"
  );
  await user.type(screen.getByLabelText("Cédula"), "51607476");
  await user.type(screen.getByLabelText("Dirección"), "Cl 74a #78 16");
  await user.type(screen.getByLabelText("Celular"), "300 123 4567");
}

describe("CuentaCobroForm", () => {
  it("muestra los campos del cliente, un ítem inicial y las opciones de abono", () => {
    render(<CuentaCobroForm />);

    expect(screen.getByLabelText("Nombre completo")).toBeInTheDocument();
    expect(screen.getByLabelText("Descripción del ítem 1")).toBeInTheDocument();
    expect(screen.getByText("Ninguno")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("60%")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Descargar PDF" })
    ).toBeInTheDocument();
  });

  it("calcula el abono del 50% y el saldo pendiente en vivo", async () => {
    const user = userEvent.setup();
    render(<CuentaCobroForm />);

    await user.type(screen.getByLabelText("Cantidad del ítem 1"), "1");
    await user.type(screen.getByLabelText("Valor unitario del ítem 1"), "1000");
    await user.click(screen.getByText("50%"));

    await waitFor(() => {
      expect(screen.getByText(/Abono: \$ 500,00/)).toBeInTheDocument();
      expect(
        screen.getByText(/Saldo pendiente: \$ 500,00/)
      ).toBeInTheDocument();
    });
  });

  it("muestra el campo de valor manual solo cuando se elige esa opción", async () => {
    const user = userEvent.setup();
    render(<CuentaCobroForm />);

    expect(screen.queryByLabelText("Valor del abono")).not.toBeInTheDocument();

    await user.click(screen.getByText("Valor manual"));

    expect(screen.getByLabelText("Valor del abono")).toBeInTheDocument();
  });

  it("muestra errores de validación cuando faltan datos obligatorios", async () => {
    const user = userEvent.setup();
    render(<CuentaCobroForm />);

    await user.click(screen.getByRole("button", { name: "Descargar PDF" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("El nombre del cliente es obligatorio.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("guarda la cuenta de cobro y descarga el PDF cuando los datos son válidos", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        consecutivo: "CC-2026-0001",
        total: 1000,
        saldo: 1000,
        fecha: new Date().toISOString(),
      }),
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    const user = userEvent.setup();
    render(<CuentaCobroForm />);

    await fillCliente(user);
    await user.type(
      screen.getByLabelText("Descripción del ítem 1"),
      "Mantenimiento"
    );
    await user.type(screen.getByLabelText("Cantidad del ítem 1"), "1");
    await user.type(screen.getByLabelText("Valor unitario del ítem 1"), "1000");
    await user.type(
      screen.getByLabelText("Notas adicionales"),
      "Entregar en portería."
    );

    await user.click(screen.getByRole("button", { name: "Descargar PDF" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cuentas-cobro",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"notas":"Entregar en portería."'),
        })
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText(
          "Cuenta de cobro CC-2026-0001 guardada y PDF descargado correctamente."
        )
      ).toBeInTheDocument();
    });

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it("precarga cliente, ítems y abono desde una cotización (initial)", () => {
    render(
      <CuentaCobroForm
        initial={{
          cliente: {
            tipoDocumento: "CC",
            tratamiento: "Señora",
            nombre: "Cliente Precargado",
            cedula: "51607476",
            direccion: "Cl 74a #78 16",
            celular: "300 123 4567",
          },
          items: [
            {
              descripcion: "Reja precargada",
              cantidad: 3,
              valorUnitario: 2000,
            },
          ],
          abono: 1500,
        }}
      />
    );

    expect(screen.getByLabelText("Nombre completo")).toHaveValue(
      "Cliente Precargado"
    );
    expect(screen.getByLabelText("Descripción del ítem 1")).toHaveValue(
      "Reja precargada"
    );
    expect(screen.getByLabelText("Cantidad del ítem 1")).toHaveValue(3);
    // El abono se recompone como valor manual con el monto de la cotización.
    expect(screen.getByLabelText("Valor del abono")).toHaveValue(1500);
    expect(screen.getByText(/Abono: \$ 1.500,00/)).toBeInTheDocument();
  });

  it("edita una cuenta preservando abonos y permite corregir notas", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        consecutivo: "CC-2026-0001",
        total: 1000,
        saldo: 700,
        fecha: new Date().toISOString(),
      }),
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    const user = userEvent.setup();
    render(
      <CuentaCobroForm
        initial={{
          cliente: {
            tipoDocumento: "CC",
            tratamiento: "Señora",
            nombre: "Cliente guardado",
            cedula: "51607476",
            direccion: "Cl 74a #78 16",
            celular: "300 123 4567",
          },
          items: [{ descripcion: "Reja", cantidad: 1, valorUnitario: 1000 }],
          abono: 0,
          notas: "Nota anterior",
        }}
        edicion={{
          consecutivo: "CC-2026-0001",
          abonos: [{ valor: 300, fecha: new Date("2026-01-01") }],
        }}
      />
    );

    expect(screen.getByLabelText("Notas adicionales")).toHaveValue(
      "Nota anterior"
    );
    expect(
      screen.getByText(/Abonos registrados: \$ 300,00/)
    ).toBeInTheDocument();
    expect(screen.queryByText("Abono inicial")).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText("Notas adicionales"));
    await user.type(
      screen.getByLabelText("Notas adicionales"),
      "Nota corregida"
    );
    await user.click(
      screen.getByRole("button", { name: "Guardar cambios y descargar PDF" })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cuentas-cobro/CC-2026-0001",
        expect.objectContaining({
          method: "PUT",
          body: expect.stringContaining('"notas":"Nota corregida"'),
        })
      );
    });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty(
      "abonoInicial"
    );
    await waitFor(() => {
      expect(
        screen.getByText(
          "Cuenta de cobro CC-2026-0001 actualizada y PDF descargado correctamente."
        )
      ).toBeInTheDocument();
    });
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it("rechaza en el formulario un total menor a los abonos ya registrados", async () => {
    const user = userEvent.setup();
    render(
      <CuentaCobroForm
        initial={{
          cliente: {
            tipoDocumento: "CC",
            tratamiento: "Señora",
            nombre: "Cliente guardado",
            cedula: "",
            direccion: "",
            celular: "300 123 4567",
          },
          items: [{ descripcion: "Trabajo", cantidad: 1, valorUnitario: 1000 }],
          abono: 0,
        }}
        edicion={{
          consecutivo: "CC-2026-0001",
          abonos: [{ valor: 800, fecha: new Date("2026-01-01") }],
        }}
      />
    );

    await user.clear(screen.getByLabelText("Valor unitario del ítem 1"));
    await user.type(screen.getByLabelText("Valor unitario del ítem 1"), "500");
    await user.click(
      screen.getByRole("button", { name: "Guardar cambios y descargar PDF" })
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El total no puede ser menor que los abonos ya registrados."
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
