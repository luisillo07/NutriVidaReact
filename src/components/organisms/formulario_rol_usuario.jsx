import { useEffect, useState } from "react";
import { Alert, Button, Form } from "react-bootstrap";
import { api, mensajeApi } from "../../api/nutrivida.js";
import { ROLES } from "../../utils/roles.js";
import CampoSeleccion from "../molecules/campo_seleccion.jsx";
import EstadoDatos from "./estado_datos.jsx";

const opcionesRol = Object.entries(ROLES).map(([valor, rol]) => ({ valor, texto: rol.nombre }));

export default function FormularioRolUsuario({ usuario, onGuardar, onOcupado }) {
    const [rol, setRol] = useState(usuario.rol);
    const [profesional, setProfesional] = useState(String(usuario.nutricionista?.id ?? ""));
    const [catalogo, setCatalogo] = useState({ datos: null, error: "" });
    const [intento, setIntento] = useState(0);
    const [errores, setErrores] = useState({});
    const [mensaje, setMensaje] = useState("");
    const [guardando, setGuardando] = useState(false);
    const requiereProfesional = rol === "NUTRICIONISTA";
    const opcionesProfesionales = (catalogo.datos ?? []).map(item => ({
        valor: String(item.id),
        texto: item.activo === "S" ? item.nombre : `${item.nombre} (inactivo en el catálogo)`
    }));

    useEffect(() => {
        if (!requiereProfesional) return;
        const control = new AbortController();
        api.get("/api/v1/nutricionistas", { params: { incluirInactivos: true }, signal: control.signal })
            .then(({ data }) => {
                if (!control.signal.aborted) setCatalogo({ datos: data, error: "" });
            }).catch(fallo => {
                if (!control.signal.aborted) setCatalogo({
                    datos: null,
                    error: mensajeApi(fallo, "No se pudo consultar el catálogo de profesionales.")
                });
            });
        return () => control.abort();
    }, [requiereProfesional, intento]);

    async function guardar(evento) {
        evento.preventDefault();
        if (guardando || (requiereProfesional && !catalogo.datos)) return;
        setMensaje("");
        const validacion = {
            rol: Object.hasOwn(ROLES, rol) ? "" : "Selecciona un rol.",
            profesional: !requiereProfesional || opcionesProfesionales.some(item => item.valor === profesional)
                ? "" : "Selecciona un profesional del catálogo."
        };
        setErrores(validacion);
        if (Object.values(validacion).some(Boolean)) return;

        setGuardando(true);
        onOcupado(true);
        try {
            await onGuardar({ rol, idNutricionista: requiereProfesional ? Number(profesional) : null });
        } catch (fallo) {
            setMensaje(fallo.response?.status === 404
                ? "La cuenta o el profesional seleccionado ya no existe."
                : mensajeApi(fallo, "No se pudo guardar el rol."));
        } finally {
            setGuardando(false);
            onOcupado(false);
        }
    }

    return (
        <Form onSubmit={guardar} noValidate>
            <p>{usuario.nombre} {usuario.apellido}</p>
            {mensaje && <Alert variant="danger" role="alert">{mensaje}</Alert>}
            <fieldset disabled={guardando}>
                <CampoSeleccion id="usuario-rol" label="Rol" valor={rol} opciones={opcionesRol}
                    error={errores.rol} onChange={valor => {
                        if (valor === "NUTRICIONISTA" && !requiereProfesional) setCatalogo({ datos: null, error: "" });
                        setRol(valor);
                        setErrores({});
                        setMensaje("");
                    }} />
                {requiereProfesional && <>
                    <EstadoDatos cargando={!catalogo.datos && !catalogo.error} error={catalogo.error} recargar={() => {
                        setCatalogo({ datos: null, error: "" });
                        setIntento(actual => actual + 1);
                    }} />
                    {opcionesProfesionales.length > 0 && (
                        <CampoSeleccion id="usuario-profesional" label="Profesional vinculado" valor={profesional}
                            opciones={opcionesProfesionales} error={errores.profesional} onChange={setProfesional} />
                    )}
                    {catalogo.datos?.length === 0 && <Alert variant="info">No hay profesionales registrados.</Alert>}
                </>}
                <Button type="submit" variant="success" disabled={requiereProfesional && opcionesProfesionales.length === 0}>
                    {guardando ? "Guardando…" : "Guardar rol"}
                </Button>
            </fieldset>
        </Form>
    );
}
