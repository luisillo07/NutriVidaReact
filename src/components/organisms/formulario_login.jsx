import { Form } from "react-bootstrap";
import {useState} from "react";
import FormularioCampo from "../molecules/formulario_campo.jsx";
import Boton from "../atoms/boton.jsx";
import Enlace from "../atoms/enlace.jsx";
import {validarCorreo, validarObligatorio} from "../../utils/validaciones.js";
import { mensajeApi } from "../../api/nutrivida.js";

function FormularioLogin({ onIngresar, onRegistrar }) {

    const [mensaje, setMensaje] = useState("");
    const [errores, setErrores] = useState({})
    const [correo, setCorreo] = useState("");
    const [contrasenia, setContrasenia] = useState("");

    const [enviando, setEnviando] = useState(false);

    async function envio(evento) {
        evento.preventDefault();
        if (enviando) return;
        setMensaje("");

        const nuevosErrores = {
            correo: validarCorreo(correo),
            contrasenia: validarObligatorio(
                contrasenia,
                "Ingresa tu contraseña."
            )
        };

        setErrores(nuevosErrores);

        if (nuevosErrores.correo || nuevosErrores.contrasenia) {
            return;
        }

        setEnviando(true);
        try {
            await onIngresar({ correo: correo.trim().toLowerCase(), contrasena: contrasenia });
        } catch (error) {
            setMensaje(error.response?.status === 401
                ? "El correo o contraseña son incorrectos"
                : mensajeApi(error, "No se pudo iniciar sesión. Intenta nuevamente."));
        } finally {
            setContrasenia("");
            setEnviando(false);
        }

    }

    return (
        <Form onSubmit={envio} noValidate>
            <FormularioCampo
                id="email"
                label="Correo electrónico"
                type="email"
                valor={correo}
                onChange={setCorreo}
                error={errores.correo}
            />

            <FormularioCampo
                id="password"
                label="Contraseña"
                type="password"
                valor={contrasenia}
                onChange={setContrasenia}
                error={errores.contrasenia}
            />

            <Boton
                type="submit"
                texto={enviando ? "Ingresando…" : "Iniciar sesión"}
                disabled={enviando}
            />

            {mensaje && <p role="status">{mensaje}</p>}

            <p className="mt-3 mb-0 text-center">
                ¿No tienes una cuenta?{" "}
                <Enlace
                    href="/registro"
                    onClick={onRegistrar}
                    texto="Regístrate"
                />
            </p>
        </Form>
    );
}

export default FormularioLogin;
