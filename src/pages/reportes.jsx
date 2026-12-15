import { useState } from "react";
import { Button, Card, Col, Container, Form, ProgressBar, Row, Table } from "react-bootstrap";
import EstadoDatos from "../components/organisms/estado_datos.jsx";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import useConsultaApi from "../hooks/useConsultaApi.js";
import { obtenerFechaActual } from "../utils/citas.js";

const rotulos = {
    Pendiente: "Pendientes", Confirmada: "Confirmadas", Atendida: "Atendidas",
    Cancelada: "Canceladas", Inasistencia: "Inasistencias"
};

export default function Reportes({ usuarioActual, onCerrarSesion }) {
    const hoy = obtenerFechaActual();
    const [anio, mes] = hoy.split("-").map(Number);
    const finMes = new Date(Date.UTC(anio, mes, 0)).toISOString().slice(0, 10);
    const [fechas, setFechas] = useState({ desde: hoy.slice(0, 8) + "01", hasta: finMes });
    const [periodo, setPeriodo] = useState(fechas);
    const consulta = useConsultaApi("/api/v1/reportes?" + new URLSearchParams(periodo));
    const r = consulta.datos;

    function aplicar(evento) {
        evento.preventDefault();
        if (periodo.desde === fechas.desde && periodo.hasta === fechas.hasta) consulta.recargar();
        else setPeriodo(fechas);
    }

    return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
        <Container className="py-4">
            <h1>Reportes administrativos</h1>
            <Form onSubmit={aplicar} className="mb-4">
                <Row className="g-2 align-items-end">
                    <Col sm={4}><Form.Group controlId="reportes-desde">
                        <Form.Label>Desde</Form.Label>
                        <Form.Control required type="date" max={fechas.hasta} value={fechas.desde}
                            onChange={e => setFechas({ ...fechas, desde: e.target.value })} />
                    </Form.Group></Col>
                    <Col sm={4}><Form.Group controlId="reportes-hasta">
                        <Form.Label>Hasta</Form.Label>
                        <Form.Control required type="date" min={fechas.desde} value={fechas.hasta}
                            onChange={e => setFechas({ ...fechas, hasta: e.target.value })} />
                    </Form.Group></Col>
                    <Col sm={4}><Button variant="success" type="submit" disabled={consulta.cargando}>Aplicar filtro</Button></Col>
                </Row>
            </Form>
            <EstadoDatos {...consulta} />
            {r && !consulta.cargando && <>
                <Row xs={2} md={3} lg={4} className="g-2 mb-4">
                    <Indicador titulo="Total de citas" valor={r.total} />
                    {Object.entries(rotulos).map(([codigo, titulo]) => <Indicador key={codigo}
                        titulo={titulo} valor={r.estados[codigo]} />)}
                    <Indicador titulo="Tasa de inasistencia" valor={r.tasaInasistencia == null ? "Sin resultados" :
                        `${r.tasaInasistencia.toLocaleString("es-CL", { maximumFractionDigits: 1 })} %`} />
                </Row>
                <p className="small text-secondary">La tasa considera las citas atendidas y las inasistencias.</p>
                <h2 className="h4">Distribución por nutricionista</h2>
                {r.profesionales.length === 0 ? <p>No hay citas en el período.</p> :
                    <Table responsive striped>
                        <thead><tr><th>Nutricionista</th><th>Citas</th><th>Proporción del total</th></tr></thead>
                        <tbody>{r.profesionales.map(p => <tr key={p.id}>
                            <td>{p.nombre}</td><td>{p.cantidad}</td>
                            <td style={{ minWidth: "10rem" }}><ProgressBar variant="success" now={100 * p.cantidad / r.total}
                                aria-label={`Proporción de citas de ${p.nombre}`} /></td>
                        </tr>)}</tbody>
                    </Table>}
                <h2 className="h4 mt-4">Disponibilidad crítica</h2>
                <p className="small text-secondary">Cupos de la agenda compartida para los próximos siete días.</p>
                {r.serviciosCriticos.length === 0 ? <p>No hay servicios activos con disponibilidad crítica.</p> :
                    <Table responsive striped>
                        <thead><tr><th>Servicio</th><th>Cupos libres</th><th>Umbral</th></tr></thead>
                        <tbody>{r.serviciosCriticos.map(s => <tr key={s.id}>
                            <td>{s.nombre}</td><td>{s.cupos}</td><td>{s.umbral}</td>
                        </tr>)}</tbody>
                    </Table>}
            </>}
        </Container>
    </PlantillaPrincipal>;
}

function Indicador({ titulo, valor }) {
    return <Col><Card className="h-100"><Card.Body>
        <h2 className="h6">{titulo}</h2><p className="fs-4 fw-semibold mb-0">{valor}</p>
    </Card.Body></Card></Col>;
}
