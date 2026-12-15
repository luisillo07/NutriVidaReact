import { useCallback, useEffect, useState } from "react";
import { api, mensajeApi } from "../api/nutrivida.js";

export default function useConsultaApi(ruta) {
    const [revision, setRevision] = useState(0);
    const [estado, setEstado] = useState({ ruta: "", revision: -1, datos: null, error: "" });
    const recargar = useCallback(() => setRevision(actual => actual + 1), []);

    useEffect(() => {
        if (!ruta) return;
        const control = new AbortController();
        api.get(ruta, { signal: control.signal }).then(({ data }) => {
            if (!control.signal.aborted) setEstado({ ruta, revision, datos: data, error: "" });
        }).catch(fallo => {
            if (!control.signal.aborted) {
                setEstado({ ruta, revision, datos: null, error: mensajeApi(fallo, "No se pudieron consultar los datos.") });
            }
        });
        return () => control.abort();
    }, [ruta, revision]);

    const vigente = estado.ruta === ruta && estado.revision === revision;
    return {
        datos: ruta && estado.ruta === ruta ? estado.datos : null,
        error: vigente ? estado.error : "",
        cargando: Boolean(ruta) && !vigente,
        recargar
    };
}
