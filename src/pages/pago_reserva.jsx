import { useState } from "react";
import { Alert, Button, Card, Container } from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import { api, mensajeApi } from "../api/nutrivida.js";
import Precio from "../components/atoms/precio.jsx";
import EstadoDatos from "../components/organisms/estado_datos.jsx";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import useConsultaApi from "../hooks/useConsultaApi.js";

const resultados = {
    APROBADO: ["success", "Pago aprobado por Webpay."],
    RECHAZADO: ["danger", "Pago rechazado por Webpay. Puedes iniciar otro intento."],
    CANCELADO: ["warning", "El pago fue cancelado. Puedes volver a consultar su estado."],
    PENDIENTE: ["info", "El pago está pendiente de confirmación."],
    REVISION: ["warning", "Webpay no confirmó un resultado consistente. Consulta nuevamente antes de volver a pagar."]
};

export default function PagoReserva({ usuarioActual, onCerrarSesion }) {
    const { id } = useParams();
    const ruta = id ? `/api/v1/pagos/reservas/${encodeURIComponent(id)}` : "";
    const consulta = useConsultaApi(ruta);
    const [ocupado, setOcupado] = useState(false);
    const [error, setError] = useState("");
    const reserva = consulta.datos;
    const pago = reserva?.pago;
    const resultado = pago && resultados[pago.estado];

    async function iniciar() {
        if (ocupado) return;
        setOcupado(true);
        setError("");
        try {
            const { data } = await api.post(ruta);
            const destino = new URL(data.url);
            if (destino.origin !== "https://webpay3gint.transbank.cl" || destino.username || destino.password || !data.token) {
                throw new Error("Destino Webpay inválido");
            }
            const formulario = document.createElement("form");
            formulario.method = "post";
            formulario.action = destino.href;
            const token = document.createElement("input");
            token.type = "hidden";
            token.name = "token_ws";
            token.value = data.token;
            formulario.append(token);
            document.body.append(formulario);
            formulario.submit();
            formulario.remove();
        } catch (fallo) {
            setError(mensajeApi(fallo, "No se pudo iniciar el pago de integración. Consulta su estado antes de reintentar."));
            setOcupado(false);
            consulta.recargar();
        }
    }

    async function verificar() {
        if (ocupado) return;
        setOcupado(true);
        setError("");
        try {
            await api.post(`${ruta}/verificar`);
            consulta.recargar();
        } catch (fallo) {
            setError(mensajeApi(fallo, "Webpay no respondió. Puedes consultar nuevamente."));
        } finally {
            setOcupado(false);
        }
    }

    function descargar() {
        const cuerpo = [
            "NutriVida · Pago Webpay Plus de integración",
            `Reserva: ${reserva.idCita}`, `Servicio: ${reserva.servicio}`, `Orden: ${pago.orden}`,
            `Monto: CLP ${pago.monto}`, `Autorización: ${pago.autorizacion ?? "Sin código"}`,
            `Confirmado: ${pago.resueltoEn}`
        ].join("\n");
        const url = URL.createObjectURL(new Blob([cuerpo], { type: "text/plain;charset=utf-8" }));
        const enlace = document.createElement("a");
        enlace.href = url;
        enlace.download = `${pago.orden}.txt`;
        enlace.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
        <Container className="py-4">
            <h1>Pago de la reserva</h1>
            <p>Webpay Plus · Ambiente de integración</p>
            {!id && <Alert variant="warning">No se identificó el retorno. Abre el pago correspondiente desde Mis citas.</Alert>}
            <EstadoDatos {...consulta} />
            {error && <Alert variant="danger" role="alert">{error}</Alert>}
            {reserva && <Card className="mb-3"><Card.Body>
                <h2 className="h5">{reserva.servicio}</h2>
                {resultado && <Alert variant={resultado[0]}>{resultado[1]}</Alert>}
                {pago && <dl>
                    <dt>Orden de compra</dt><dd>{pago.orden}</dd>
                    <dt>Monto del intento</dt><dd><Precio precio={pago.monto} /></dd>
                    {pago.autorizacion && <><dt>Autorización</dt><dd>{pago.autorizacion}</dd></>}
                </dl>}
                {!reserva.habilitado && <p>El pago de integración no está configurado.</p>}
                {reserva.puedePagar && (!pago || pago.estado === "RECHAZADO") &&
                    <p>Importe a pagar: <Precio precio={reserva.montoVigente} /></p>}
                <div className="d-flex flex-wrap gap-2">
                    {reserva.puedePagar && <Button variant="success" onClick={iniciar} disabled={ocupado || consulta.cargando}>
                        {ocupado ? "Procesando…" : pago?.estado === "PENDIENTE" ? "Retomar en Webpay" : "Pagar con Webpay"}
                    </Button>}
                    {pago && ["PENDIENTE", "CANCELADO", "REVISION"].includes(pago.estado) && reserva.habilitado &&
                        <Button variant="outline-success" onClick={verificar} disabled={ocupado || consulta.cargando}>
                            Consultar estado en Webpay
                        </Button>}
                    {pago?.estado === "APROBADO" && <Button variant="success" onClick={descargar}>Descargar comprobante de pago</Button>}
                </div>
            </Card.Body></Card>}
            <Link to="/mis-citas" className="btn btn-outline-secondary">Volver a mis citas</Link>
        </Container>
    </PlantillaPrincipal>;
}
