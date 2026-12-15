import { useState } from "react";
import { Alert, Form } from "react-bootstrap";
import { mensajeApi } from "../../api/nutrivida.js";
import FormularioCampo from "../molecules/formulario_campo.jsx";
import Boton from "../atoms/boton.jsx";
import {validarObligatorio, validarCorreo, validarTelefono} from "../../utils/validaciones.js";

function FormularioContacto(props) {
    const [nombre, setNombre] = useState("");
    const [correo, setCorreo] = useState("");
    const [telefono, setTelefono] = useState("");
    const [mensaje, setMensaje] = useState("");
    const [errores, setErrores] = useState({});
    const [intentado, setIntentado] = useState(false);
    const [ocupado, setOcupado] = useState(false);
    const [errorEnvio, setErrorEnvio] = useState("");

    async function manejarEnvio(evento) {
        evento.preventDefault();
        if (ocupado) return;
        setErrorEnvio("");

        const nuevos = {
            nombre: validarObligatorio(nombre, "Por favor, el nombre no puede estar vacío."),
            correo: validarCorreo(correo),
            telefono: validarTelefono(telefono),
            mensaje: validarObligatorio(mensaje, "El mensaje no puede estar vacío.")
        };
        setErrores(nuevos);
        setIntentado(true);

        const todoCorrecto = Object.values(nuevos).every((error) => error === "");

        if (!todoCorrecto) return;
        setOcupado(true);
        try {
            await props.onEnviar({
                nombre: nombre.trim(),
                correo: correo.trim(),
                telefono: telefono.trim(),
                mensaje: mensaje.trim()
            });
            setNombre("");
            setCorreo("");
            setTelefono("");
            setMensaje("");
            setErrores({});
            setIntentado(false);
        } catch (fallo) {
            setErrores(fallo.response?.data?.errores ?? {});
            setErrorEnvio(mensajeApi(fallo, "No se pudo registrar la consulta. Intenta nuevamente."));
        } finally {
            setOcupado(false);
        }
    }

    return (
        <Form onSubmit={manejarEnvio} noValidate>
            {errorEnvio && <Alert variant="danger" role="alert">{errorEnvio}</Alert>}
            <fieldset disabled={ocupado}>
            <FormularioCampo
                id="contacto-nombre"
                label="Nombre completo"
                type="text"
                valor={nombre}
                onChange={setNombre}
                error={errores.nombre}
                maxLength={120}
                valido={intentado && errores.nombre === ""}
            />

            <FormularioCampo
                id="contacto-correo"
                label="Correo electrónico"
                type="email"
                valor={correo}
                onChange={setCorreo}
                error={errores.correo}
                maxLength={254}
                valido={intentado && errores.correo === ""}
            />

            <FormularioCampo
                id="contacto-telefono"
                label="Teléfono"
                type="tel"
                valor={telefono}
                onChange={setTelefono}
                error={errores.telefono}
                maxLength={20}
                valido={intentado && errores.telefono === ""}
            />

            <FormularioCampo
                id="contacto-mensaje"
                label="Mensaje"
                as="textarea"
                rows={5}
                valor={mensaje}
                onChange={setMensaje}
                error={errores.mensaje}
                maxLength={1500}
                valido={intentado && errores.mensaje === ""}
            />

            <Boton
                type="submit"
                texto={ocupado ? "Enviando…" : "Enviar consulta"}
            />
            </fieldset>
        </Form>
    );
}

export default FormularioContacto;
