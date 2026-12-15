import { useState } from "react";
import { Container, Nav } from "react-bootstrap";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import ListaCitas from "../components/organisms/lista_citas.jsx";
import PacientesNutricionista from "../components/organisms/pacientes_nutricionista.jsx";

export default function PanelNutricionista({ usuarioActual, onCerrarSesion, agenda }) {
    const [seccion, setSeccion] = useState("agenda");
    return (
        <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
            <Container className="py-4">
                <h1>Panel nutricionista</h1>
                {usuarioActual.nutricionista && <p>Profesional vinculado: {usuarioActual.nutricionista.nombre}</p>}
                <Nav variant="tabs" className="mb-3" activeKey={seccion} onSelect={setSeccion}>
                    <Nav.Item><Nav.Link eventKey="agenda">Mi agenda</Nav.Link></Nav.Item>
                    <Nav.Item><Nav.Link eventKey="pacientes">Mis pacientes</Nav.Link></Nav.Item>
                </Nav>
                {seccion === "agenda" ? <ListaCitas usuarioActual={usuarioActual} citas={agenda.citas}
                    estadoCitas={agenda} onConfirmar={agenda.confirmar} onResultado={agenda.registrarResultado} />
                    : <PacientesNutricionista />}
            </Container>
        </PlantillaPrincipal>
    );
}
