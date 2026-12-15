import { Container } from "react-bootstrap";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import ListaCitas from "../components/organisms/lista_citas.jsx";

export default function PanelNutricionista({ usuarioActual, onCerrarSesion, agenda }) {
    return (
        <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
            <Container className="py-4">
                <h1>Panel nutricionista</h1>
                {usuarioActual.nutricionista && <p>Profesional vinculado: {usuarioActual.nutricionista.nombre}</p>}
                <ListaCitas usuarioActual={usuarioActual} citas={agenda.citas}
                    estadoCitas={agenda} onConfirmar={agenda.confirmar} onResultado={agenda.registrarResultado} />
            </Container>
        </PlantillaPrincipal>
    );
}
