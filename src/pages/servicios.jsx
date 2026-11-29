import { Container } from "react-bootstrap";

import ListaServicios from "../components/organisms/lista_servicio.jsx";
import PlantillaPublica from "../components/templates/plantilla_principal";
import useCatalogo from "../hooks/useCatalogo.js";
import EstadoDatos from "../components/organisms/estado_datos.jsx";

function Servicios({ usuarioActual, onCerrarSesion }) {
    const catalogo = useCatalogo("servicios");
    const servicios = catalogo.datos;
    return (
        <PlantillaPublica usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
            <Container className="pagina-servicios">
                <h1>Servicios y planes</h1>
                <EstadoDatos {...catalogo} />
                {!catalogo.cargando && !catalogo.error && <ListaServicios servicios={servicios} />}
            </Container>
        </PlantillaPublica>
    );
}

export default Servicios;
