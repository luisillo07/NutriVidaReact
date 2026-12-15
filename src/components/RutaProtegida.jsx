import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Alert, Button, Container } from "react-bootstrap";
import PlantillaPrincipal from "./templates/plantilla_principal.jsx";

export default function RutaProtegida({ sesion, roles }) {
    const location = useLocation();
    const { usuarioActual, verificando, errorSesion, reintentar, cerrarSesion } = sesion;

    if (verificando) {
        return <Container className="py-4">
            {errorSesion ? (
                <Alert variant="warning">
                    <p>{errorSesion}</p>
                    <Button onClick={reintentar} className="me-2">Reintentar</Button>
                    <Button variant="outline-secondary" onClick={cerrarSesion}>Volver al login</Button>
                </Alert>
            ) : <p role="status">Verificando sesión…</p>}
        </Container>;
    }
    if (!usuarioActual) return <Navigate to="/login" replace state={{ desde: location.pathname + location.search, roles }} />;
    if (roles && !roles.includes(usuarioActual.rolBackend)) {
        return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion}>
            <Container className="py-4"><Alert variant="warning">No tienes permiso para acceder a esta página.</Alert></Container>
        </PlantillaPrincipal>;
    }
    return <Outlet />;
}
