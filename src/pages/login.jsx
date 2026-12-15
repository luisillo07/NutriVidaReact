import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert, Container, Row, Col } from "react-bootstrap";
import FormularioLogin from "../components/organisms/formulario_login.jsx";
import Enlace from "../components/atoms/enlace.jsx";
import { ROLES } from "../utils/roles.js";

function Login({ usuarioActual, onIngresar }) {
    const navigate = useNavigate();

    const location = useLocation();
    const desde = location.state?.desde;
    const roles = location.state?.roles;
    const destino = (usuario) => desde && (!roles || roles.includes(usuario.rolBackend))
        ? desde : ROLES[usuario.rolBackend].inicio;

    function ir(evento, ruta) {
        if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
        evento.preventDefault();
        navigate(ruta);
    }

    if (usuarioActual) return <Navigate to={destino(usuarioActual)} replace />;

    return (
        <Container
            fluid
            className="min-vh-100 bg-light d-flex align-items-center"
        >
            <Row className="w-100 justify-content-center">
                <Col
                    xs={12}
                    md={6}
                    lg={4}
                >
                    <div className="bg-white p-4 rounded shadow-sm">
                        <h1 className="h3 text-center mb-4">
                            Iniciar sesión
                        </h1>

                        {location.state?.registrado && <Alert variant="success" role="status">Cuenta creada. Ya puedes iniciar sesión.</Alert>}
                        <FormularioLogin onIngresar={onIngresar} onRegistrar={(evento) => ir(evento, "/registro")} />
                        <p className="mt-3 mb-0 text-center">
                            <Enlace href="/" texto="Volver al inicio" onClick={(evento) => ir(evento, "/")} />
                        </p>
                    </div>
                </Col>
            </Row>
        </Container>
    );
}

export default Login;
