import { useState } from "react";
import { Alert, Button, Form, Modal } from "react-bootstrap";
import { api, mensajeApi } from "../../api/nutrivida.js";
import useConsultaApi from "../../hooks/useConsultaApi.js";
import { obtenerFechaActual } from "../../utils/citas.js";
import CampoSeleccion from "../molecules/campo_seleccion.jsx";
import EstadoDatos from "./estado_datos.jsx";
import SeguimientoClinico from "./seguimiento_clinico.jsx";

const ruta = "/api/v1/clinica/pacientes";
const titulos = { ficha: "Editar ficha", mediciones: "Registrar medición", planes: "Plan alimenticio" };

export default function PacientesNutricionista() {
    const pacientes = useConsultaApi(ruta);
    const [paciente, setPaciente] = useState("");
    const consulta = useConsultaApi(paciente ? `${ruta}/${paciente}` : "");
    const [modal, setModal] = useState(null);
    const [operacion, setOperacion] = useState({ ocupado: false, error: "", aviso: "" });

    function abrir(tipo, datos = {}) {
        setOperacion({ ocupado: false, error: "", aviso: "" });
        setModal({ tipo, datos });
    }

    async function guardar(evento) {
        evento.preventDefault();
        if (operacion.ocupado) return;
        const datos = Object.fromEntries(new FormData(evento.currentTarget));
        if (modal.tipo === "planes" && datos.fechaFin < datos.fechaInicio) {
            setOperacion({ ocupado: false, aviso: "", error: "La fecha final debe ser igual o posterior a la inicial." });
            return;
        }
        if (modal.tipo === "mediciones") {
            for (const campo of ["peso", "altura", "cintura"]) datos[campo] = Number(datos[campo]);
        }
        setOperacion({ ocupado: true, error: "", aviso: "" });
        try {
            const destino = `${ruta}/${paciente}/${modal.tipo}`;
            if (modal.tipo === "ficha") await api.put(destino, datos);
            else if (modal.datos.id) await api.put(`${destino}/${modal.datos.id}`, datos);
            else await api.post(destino, datos);
            consulta.recargar();
            setModal(null);
            setOperacion({ ocupado: false, error: "", aviso: "Seguimiento actualizado." });
        } catch (fallo) {
            if (fallo.response?.status === 403) {
                setModal(null);
                consulta.recargar();
                pacientes.recargar();
            }
            setOperacion({ ocupado: false, aviso: "", error: mensajeApi(fallo, "No se pudo guardar el registro.") });
        }
    }

    return <section>
        <h2 className="h4">Pacientes asignados</h2>
        <EstadoDatos {...pacientes} />
        {pacientes.datos?.length === 0 && <p>Aún no tienes pacientes asignados.</p>}
        {pacientes.datos?.length > 0 && <CampoSeleccion id="paciente-clinico" label="Paciente" valor={paciente}
            opciones={pacientes.datos.map(p => ({ valor: String(p.idPaciente), texto: p.paciente }))}
            onChange={valor => {
                setPaciente(valor);
                setOperacion({ ocupado: false, error: "", aviso: "" });
            }} />}
        <EstadoDatos {...consulta} />
        {operacion.aviso && <Alert variant="success" role="status">{operacion.aviso}</Alert>}
        {operacion.error && !modal && <Alert variant="danger" role="alert">{operacion.error}</Alert>}
        {consulta.datos && !consulta.cargando && <>
            <div className="d-flex gap-2 flex-wrap mb-3">
                <Button variant="outline-success" onClick={() => abrir("ficha", consulta.datos.ficha)}>Editar ficha</Button>
                <Button variant="outline-success" onClick={() => abrir("mediciones", { fecha: obtenerFechaActual() })}>Registrar medición</Button>
                <Button variant="success" onClick={() => abrir("planes", { fechaInicio: obtenerFechaActual() })}>Crear plan</Button>
            </div>
            <SeguimientoClinico seguimiento={consulta.datos} onEditarPlan={plan => abrir("planes", plan)} />
        </>}
        {modal && <Modal show onHide={() => { if (!operacion.ocupado) setModal(null); }}
            backdrop={operacion.ocupado ? "static" : true} keyboard={!operacion.ocupado}>
            <Modal.Header closeButton={!operacion.ocupado}><Modal.Title>{titulos[modal.tipo]}</Modal.Title></Modal.Header>
            <Form onSubmit={guardar}>
                <Modal.Body>
                    {operacion.error && <Alert variant="danger" role="alert">{operacion.error}</Alert>}
                    <fieldset disabled={operacion.ocupado}>
                        {modal.tipo === "ficha" && <>
                            <Campo name="antecedentes" label="Antecedentes" texto maxLength={2000} datos={modal.datos} />
                            <Campo name="observaciones" label="Observaciones" texto maxLength={2000} datos={modal.datos} />
                        </>}
                        {modal.tipo === "mediciones" && <>
                            <Campo name="fecha" label="Fecha" type="date" max={obtenerFechaActual()} required datos={modal.datos} />
                            <Campo name="peso" label="Peso (kg)" type="number" min={0.1} max={999.99} step={0.01} required datos={modal.datos} />
                            <Campo name="altura" label="Altura (cm)" type="number" min={10} max={300} step={0.01} required datos={modal.datos} />
                            <Campo name="cintura" label="Cintura (cm)" type="number" min={0.1} max={999.99} step={0.01} required datos={modal.datos} />
                        </>}
                        {modal.tipo === "planes" && <>
                            <Campo name="objetivo" label="Objetivo" maxLength={500} required datos={modal.datos} />
                            <Campo name="indicaciones" label="Indicaciones" texto maxLength={2000} required datos={modal.datos} />
                            <Campo name="fechaInicio" label="Fecha inicial" type="date" required datos={modal.datos} />
                            <Campo name="fechaFin" label="Fecha final" type="date" required datos={modal.datos} />
                        </>}
                    </fieldset>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="outline-secondary" disabled={operacion.ocupado} onClick={() => setModal(null)}>Volver</Button>
                    <Button variant="success" type="submit" disabled={operacion.ocupado}>
                        {operacion.ocupado ? "Guardando…" : "Guardar"}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>}
    </section>;
}

function Campo({ name, label, texto, datos, ...atributos }) {
    return <Form.Group controlId={`clinica-${name}`} className="mb-3">
        <Form.Label>{label}</Form.Label>
        <Form.Control name={name} as={texto ? "textarea" : undefined} rows={texto ? 4 : undefined}
            defaultValue={datos[name] ?? ""} {...atributos} />
    </Form.Group>;
}
