import { useState } from "react";
import { Alert, Button, Col, Container, Form, Row, Table } from "react-bootstrap";
import { api, mensajeApi } from "../api/nutrivida.js";
import EstadoDatos from "../components/organisms/estado_datos.jsx";
import CampoSeleccion from "../components/molecules/campo_seleccion.jsx";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import useConsultaApi from "../hooks/useConsultaApi.js";

const ruta = "/api/v1/clinica/asignaciones";

export default function Asignaciones({ usuarioActual, onCerrarSesion }) {
    const listado = useConsultaApi(ruta);
    const cuentas = useConsultaApi("/api/v1/usuarios");
    const [paciente, setPaciente] = useState("");
    const [profesional, setProfesional] = useState("");
    const [guardando, setGuardando] = useState(false);
    const [resultado, setResultado] = useState(null);
    const activas = (cuentas.datos ?? []).filter(u => u.activo === "S");
    const pacientes = activas.filter(u => u.rol === "USUARIO").map(u => ({
        valor: String(u.idUsuario), texto: `${u.nombre} ${u.apellido} (${u.correo})`
    }));
    const profesionales = activas.filter(u => u.rol === "NUTRICIONISTA" && u.nutricionista).map(u => ({
        valor: String(u.nutricionista.id), texto: u.nutricionista.nombre
    }));

    async function cambiar(idPaciente, idProfesional, revocar) {
        if (guardando) return;
        setGuardando(true);
        setResultado(null);
        try {
            const destino = `${ruta}/${idPaciente}/${idProfesional}`;
            if (revocar) await api.delete(destino);
            else await api.put(destino);
            listado.recargar();
            setResultado({ ok: true, texto: revocar ? "Asignación revocada." : "Paciente asignado." });
        } catch (fallo) {
            setResultado({ ok: false, texto: mensajeApi(fallo, "No se pudo actualizar la asignación.") });
        } finally {
            setGuardando(false);
        }
    }

    return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
        <Container className="py-4">
            <h1>Asignaciones de pacientes</h1>
            <p>La asignación habilita al profesional para registrar el seguimiento de ese paciente.</p>
            <EstadoDatos {...cuentas} />
            {resultado && <Alert variant={resultado.ok ? "success" : "danger"} role="status">{resultado.texto}</Alert>}
            {cuentas.datos && <Form onSubmit={e => {
                e.preventDefault();
                if (paciente && profesional) void cambiar(paciente, profesional, false);
            }}>
                <fieldset disabled={guardando}>
                    <Row>
                        <Col md={6}><CampoSeleccion id="asignar-paciente" label="Paciente" valor={paciente}
                            opciones={pacientes} onChange={setPaciente} /></Col>
                        <Col md={6}><CampoSeleccion id="asignar-profesional" label="Nutricionista" valor={profesional}
                            opciones={profesionales} onChange={setProfesional} /></Col>
                    </Row>
                    {(!pacientes.length || !profesionales.length) && <p role="status">
                        Se necesita un paciente activo y un profesional vinculado a una cuenta activa.
                    </p>}
                    <Button type="submit" variant="success" disabled={!paciente || !profesional}>
                        {guardando ? "Actualizando…" : "Asignar paciente"}
                    </Button>
                </fieldset>
            </Form>}
            <section className="mt-4">
                <h2 className="h4">Asignaciones registradas</h2>
                <EstadoDatos {...listado} />
                {listado.datos?.length === 0 && <p>No hay asignaciones registradas.</p>}
                {listado.datos?.length > 0 && <Table responsive striped>
                    <thead><tr><th>Paciente</th><th>Nutricionista</th><th>Estado</th><th>Acción</th></tr></thead>
                    <tbody>{listado.datos.map(a => <tr key={`${a.idPaciente}:${a.idNutricionista}`}>
                        <td>{a.paciente}</td><td>{a.nutricionista}</td><td>{a.activa ? "Activa" : "Revocada"}</td>
                        <td>{a.activa && <Button variant="outline-danger" size="sm" disabled={guardando}
                            onClick={() => cambiar(a.idPaciente, a.idNutricionista, true)}>Revocar</Button>}</td>
                    </tr>)}</tbody>
                </Table>}
            </section>
        </Container>
    </PlantillaPrincipal>;
}
