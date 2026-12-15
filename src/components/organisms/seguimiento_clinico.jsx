import { Card, Table } from "react-bootstrap";
const formatoFecha = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeZone: "UTC" });
const fecha = valor => formatoFecha.format(new Date(valor + "T00:00:00Z"));
const numero = valor => Number(valor).toLocaleString("es-CL", { maximumFractionDigits: 2 });

function EvolucionPeso({ mediciones }) {
    const recientes = mediciones.slice(-12);
    const maximo = Math.max(...recientes.map(m => Number(m.peso)));
    return <figure>
        <figcaption className="mb-2 fw-semibold">Evolución del peso (kg)</figcaption>
        <ol className="list-unstyled d-flex gap-2 overflow-auto pb-2 mb-0">
            {recientes.map(m => <li key={m.id} className="text-center small flex-shrink-0" style={{ width: "5rem" }}>
                <div className="d-flex flex-column justify-content-end align-items-center" style={{ height: "8rem" }}>
                    <span className="fw-semibold">{numero(m.peso)}</span>
                    <span aria-hidden="true" className="bg-success rounded-top w-50"
                        style={{ height: `${85 * Number(m.peso) / maximo}%` }} />
                </div>
                <time dateTime={m.fecha}>{m.fecha.slice(8, 10)}/{m.fecha.slice(5, 7)}/{m.fecha.slice(0, 4)}</time>
            </li>)}
        </ol>
    </figure>;
}

export default function SeguimientoClinico({ seguimiento, onEditarPlan }) {
    const { ficha, mediciones, planes } = seguimiento;
    return <>
        <section className="mb-4">
            <h3 className="h5">Ficha clínica</h3>
            <dl className="mb-0">
                <dt>Antecedentes</dt><dd className="text-break" style={{ whiteSpace: "pre-wrap" }}>{ficha.antecedentes || "Sin antecedentes registrados."}</dd>
                <dt>Observaciones</dt><dd className="text-break" style={{ whiteSpace: "pre-wrap" }}>{ficha.observaciones || "Sin observaciones registradas."}</dd>
            </dl>
        </section>
        <section className="mb-4">
            <h3 className="h5">Historial de mediciones</h3>
            {!mediciones.length && <p>Sin mediciones registradas.</p>}
            {mediciones.length > 0 && <>
                <EvolucionPeso mediciones={mediciones} />
                <Table responsive striped size="sm">
                    <thead><tr><th>Fecha</th><th>Peso (kg)</th><th>Altura (cm)</th><th>Cintura (cm)</th><th>IMC</th></tr></thead>
                    <tbody>{mediciones.map(m => <tr key={m.id}>
                        <td>{fecha(m.fecha)}</td><td>{numero(m.peso)}</td><td>{numero(m.altura)}</td>
                        <td>{numero(m.cintura)}</td><td>{numero(m.imc)}</td>
                    </tr>)}</tbody>
                </Table>
            </>}
        </section>
        <section>
            <h3 className="h5">Planes alimenticios</h3>
            {!planes.length && <p>Sin planes registrados.</p>}
            {planes.map(plan => <Card className="mb-2" key={plan.id}>
                <Card.Body>
                    <Card.Title as="h4" className="h6 text-break">{plan.objetivo}</Card.Title>
                    <p className="small text-secondary">{fecha(plan.fechaInicio)} a {fecha(plan.fechaFin)}</p>
                    <p className="text-break" style={{ whiteSpace: "pre-wrap" }}>{plan.indicaciones}</p>
                    {onEditarPlan && <button className="btn btn-sm btn-outline-success" type="button"
                        onClick={() => onEditarPlan(plan)}>Editar plan</button>}
                </Card.Body>
            </Card>)}
        </section>
    </>;
}
