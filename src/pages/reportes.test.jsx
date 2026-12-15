import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { api } from "../api/nutrivida.js";
import Reportes from "./reportes.jsx";

it("presenta los datos de reportes y consulta el período seleccionado", async () => {
    const consultar = vi.spyOn(api, "get").mockResolvedValue({ data: {
        total: 10,
        estados: { Pendiente: 4, Confirmada: 1, Atendida: 3, Cancelada: 1, Inasistencia: 1 },
        tasaInasistencia: 25,
        profesionales: [{ id: 1, nombre: "Profesional de prueba", cantidad: 10 }],
        serviciosCriticos: [{ id: 2, nombre: "Evaluación nutricional", cupos: 1, umbral: 3 }]
    } });
    render(<MemoryRouter><Reportes usuarioActual={{ rolBackend: "ADMIN" }} /></MemoryRouter>);

    expect(await screen.findByText("Profesional de prueba")).toBeInTheDocument();
    expect(screen.getByText("Evaluación nutricional")).toBeInTheDocument();
    expect(screen.getByText("25 %")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2030-01-05" } });
    fireEvent.change(screen.getByLabelText("Hasta"), { target: { value: "2030-01-07" } });
    fireEvent.click(screen.getByRole("button", { name: "Aplicar filtro" }));
    await waitFor(() => expect(consultar).toHaveBeenLastCalledWith(
        "/api/v1/reportes?desde=2030-01-05&hasta=2030-01-07", expect.objectContaining({ signal: expect.anything() })
    ));
});
