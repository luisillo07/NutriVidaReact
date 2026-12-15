import { Button, Card, Container } from "react-bootstrap";
import { useParams } from "react-router-dom";
import EstadoDatos from "../components/organisms/estado_datos.jsx";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import useConsultaApi from "../hooks/useConsultaApi.js";
import { formatearFechaCita } from "../utils/citas.js";

export default function ComprobanteCita({ usuarioActual, onCerrarSesion }) {
    const { id } = useParams();
    const consulta = useConsultaApi(`/api/v1/citas/${encodeURIComponent(id)}/comprobante`);
    const c = consulta.datos;
    const campos = c ? [
        ["Folio", c.folio], ["Servicio", c.servicio], ["Profesional", c.profesional],
        ["Fecha y hora (Chile)", formatearFechaCita(c)], ["Estado", c.estado]
    ] : [];

    function descargar() {
        const archivo = new Blob(["NutriVida · Comprobante de reserva\n\n",
            campos.map(([nombre, valor]) => `${nombre}: ${valor}`).join("\n")], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement("a");
        enlace.href = url;
        enlace.download = `${c.folio}.txt`;
        enlace.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
        <Container className="py-4">
            <h1>Comprobante de reserva</h1>
            <EstadoDatos {...consulta} />
            {c && <Card className="mt-3"><Card.Body>
                <dl>{campos.map(([nombre, valor]) => <div key={nombre}><dt>{nombre}</dt><dd>{valor}</dd></div>)}</dl>
                <Button variant="success" onClick={descargar}>Descargar comprobante</Button>
            </Card.Body></Card>}
        </Container>
    </PlantillaPrincipal>;
}
