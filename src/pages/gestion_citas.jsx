import { Container } from "react-bootstrap";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import ListaCitas from "../components/organisms/lista_citas.jsx";

function GestionCitas({ usuarioActual, onCerrarSesion, estadoCitas, citas, onCancelar, onEliminar }) {
    return (
        <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
            <Container className="py-4">
                <h1>Gestión de citas</h1>

                <p>
                    Consulta, cancela y archiva las reservas de los pacientes.
                </p>
                <ListaCitas estadoCitas={estadoCitas} citas={citas} usuarioActual={usuarioActual}
                    onCancelar={onCancelar} onEliminar={onEliminar} />
            </Container>
        </PlantillaPrincipal>
    );
}

export default GestionCitas;
