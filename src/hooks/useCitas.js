import { useCallback, useEffect, useRef, useState } from "react";
import { api, mensajeApi } from "../api/nutrivida.js";
import { ROLES } from "../utils/roles.js";

const ruta = "/api/v1/citas";

export default function useCitas(usuario) {
    const propietario = Object.hasOwn(ROLES, usuario?.rolBackend) ? `${usuario.id}:${usuario.rolBackend}` : "";
    const sufijos = { ADMIN: "/administracion", NUTRICIONISTA: "/agenda", USUARIO: "" };
    const listado = ruta + (sufijos[usuario?.rolBackend] ?? "");
    const [lista, setLista] = useState({ propietario: "", datos: [], cargando: false, error: "" });
    const revision = useRef(0);
    const propietarioActual = useRef(propietario);

    const cargar = useCallback((signal) => {
        if (!propietario) return;
        const solicitud = ++revision.current;
        return api.get(listado, { signal }).then(({ data }) => {
            if (!signal?.aborted && solicitud === revision.current && propietarioActual.current === propietario) {
                setLista({ propietario, datos: data, cargando: false, error: "" });
            }
        }).catch(fallo => {
            if (!signal?.aborted && solicitud === revision.current && propietarioActual.current === propietario) {
                setLista(actual => ({ propietario, datos: actual.propietario === propietario ? actual.datos : [],
                    cargando: false, error: mensajeApi(fallo, "No se pudieron cargar las citas desde el backend.") }));
            }
        });
    }, [propietario, listado]);

    useEffect(() => {
        propietarioActual.current = propietario;
        revision.current++;
        if (!propietario) return;
        const control = new AbortController();
        cargar(control.signal);
        return () => control.abort();
    }, [cargar, propietario]);

    async function modificar(metodo, url, datos, mensaje, idEliminado) {
        try {
            const { data } = metodo === "delete" ? await api.delete(url) : await api[metodo](url, datos);
            if (propietarioActual.current !== propietario) return { correcto: true, mensaje };
            // Una consulta anterior no debe reemplazar la respuesta confirmada de una escritura.
            revision.current++;
            setLista(actual => {
                const datosActuales = actual.propietario === propietario ? actual.datos : [];
                return { propietario, cargando: false, error: "", datos: metodo === "delete"
                    ? datosActuales.filter(c => c.id !== idEliminado)
                    : [...datosActuales.filter(c => c.id !== data.id), data] };
            });
            void cargar();
            return { correcto: true, mensaje, cita: data };
        } catch (fallo) {
            return { correcto: false, mensaje: mensajeApi(fallo,
                fallo.response?.status === 404 ? "La cita ya no existe." : "No se pudo completar la operación. Reintenta la conexión con el backend."),
                errores: fallo.response?.data?.errores || {}, estadoHttp: fallo.response?.status };
        }
    }

    return {
        citas: lista.propietario === propietario ? lista.datos : [],
        cargando: Boolean(propietario) && (lista.propietario !== propietario || lista.cargando),
        error: lista.propietario === propietario ? lista.error : "",
        recargar: () => {
            setLista(actual => ({ propietario, datos: actual.propietario === propietario ? actual.datos : [], cargando: true, error: "" }));
            return cargar();
        },
        agendar: datos => modificar("post", ruta, datos, "Solicitud registrada. Tu cita está pendiente de confirmación."),
        reprogramar: (id, datos) => modificar("put", `${ruta}/${id}/reprogramacion`, datos, "Cita reprogramada. Queda pendiente de una nueva confirmación."),
        confirmar: id => modificar("patch", `${ruta}/${id}/estado`, { estado: "Confirmada" }, "Cita confirmada."),
        registrarResultado: (id, estado) => modificar("patch", `${ruta}/${id}/estado`, { estado }, "Resultado registrado."),
        cancelar: id => modificar("patch", `${ruta}/${id}/estado`, { estado: "Cancelada" }, "Cita cancelada. El horario vuelve a estar disponible."),
        eliminar: id => modificar("delete", `${ruta}/${id}`, undefined, "Cita archivada.", id)
    };
}
