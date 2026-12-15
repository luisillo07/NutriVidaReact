import { Card, Container } from "react-bootstrap";
import EstadoDatos from "../components/organisms/estado_datos.jsx";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import useConsultaApi from "../hooks/useConsultaApi.js";

export default function MensajesContacto({ usuarioActual, onCerrarSesion }) {
    const consulta = useConsultaApi("/api/v1/contacto/mensajes");
    return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
        <Container className="py-4">
            <h1>Consultas de contacto</h1>
            <EstadoDatos {...consulta} />
            {consulta.datos?.length === 0 && <p>Sin consultas recibidas.</p>}
            {consulta.datos?.map(m => <Card key={m.id} className="mb-3"><Card.Body>
                <Card.Title as="h2" className="h5">{m.nombre}</Card.Title>
                <p className="small text-break">{m.correo} · {m.telefono} · {m.recibidoEn.slice(0, 16).replace("T", " ")}</p>
                <p className="text-break mb-0" style={{ whiteSpace: "pre-wrap" }}>{m.mensaje}</p>
            </Card.Body></Card>)}
        </Container>
    </PlantillaPrincipal>;
}
