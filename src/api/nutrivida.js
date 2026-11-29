import axios from "axios";

const CLAVE_TOKEN = "nutrivida.token";
export const cliente = axios.create({ timeout: 10000 });
export const SESION_INVALIDA = "nutrivida:sesion-invalida";

export function leerToken() {
    return sessionStorage.getItem(CLAVE_TOKEN);
}

export function guardarToken(token) {
    if (token) sessionStorage.setItem(CLAVE_TOKEN, token);
    else sessionStorage.removeItem(CLAVE_TOKEN);
}

export function vencimiento(token) {
    try {
        const contenido = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        return Number(JSON.parse(atob(contenido)).exp) * 1000;
    } catch {
        return NaN;
    }
}

export const api = axios.create({ timeout: 10000 });

api.interceptors.request.use((config) => {
    const token = leerToken();
    if (token) config.headers.set("Authorization", "Bearer " + token);
    return config;
});

api.interceptors.response.use(undefined, (error) => {
    const token = leerToken();
    if (token && error.response?.status === 401 &&
        error.config?.headers?.get("Authorization") === "Bearer " + token) {
        window.dispatchEvent(new Event(SESION_INVALIDA));
    }
    return Promise.reject(error);
});

export async function iniciarSesion(credenciales) {
    const { data } = await cliente.post("/api/v1/auth/login", credenciales);
    return data;
}

export function mensajeApi(error, mensaje) {
    if (error.response?.status === 403) return "Tu cuenta no tiene permiso para realizar esta operación.";
    const datos = error.response?.data;
    if (error.response?.status === 400 || error.response?.status === 409) {
        return datos?.detail || (typeof datos === "string" && datos) || mensaje;
    }
    return mensaje;
}

export function registrarUsuario(datos) {
    return cliente.post("/api/v1/auth/registro", datos);
}
