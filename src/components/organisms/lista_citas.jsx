import { useState } from "react";
import { Alert, Button, Col, Form, Modal, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import Boton from "../atoms/boton.jsx";
import FormularioCampo from "../molecules/formulario_campo.jsx";
import CampoSeleccion from "../molecules/campo_seleccion.jsx";
import TarjetaCita from "../molecules/tarjeta_cita.jsx";
import { api, mensajeApi } from "../../api/nutrivida.js";
import EstadoDatos from "./estado_datos.jsx";
import useConsultaApi from "../../hooks/useConsultaApi.js";
import { DURACION_CITA, formatearFechaCita, obtenerFechaActual } from "../../utils/citas.js";

function ListaCitas({ estadoCitas, citas, usuarioActual, onConfirmar, onReprogramar, onCancelar, onEliminar, onResultado }) {
    const [ocupado, setOcupado] = useState(false);
    const [accion, setAccion] = useState(null);
    const [fecha, setFecha] = useState("");
    const [hora, setHora] = useState("");
    const [errores, setErrores] = useState({});
    const [resultado, setResultado] = useState(null);
    const titulos = {
        detalle: "Detalle de cita", confirmar: "Confirmar cita", reprogramar: "Reprogramar cita",
        cancelar: "Cancelar cita", eliminar: "Archivar cita cancelada",
        atender: "Registrar atención", inasistencia: "Registrar inasistencia"
    };
    const ordenadas = [...citas].sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
    const profesional = accion?.cita.nutricionista;
    const rutaCita = accion ? `/api/v1/citas/${accion.cita.id}` : "";
    const historial = useConsultaApi(accion?.tipo === "detalle" ? `${rutaCita}/historial` : "");
    const disponibilidad = useConsultaApi(accion?.tipo === "reprogramar" && fecha
        ? `${rutaCita}/disponibilidad?fecha=${encodeURIComponent(fecha)}` : "");
    const horas = disponibilidad.datos?.horasDisponibles ?? [];
    const puedeReprogramar = horas.includes(hora) && !disponibilidad.cargando && !disponibilidad.error;

    async function abrirAccion(tipo, cita) {
        if (ocupado) return;
        setOcupado(true);
        setResultado(null);
        try {
            const { data } = await api.get(`/api/v1/citas/${cita.id}`);
            if (tipo === "detalle") historial.recargar();
            if (tipo === "reprogramar") disponibilidad.recargar();
            setAccion({ tipo, cita: data });
            setFecha(data.fecha);
            setHora(data.hora);
            setErrores({});
        } catch (fallo) {
            setResultado({ correcto: false, mensaje: mensajeApi(fallo,
                fallo.response?.status === 404 ? "La cita ya no existe." : "No se pudo consultar la cita.") });
        } finally {
            setOcupado(false);
        }
    }

    async function procesarAccion(evento) {
        evento.preventDefault();
        if (ocupado || accion.tipo === "detalle" || (accion.tipo === "reprogramar" && !puedeReprogramar)) return;
        setOcupado(true);
        let respuesta;
        try {
            if (accion.tipo === "reprogramar") {
                respuesta = await onReprogramar(accion.cita.id, { fecha, hora });
            } else if (accion.tipo === "confirmar") {
                respuesta = await onConfirmar(accion.cita.id);
            } else if (accion.tipo === "cancelar") {
                respuesta = await onCancelar(accion.cita.id);
            } else if (accion.tipo === "atender" || accion.tipo === "inasistencia") {
                respuesta = await onResultado(accion.cita.id, accion.tipo === "atender" ? "Atendida" : "Inasistencia");
            } else {
                respuesta = await onEliminar(accion.cita.id);
            }
        } catch (fallo) {
            respuesta = { correcto: false, mensaje: mensajeApi(fallo, "No se pudo modificar la cita.") };
        } finally {
            setOcupado(false);
        }

        setResultado(respuesta);
        setErrores(respuesta.errores || {});
        if (respuesta.correcto) setAccion(null);
        else if (accion.tipo === "reprogramar" && respuesta.estadoHttp === 409) {
            setHora("");
            disponibilidad.recargar();
        }
    }

    return (
        <>
            {estadoCitas && <>
                <EstadoDatos {...estadoCitas} />
                <Button className="mb-3" variant="outline-success" disabled={estadoCitas.cargando || ocupado}
                    onClick={estadoCitas.recargar}>Actualizar citas</Button>
            </>}
            {ocupado && !accion && <p role="status">Consultando cita…</p>}
            {resultado && !accion && (
                <Alert variant={resultado.correcto ? "success" : "danger"} role="status"
                    dismissible onClose={() => setResultado(null)}>
                    {resultado.mensaje}
                </Alert>
            )}

            {citas.length === 0 && !estadoCitas?.cargando && !estadoCitas?.error ? (
                <Alert variant="info" role="status">No hay citas para mostrar.</Alert>
            ) : (
                <Row className="g-4">
                    {ordenadas.map((cita) => (
                        <Col key={cita.id} xs={12} xl={6}>
                            <TarjetaCita cita={cita} usuarioActual={usuarioActual}
                                profesional={cita.nutricionista}
                                onAccion={abrirAccion} />
                        </Col>
                    ))}
                </Row>
            )}

            {accion && (
                <Modal show onHide={() => { if (!ocupado) setAccion(null); }} centered>
                    <Form onSubmit={procesarAccion} noValidate>
                        <Modal.Header closeButton>
                            <Modal.Title as="h2" className="h5">{titulos[accion.tipo]}</Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            <p className="mb-1"><strong>{accion.cita.nombre}</strong> con {profesional?.nombre}.</p>
                            <p>{formatearFechaCita(accion.cita)}</p>
                            <p><strong>Servicio:</strong> {accion.cita.servicio?.nombre}</p>

                            {resultado && !resultado.correcto && (
                                <Alert variant="danger">{resultado.mensaje}
                                    {accion.tipo !== "reprogramar" && Object.values(errores).filter(Boolean).map((error) => (
                                        <p key={error} className="mb-0">{error}</p>
                                    ))}
                                </Alert>
                            )}

                            {accion.tipo === "detalle" ? (
                                <>
                                    <p><strong>Estado:</strong> {accion.cita.estado}</p>
                                    <p><strong>RUT:</strong> {accion.cita.rut.slice(0, -1)}-{accion.cita.rut.slice(-1)}</p>
                                    <p className="text-break"><strong>Correo:</strong> {accion.cita.correo}</p>
                                    <p><strong>Teléfono:</strong> {accion.cita.telefono}</p>
                                    {accion.cita.motivo && <p className="text-break"><strong>Motivo:</strong> {accion.cita.motivo}</p>}
                                    <Link to={`/citas/${accion.cita.id}/comprobante`} className="btn btn-outline-success mb-3">
                                        Ver comprobante
                                    </Link>
                                    <h3 className="h6">Historial</h3>
                                    <EstadoDatos {...historial} />
                                    {!historial.cargando && historial.datos?.length === 0 && <p>No hay cambios registrados.</p>}
                                    {!historial.cargando && historial.datos?.length > 0 && <ul className="small mb-0">
                                        {historial.datos.map(e => <li key={e.id}>
                                            {e.registradoEn.slice(0, 16).replace("T", " ")} · {acciones[e.accion] ?? e.accion}
                                            {" · "}{e.estado} · {e.fecha} {e.hora}
                                        </li>)}
                                    </ul>}
                                </>
                            ) : accion.tipo === "reprogramar" ? (
                                <>
                                    <p className="small text-secondary">
                                        Atención: {profesional?.diasAtencion}, de {profesional?.horaInicio} a {profesional?.horaFin}.
                                        Cada cita dura {DURACION_CITA} minutos y volverá a quedar Pendiente.
                                    </p>
                                    <FormularioCampo id="reprogramar-fecha" label="Nueva fecha" type="date"
                                        valor={fecha} onChange={valor => { setFecha(valor); setHora(""); }}
                                        error={errores.fecha} min={obtenerFechaActual()} />
                                    <EstadoDatos {...disponibilidad} />
                                    {horas.length > 0 && !disponibilidad.cargando && <CampoSeleccion id="reprogramar-hora"
                                        label="Horarios disponibles" valor={hora} onChange={setHora} error={errores.hora}
                                        opciones={horas.map(h => ({ valor: h, texto: h }))} />}
                                    {disponibilidad.datos && !disponibilidad.cargando && !horas.length && <p>No hay bloques libres.</p>}
                                </>
                            ) : (
                                <p className="mb-0">
                                    {accion.tipo === "confirmar" && "¿Deseas confirmar esta solicitud?"}
                                    {accion.tipo === "cancelar" && "¿Deseas cancelar esta cita? El horario quedará disponible."}
                                    {accion.tipo === "eliminar" && "¿Deseas archivar esta cita cancelada? El comprobante y el historial se conservarán."}
                                    {accion.tipo === "atender" && "¿Confirmas que el paciente asistió a la cita?"}
                                    {accion.tipo === "inasistencia" && "¿Confirmas que el paciente no asistió a la cita?"}
                                </p>
                            )}
                        </Modal.Body>
                        <Modal.Footer>
                            <Boton texto="Volver" variant="outline-secondary" className="flex-fill"
                                disabled={ocupado}
                                onClick={() => setAccion(null)} />
                            {accion.tipo !== "detalle" && <Boton type="submit" texto={titulos[accion.tipo]} className="flex-fill"
                                disabled={ocupado || (accion.tipo === "reprogramar" && !puedeReprogramar)}
                                variant={["cancelar", "eliminar"].includes(accion.tipo) ? "danger" : "success"} />}
                        </Modal.Footer>
                    </Form>
                </Modal>
            )}
        </>
    );
}

const acciones = { MIGRADA: "Estado al migrar", RESERVADA: "Reserva", REPROGRAMADA: "Reprogramación",
    ESTADO: "Cambio de estado", ARCHIVADA: "Archivo" };

export default ListaCitas;
