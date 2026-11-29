import { useEffect, useState } from "react";
import { api, guardarToken, iniciarSesion, leerToken, SESION_INVALIDA, vencimiento } from "../api/nutrivida.js";

const rolesCitas = { ADMIN: "secretaria", USUARIO: "paciente" };

function adaptarPerfil(perfil) {
    if (!Object.hasOwn(rolesCitas, perfil?.rol)) throw new Error("Rol desconocido");
    return { ...perfil, rolBackend: perfil.rol, rol: rolesCitas[perfil.rol] };
}

export default function useSesion() {
    const [usuarioActual, setUsuarioActual] = useState(null);
    const [verificando, setVerificando] = useState(() => Boolean(leerToken()));
    const [errorSesion, setErrorSesion] = useState("");
    const [intento, setIntento] = useState(0);
    const [token, setToken] = useState(leerToken);

    function cerrarSesion() {
        guardarToken(null);
        setToken(null);
        setUsuarioActual(null);
        setVerificando(false);
        setErrorSesion("");
    }

    useEffect(() => {
        window.addEventListener(SESION_INVALIDA, cerrarSesion);
        return () => window.removeEventListener(SESION_INVALIDA, cerrarSesion);
    }, []);

    useEffect(() => {
        if (!token) return;
        const restante = vencimiento(token) - Date.now();
        if (!Number.isFinite(restante) || restante <= 0) {
            window.dispatchEvent(new Event(SESION_INVALIDA));
            return;
        }
        const reloj = window.setTimeout(() => window.dispatchEvent(new Event(SESION_INVALIDA)), restante);
        return () => window.clearTimeout(reloj);
    }, [token]);

    useEffect(() => {
        if (!verificando || !token || !(vencimiento(token) > Date.now())) return;
        const control = new AbortController();
        api.get("/api/v1/auth/sesion", { signal: control.signal })
            .then(({ data }) => {
                if (control.signal.aborted) return;
                setUsuarioActual(adaptarPerfil(data));
                setErrorSesion("");
                setVerificando(false);
            })
            .catch((error) => {
                if (control.signal.aborted || error.response?.status === 401) return;
                if (error.response?.status === 403) {
                    window.dispatchEvent(new Event(SESION_INVALIDA));
                    return;
                }
                setErrorSesion("No se pudo verificar la sesión. Reintenta o vuelve a iniciar sesión.");
            });
        return () => control.abort();
    }, [intento, token, verificando]);

    async function ingresar(credenciales) {
        const sesion = await iniciarSesion(credenciales);
        const perfil = adaptarPerfil(sesion.usuario);
        if (sesion.tipo !== "Bearer" || !(vencimiento(sesion.token) > Date.now())) {
            throw new Error("El servidor no devolvió una sesión válida");
        }
        setVerificando(false);
        setErrorSesion("");
        guardarToken(sesion.token);
        setToken(sesion.token);
        setUsuarioActual(perfil);
        return perfil;
    }

    function reintentar() {
        setErrorSesion("");
        setIntento((valor) => valor + 1);
    }

    return { usuarioActual, verificando, errorSesion, reintentar, cerrarSesion, ingresar };
}
