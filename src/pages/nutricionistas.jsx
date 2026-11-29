import { Container } from "react-bootstrap";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import ListaNutricionistas from "../components/organisms/lista_nutricionistas.jsx";
import useCatalogo from "../hooks/useCatalogo.js";
import EstadoDatos from "../components/organisms/estado_datos.jsx";

function Nutricionistas({ usuarioActual, onCerrarSesion }) {
    const catalogo = useCatalogo("nutricionistas");
    const nutricionistas = catalogo.datos;

    return (
        <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
            <Container fluid className="px-4 py-4">
                <EstadoDatos {...catalogo} />
                {!catalogo.cargando && !catalogo.error && <ListaNutricionistas nutricionistas={nutricionistas} />}
            </Container>
        </PlantillaPrincipal>
    );
}

export default Nutricionistas;
