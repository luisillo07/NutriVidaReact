import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { api } from "../api/nutrivida.js";
import PagoReserva from "./pago_reserva.jsx";

it("muestra el estado del servidor aunque la URL afirme que el pago fue aprobado", async () => {
    const consultar = vi.spyOn(api, "get").mockResolvedValue({ data: {
        idCita: 12, servicio: "Consulta", habilitado: true, puedePagar: false, montoVigente: 10000,
        pago: { orden: "NV-PRUEBA", monto: 10000, estado: "PENDIENTE" }
    } });
    render(<MemoryRouter initialEntries={["/citas/12/pago?estado=APROBADO"]}>
        <Routes><Route path="/citas/:id/pago" element={<PagoReserva usuarioActual={{ rolBackend: "USUARIO" }} />} /></Routes>
    </MemoryRouter>);

    expect(await screen.findByText("El pago está pendiente de confirmación.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Descargar comprobante de pago" })).not.toBeInTheDocument();
    expect(consultar).toHaveBeenCalledWith("/api/v1/pagos/reservas/12", expect.any(Object));
});
