import { Badge, Card } from "react-bootstrap";
import { Link } from "react-router-dom";

import ModalidadCita from "../atoms/modalidad_cita.jsx";
import Precio from "../atoms/precio.jsx";

function TarjetaServicio(props) {
    const servicio = props.servicio;

    return (
        <Card as="article" className="tarjeta-servicio">
            <Card.Body>
                <div className="d-flex flex-wrap gap-2 mb-2">
                    {servicio.categoria && <Badge bg="light" text="dark">{servicio.categoria.nombre}</Badge>}
                    {servicio.destacado && <Badge bg="primary">Destacado</Badge>}
                    {servicio.precioOferta != null && <Badge bg="success">Oferta</Badge>}
                    {servicio.disponibilidadCritica && <Badge bg="warning" text="dark">Disponibilidad crítica</Badge>}
                </div>
                <Card.Title as={props.detalle ? "h2" : "h3"} className="nombre-servicio">
                    {servicio.nombre}
                </Card.Title>

                <p className="precio-servicio">
                    <strong>Precio:</strong>{" "}
                    {servicio.precioOferta == null ? <Precio precio={servicio.precio} /> : <>
                        <del className="text-secondary me-2"><Precio precio={servicio.precio} /></del>
                        <Precio precio={servicio.precioOferta} />
                    </>}</p>

                {servicio.duracion !== "—" && (
                    <p><strong>Duración:</strong> {servicio.duracion}</p>
                )}

                <p><strong>Modalidad:</strong>{" "} <ModalidadCita modalidad={servicio.modalidad} /></p>
                {servicio.cuposProximos != null && <p>
                    {servicio.cuposProximos} bloques libres en la agenda de los próximos 7 días.
                </p>}

                <Card.Text className="info-servicio">
                    {servicio.descripcion}
                </Card.Text>
                {!props.detalle && <Link to={`/servicios/${servicio.id}`} className="btn btn-outline-success">Ver detalle</Link>}
            </Card.Body>
        </Card>
    );
}

export default TarjetaServicio;
