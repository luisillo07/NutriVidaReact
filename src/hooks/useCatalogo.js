import { useCallback, useEffect, useState } from "react";
import { consultarCatalogo } from "../api/catalogo.js";
import { mensajeApi } from "../api/nutrivida.js";

export default function useCatalogo(recurso) {
    const [estado, setEstado] = useState({ recurso: "", datos: [], cargando: false, error: "" });
    const cargar = useCallback((signal) => consultarCatalogo(recurso, signal)
        .then(lista => {
            if (!signal?.aborted) setEstado({ recurso, datos: lista, cargando: false, error: "" });
        }).catch(fallo => {
            if (!signal?.aborted) setEstado(actual => ({ recurso,
                datos: actual.recurso === recurso ? actual.datos : [], cargando: false,
                error: mensajeApi(fallo, "No se pudo consultar el catálogo. Reintenta la conexión con el backend.") }));
        }), [recurso]);
    useEffect(() => {
        const control = new AbortController();
        cargar(control.signal);
        return () => control.abort();
    }, [cargar]);
    const actual = estado.recurso === recurso ? estado : { datos: [], cargando: true, error: "" };
    return { ...actual, recargar: () => {
        setEstado({ recurso, ...actual, cargando: true, error: "" });
        return cargar();
    } };
}
