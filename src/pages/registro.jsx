import { Container } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { registrarUsuario } from "../api/nutrivida.js";
import FormularioUsuario from "../components/organisms/formulario_usuario.jsx";

export default function Registro() {
    const navigate = useNavigate();

    async function registrar(datos) {
        await registrarUsuario(datos);
        navigate("/login", { replace: true, state: { registrado: true } });
    }

    return <Container className="py-5" style={{ maxWidth: 480 }}>
        <h1 className="h3">Crear cuenta</h1>
        <FormularioUsuario onGuardar={registrar} />
        <Link className="d-inline-block mt-3" to="/login">Volver al inicio de sesión</Link>
    </Container>;
}
