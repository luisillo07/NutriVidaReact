import { Container } from "react-bootstrap";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";

export default function PanelNutricionista({ usuarioActual, onCerrarSesion }) {
    return (
        <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
            <Container className="py-4">
                <h1>Panel nutricionista</h1>
                {usuarioActual.nutricionista && <p>Profesional vinculado: {usuarioActual.nutricionista.nombre}</p>}
            </Container>
        </PlantillaPrincipal>
    );
}
