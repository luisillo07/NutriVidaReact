import { useEffect } from "react";
import { Alert } from "react-bootstrap";
import EstadoDatos from "./estado_datos.jsx";
import useConsultaApi from "../../hooks/useConsultaApi.js";
import { formatearFechaCita } from "../../utils/citas.js";

export default function RecordatoriosCitas() {
    const consulta = useConsultaApi("/api/v1/recordatorios");
    const { recargar } = consulta;
    useEffect(() => {
        const intervalo = window.setInterval(recargar, 60_000);
        return () => window.clearInterval(intervalo);
    }, [recargar]);

    return <section className="mb-3">
        <h2 className="h5">Recordatorios</h2>
        {(!consulta.datos || consulta.error) && <EstadoDatos {...consulta} />}
        {consulta.datos?.length === 0 && <p className="text-secondary">Sin citas confirmadas próximas.</p>}
        {consulta.datos?.map(r => <Alert variant="info" key={r.id} className="py-2">
            <strong>{r.servicio}</strong> con {r.profesional} · {formatearFechaCita(r)}
        </Alert>)}
    </section>;
}
