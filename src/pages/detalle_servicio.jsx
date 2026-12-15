import { Container } from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import TarjetaServicio from "../components/molecules/tarjeta_servicio.jsx";
import EstadoDatos from "../components/organisms/estado_datos.jsx";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import useConsultaApi from "../hooks/useConsultaApi.js";
import { ROLES_CITAS } from "../utils/roles.js";

export default function DetalleServicio({ usuarioActual, onCerrarSesion }) {
    const { id } = useParams();
    const consulta = useConsultaApi(`/api/v1/servicios/${encodeURIComponent(id)}`);
    const permiteReservar = !usuarioActual || ROLES_CITAS.includes(usuarioActual.rolBackend);

    return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
        <Container className="py-4">
            <h1>Detalle del servicio</h1>
            <EstadoDatos {...consulta} />
            {consulta.datos && <TarjetaServicio servicio={consulta.datos} detalle />}
            <div className="d-flex gap-2 mt-3">
                <Link to="/servicios" className="btn btn-outline-secondary">Volver al catálogo</Link>
                {permiteReservar && consulta.datos?.cuposProximos > 0 && <Link
                    to={`/agendar?servicio=${consulta.datos.id}`} className="btn btn-success">Agendar este servicio</Link>}
            </div>
        </Container>
    </PlantillaPrincipal>;
}
