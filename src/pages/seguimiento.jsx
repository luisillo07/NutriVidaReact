import { Card, Container } from "react-bootstrap";
import EstadoDatos from "../components/organisms/estado_datos.jsx";
import SeguimientoClinico from "../components/organisms/seguimiento_clinico.jsx";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import useConsultaApi from "../hooks/useConsultaApi.js";

export default function Seguimiento({ usuarioActual, onCerrarSesion }) {
    const consulta = useConsultaApi("/api/v1/clinica/seguimiento");

    return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
        <Container className="py-4">
            <h1>Mi seguimiento nutricional</h1>
            <EstadoDatos {...consulta} />
            {consulta.datos?.length === 0 && <p>Aún no tienes seguimiento nutricional registrado.</p>}
            {consulta.datos?.map(registro => <Card key={registro.asignacion.idNutricionista} className="mb-3">
                <Card.Body>
                    <h2 className="h4">{registro.asignacion.nutricionista}</h2>
                    {!registro.asignacion.activa && <p className="text-secondary">Historial de una asignación anterior</p>}
                    <SeguimientoClinico seguimiento={registro} />
                </Card.Body>
            </Card>)}
        </Container>
    </PlantillaPrincipal>;
}
