import { useState } from "react";
import { Alert, Button, Form } from "react-bootstrap";
import FormularioCampo from "../molecules/formulario_campo.jsx";
import { mensajeApi } from "../../api/nutrivida.js";
import { validarCorreo, validarObligatorio } from "../../utils/validaciones.js";

export default function FormularioUsuario({ usuario, onGuardar, onOcupado }) {
    const [nombre, setNombre] = useState(usuario?.nombre ?? "");
    const [apellido, setApellido] = useState(usuario?.apellido ?? "");
    const [correo, setCorreo] = useState(usuario?.correo ?? "");
    const [contrasena, setContrasena] = useState("");
    const [errores, setErrores] = useState({});
    const [mensaje, setMensaje] = useState("");
    const [guardando, setGuardando] = useState(false);

    async function guardar(evento) {
        evento.preventDefault();
        if (guardando) return;

        const validarNombre = valor => validarObligatorio(valor)
            || (usuario && valor.trim().length > 255 ? "Ingresa un máximo de 255 caracteres." : "");
        const validacion = { nombre: validarNombre(nombre), apellido: validarNombre(apellido) };
        if (!usuario) {
            validacion.correo = validarCorreo(correo);
            validacion.contrasena = validarObligatorio(contrasena)
                || (contrasena.length < 8 ? "Ingresa al menos 8 caracteres." : "")
                || (new TextEncoder().encode(contrasena).length > 72 ? "La contraseña admite hasta 72 bytes UTF-8." : "");
        }
        setErrores(validacion);
        setMensaje("");
        if (Object.values(validacion).some(Boolean)) return;

        setGuardando(true);
        onOcupado?.(true);
        const datos = { nombre: nombre.trim(), apellido: apellido.trim() };
        if (!usuario) Object.assign(datos, { correo: correo.trim().toLowerCase(), contrasena });

        try {
            await onGuardar(datos);
        } catch (error) {
            setMensaje(mensajeApi(error, "No se pudo guardar la cuenta. Comprueba los datos y vuelve a intentar."));
        } finally {
            setContrasena("");
            setGuardando(false);
            onOcupado?.(false);
        }
    }

    return (
        <Form onSubmit={guardar} noValidate>
            {mensaje && <Alert variant="danger" role="alert">{mensaje}</Alert>}
            <fieldset disabled={guardando}>
                <FormularioCampo id="usuario-nombre" label="Nombre" valor={nombre} onChange={setNombre}
                    error={errores.nombre} maxLength={usuario ? 255 : undefined} />
                <FormularioCampo id="usuario-apellido" label="Apellido" valor={apellido} onChange={setApellido}
                    error={errores.apellido} maxLength={usuario ? 255 : undefined} />
                {!usuario && <>
                    <FormularioCampo id="usuario-correo" label="Correo electrónico" type="email" valor={correo} onChange={setCorreo} error={errores.correo} />
                    <FormularioCampo id="usuario-contrasena" label="Contraseña" type="password" valor={contrasena} onChange={setContrasena} error={errores.contrasena} />
                </>}
                <Button variant="success" type="submit">{guardando ? "Guardando…" : "Guardar"}</Button>
            </fieldset>
        </Form>
    );
}
