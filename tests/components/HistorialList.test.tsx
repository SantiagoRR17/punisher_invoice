import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import JSZip from "jszip";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HistorialList from "@/components/HistorialList";

const pdfMock = vi.hoisted(() => vi.fn());

vi.mock("@react-pdf/renderer", () => ({
  pdf: pdfMock,
  Document: () => null,
  Page: () => null,
  View: () => null,
  Text: () => null,
  Svg: () => null,
  Path: () => null,
  StyleSheet: { create: (styles: unknown) => styles },
}));

const cuentaPendiente = {
  _id: "1",
  consecutivo: "CC-2026-0001",
  cliente: {
    tipoDocumento: "CC",
    tratamiento: "Señora",
    nombre: "Nohora Stella Coronado",
    cedula: "51.607.476",
    direccion: "Cl 74a #78 16",
    celular: "300 123 4567",
  },
  items: [{ descripcion: "Mantenimiento", cantidad: 1, valorUnitario: 1000 }],
  total: 1000,
  abonos: [],
  saldo: 1000,
  fecha: "2026-05-16T12:00:00.000Z",
};

const cuentaPagada = {
  ...cuentaPendiente,
  _id: "2",
  consecutivo: "CC-2026-0002",
  cliente: { ...cuentaPendiente.cliente, nombre: "Erick Dueñas" },
  abonos: [{ valor: 1000, fecha: "2026-05-17T00:00:00.000Z" }],
  saldo: 0,
};

const fetchMock = vi.fn();

beforeEach(() => {
  pdfMock.mockReset();
  pdfMock.mockReturnValue({
    toBlob: async () => new Blob(["pdf"], { type: "application/pdf" }),
  });
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockImplementation((url: string, options?: RequestInit) => {
    if (!options || options.method === undefined) {
      return Promise.resolve({
        ok: true,
        json: async () => [cuentaPendiente, cuentaPagada],
      });
    }
    return Promise.resolve({ ok: true, json: async () => cuentaPendiente });
  });
  URL.createObjectURL = vi.fn(() => "blob:mock-url");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.restoreAllMocks();
});

describe("HistorialList", () => {
  it("carga y muestra el listado de cuentas de cobro", async () => {
    render(<HistorialList />);

    expect(await screen.findByText("CC-2026-0001")).toBeInTheDocument();
    expect(screen.getByText("CC-2026-0002")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Editar" })[0]).toHaveAttribute(
      "href",
      "/cuenta-cobro/CC-2026-0001/editar"
    );
    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    expect(screen.getByText("Pagada")).toBeInTheDocument();
  });

  it("filtra por texto de búsqueda", async () => {
    const user = userEvent.setup();
    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");

    await user.type(
      screen.getByPlaceholderText("Buscar por consecutivo o cliente"),
      "Erick"
    );

    expect(screen.queryByText("CC-2026-0001")).not.toBeInTheDocument();
    expect(screen.getByText("CC-2026-0002")).toBeInTheDocument();
  });

  it("filtra por estado pendientes", async () => {
    const user = userEvent.setup();
    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");

    await user.click(screen.getByText("Pendientes"));

    expect(screen.getByText("CC-2026-0001")).toBeInTheDocument();
    expect(screen.queryByText("CC-2026-0002")).not.toBeInTheDocument();
  });

  it("muestra el detalle (ítems y abonos) al expandir una fila", async () => {
    const user = userEvent.setup();
    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");

    const filas = screen.getAllByText("Ver detalle");
    await user.click(filas[0]);

    expect(screen.getByText("Mantenimiento")).toBeInTheDocument();
    expect(
      screen.getByText("Sin abonos registrados todavía.")
    ).toBeInTheDocument();
  });

  it("registra un abono y actualiza el saldo mostrado", async () => {
    const user = userEvent.setup();
    fetchMock.mockImplementation((url: string, options?: RequestInit) => {
      if (!options) {
        return Promise.resolve({
          ok: true,
          json: async () => [cuentaPendiente, cuentaPagada],
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          ...cuentaPendiente,
          saldo: 600,
          abonos: [{ valor: 400, fecha: "2026-05-18T00:00:00.000Z" }],
        }),
      });
    });

    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");

    await user.click(screen.getAllByText("Ver detalle")[0]);
    await user.type(screen.getByLabelText("Nuevo abono"), "400");
    await user.click(screen.getByText("Registrar abono"));

    await waitFor(() => {
      expect(
        screen.getByText("Abono registrado correctamente.")
      ).toBeInTheDocument();
    });

    const fila = screen.getByText("CC-2026-0001").closest("tr") as HTMLElement;
    expect(within(fila).getByText("$ 600,00")).toBeInTheDocument();
  });

  it("no permite un abono manual mayor al saldo pendiente", async () => {
    const user = userEvent.setup();
    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");

    await user.click(screen.getAllByText("Ver detalle")[0]);
    await user.type(screen.getByLabelText("Nuevo abono"), "5000");
    await user.click(screen.getByText("Registrar abono"));

    expect(
      await screen.findByText("El abono no puede ser mayor al saldo pendiente.")
    ).toBeInTheDocument();
  });

  it("exporta solo las cuentas que coinciden con los filtros actuales", async () => {
    const user = userEvent.setup();
    const createObjectURLSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:zip");
    let downloadName = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      downloadName = this.download;
    });

    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");
    await user.type(
      screen.getByPlaceholderText("Buscar por consecutivo o cliente"),
      "Erick"
    );
    await user.click(screen.getByLabelText("Pagadas"));
    await user.click(screen.getByRole("button", { name: "Exportar ZIP" }));

    expect(
      screen.getByRole("dialog", { name: "¿Qué cuentas deseas incluir?" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Respetar filtros actuales (1)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Todas las cuentas del periodo (2)" })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Respetar filtros actuales (1)" })
    );

    expect(await screen.findByRole("status")).toHaveTextContent("(1 PDF)");
    expect(downloadName).toMatch(/^cuentas-cobro_hasta-.*\.zip$/);

    const downloadedBlob = createObjectURLSpy.mock.calls[0][0];
    expect(downloadedBlob).toBeInstanceOf(Blob);
    if (!(downloadedBlob instanceof Blob)) {
      throw new Error("La exportación no generó un Blob ZIP.");
    }
    const zip = await JSZip.loadAsync(downloadedBlob);
    expect(Object.keys(zip.files)).toEqual([
      "CC-2026-0002_Erick-Duenas_2026-05-16.pdf",
    ]);
    expect(await zip.file(Object.keys(zip.files)[0])?.async("text")).toBe(
      "pdf"
    );
  });

  it("permite exportar todas las cuentas del periodo aunque la tabla esté filtrada", async () => {
    const user = userEvent.setup();
    const createObjectURLSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:zip");
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");
    await user.type(
      screen.getByPlaceholderText("Buscar por consecutivo o cliente"),
      "Erick"
    );
    await user.click(screen.getByLabelText("Pagadas"));
    await user.click(screen.getByRole("button", { name: "Exportar ZIP" }));
    await user.click(
      screen.getByRole("button", { name: "Todas las cuentas del periodo (2)" })
    );

    expect(await screen.findByRole("status")).toHaveTextContent("(2 PDF)");

    const downloadedBlob = createObjectURLSpy.mock.calls[0][0];
    expect(downloadedBlob).toBeInstanceOf(Blob);
    if (!(downloadedBlob instanceof Blob)) {
      throw new Error("La exportación no generó un Blob ZIP.");
    }
    const zip = await JSZip.loadAsync(downloadedBlob);
    expect(Object.keys(zip.files).sort()).toEqual([
      "CC-2026-0001_Nohora-Stella-Coronado_2026-05-16.pdf",
      "CC-2026-0002_Erick-Duenas_2026-05-16.pdf",
    ]);
  });

  it("rechaza un rango invertido antes de abrir la ventana de exportación", async () => {
    const user = userEvent.setup();
    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");

    await user.click(screen.getByLabelText("Rango personalizado"));
    fireEvent.change(screen.getByLabelText("Desde"), {
      target: { value: "2026-06-02" },
    });
    fireEvent.change(screen.getByLabelText("Hasta"), {
      target: { value: "2026-06-01" },
    });
    await user.click(screen.getByRole("button", { name: "Exportar ZIP" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La fecha inicial no puede ser posterior a la fecha final."
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("permite elegir un mes y año específicos", async () => {
    const user = userEvent.setup();
    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");

    await user.click(screen.getByLabelText("Un mes"));
    await user.selectOptions(screen.getByLabelText("Mes"), "05");
    await user.clear(screen.getByLabelText("Año"));
    await user.type(screen.getByLabelText("Año"), "2026");
    await user.click(screen.getByRole("button", { name: "Exportar ZIP" }));

    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Periodo: mayo de 2026."
    );
    expect(
      screen.getByRole("button", { name: "Todas las cuentas del periodo (2)" })
    ).toBeInTheDocument();
  });

  it("informa cuando el periodo no tiene cuentas y desactiva la exportación", async () => {
    const user = userEvent.setup();
    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");

    await user.click(screen.getByLabelText("Rango personalizado"));
    fireEvent.change(screen.getByLabelText("Desde"), {
      target: { value: "2099-01-01" },
    });
    fireEvent.change(screen.getByLabelText("Hasta"), {
      target: { value: "2099-01-31" },
    });
    await user.click(screen.getByRole("button", { name: "Exportar ZIP" }));

    expect(
      await screen.findByText("No hay cuentas de cobro en este periodo.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Todas las cuentas del periodo (0)" })
    ).toBeDisabled();
  });

  it("muestra un error y no descarga ZIP si falla la generación de un PDF", async () => {
    const user = userEvent.setup();
    const createObjectURLSpy = vi.spyOn(URL, "createObjectURL");
    pdfMock.mockReturnValue({
      toBlob: async () => {
        throw new Error("Error de renderer de prueba.");
      },
    });

    render(<HistorialList />);
    await screen.findByText("CC-2026-0001");
    await user.click(screen.getByRole("button", { name: "Exportar ZIP" }));
    await user.click(
      screen.getByRole("button", { name: "Todas las cuentas del periodo (2)" })
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo completar el ZIP. Error de renderer de prueba."
    );
    expect(createObjectURLSpy).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
