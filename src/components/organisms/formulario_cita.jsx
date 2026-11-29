import { useEffect, useState } from "react";
import { Alert, Form, Row, Col } from "react-bootstrap";
import FormularioCampo from "../molecules/formulario_campo";
import Boton from "../atoms/boton";
import CampoSeleccion from "../molecules/campo_seleccion.jsx";
import useCatalogo from "../../hooks/useCatalogo.js";
import EstadoDatos from "./estado_datos.jsx";
import { cliente, mensajeApi } from "../../api/nutrivida.js";
import { normalizarRut } from "../../utils/validaciones.js";
import { DURACION_CITA, obtenerFechaActual, validarSolicitudCita } from "../../utils/citas.js";


function FormularioCita({ citas, onAgendar }) {
    const catalogo = useCatalogo("nutricionistas");
    const catalogoServicios = useCatalogo("servicios");
    const nutricionistas = catalogo.datos;
    const [idServicio, setIdServicio] = useState("");
    const opcionesServicios = catalogoServicios.datos.map(servicio => ({
        valor: String(servicio.id),
        texto: servicio.nombre
    }));
    const [enviando, setEnviando] = useState(false);
    const [respuestaDisponibilidad, setDisponibilidad] = useState({ clave: "", horas: [], cargando: false, error: "" });
    const [nombre, setNombre] = useState("");
    const [rut, setRut] = useState("");
    const [correo, setCorreo] = useState("");
    const [telefono, setTelefono] = useState("");
    const [nutricionistaCodigo, setNutricionistaCodigo] = useState("");
    const opcionesNutricionistas = nutricionistas.map((nutricionista) => ({
        valor: nutricionista.codigo,
        texto: nutricionista.nombre
    }));
    const [fecha, setFecha] = useState("");
    const [hora, setHora] = useState("");
    const [motivo, setMotivo] = useState("");
    const [errores, setErrores] = useState({});
    const [resultado, setResultado] = useState(null);
    const profesional = nutricionistas.find((item) => item.codigo === nutricionistaCodigo);
    const claveDisponibilidad = profesional && fecha ? `${profesional.id}:${fecha}` : "";
    const disponibilidad = respuestaDisponibilidad.clave === claveDisponibilidad ? respuestaDisponibilidad
        : { horas: [], cargando: Boolean(claveDisponibilidad), error: "" };

    useEffect(() => {
        if (!profesional || !fecha) return;
        const control = new AbortController();
        cliente.get(`/api/v1/nutricionistas/${profesional.id}/disponibilidad`, { params: { fecha }, signal: control.signal })
            .then(({ data }) => {
                if (!control.signal.aborted) setDisponibilidad({ clave: claveDisponibilidad, horas: data.horasOcupadas, cargando: false, error: "" });
            })
            .catch((fallo) => {
                if (!control.signal.aborted) setDisponibilidad({ clave: claveDisponibilidad, horas: [], cargando: false,
                    error: mensajeApi(fallo, "No se pudo consultar la disponibilidad. El horario se verificará al solicitar la cita.") });
            });
        return () => control.abort();
    }, [profesional, fecha, claveDisponibilidad]);

    async function envio(evento) {
        evento.preventDefault();
        if (enviando || catalogo.cargando || catalogo.error || catalogoServicios.cargando || catalogoServicios.error) return;
        setResultado(null);

        const datos = {
            nombre,
            rut: normalizarRut(rut),
            correo,
            telefono,
            nutricionistaCodigo,
            idServicio: idServicio === "" ? null : Number(idServicio),
            fecha,
            hora,
            motivo
        };
        const nuevosErrores = {
            ...validarSolicitudCita(datos, nutricionistas, citas),
            idServicio: catalogoServicios.datos.some(servicio => servicio.id === datos.idServicio)
                ? "" : "Selecciona un servicio disponible."
        };
        setErrores(nuevosErrores);

        const hayErrores = Object.values(nuevosErrores).some(
            (error) => error !== ""
        );

        if (hayErrores) {
            return;
        }

        setEnviando(true);
        let respuesta;
        try {
            respuesta = await onAgendar(datos);
        } catch (fallo) {
            respuesta = { correcto: false, mensaje: mensajeApi(fallo, "No se pudo registrar la cita.") };
        } finally {
            setEnviando(false);
        }
        setResultado(respuesta);
        if (!respuesta.correcto) {
            setErrores(respuesta.errores || {});
            return;
        }

        setNombre("");
        setRut("");
        setCorreo("");
        setTelefono("");
        setNutricionistaCodigo("");
        setIdServicio("");
        setFecha("");
        setHora("");
        setMotivo("");
        setErrores({});
    }

    return (
        <Form onSubmit={envio} noValidate>
            <EstadoDatos {...catalogo} />
            <EstadoDatos {...catalogoServicios} />
            {resultado && (
                <Alert variant={resultado.correcto ? "success" : "danger"} role="status"
                    dismissible onClose={() => setResultado(null)}>
                    {resultado.mensaje}
                </Alert>
            )}

            <fieldset className="mb-4">
                <legend className="h5 mb-3">
                    Datos del paciente
                </legend>

                <Row>
                    <Col xs={12} md={6}>
                        <FormularioCampo
                            id="cita-nombre"
                            label="Nombre completo"
                            type="text"
                            valor={nombre}
                            onChange={setNombre}
                            error={errores.nombre}
                        />
                    </Col>

                    <Col xs={12} md={6}>
                        <FormularioCampo
                            id="cita-rut"
                            label="RUT"
                            type="text"
                            valor={rut}
                            onChange={setRut}
                            error={errores.rut}
                        />
                    </Col>

                    <Col xs={12} md={6}>
                        <FormularioCampo
                            id="cita-correo"
                            label="Correo electrónico"
                            type="email"
                            valor={correo}
                            onChange={setCorreo}
                            error={errores.correo}
                        />
                    </Col>

                    <Col xs={12} md={6}>
                        <FormularioCampo
                            id="cita-telefono"
                            label="Teléfono"
                            type="tel"
                            valor={telefono}
                            onChange={setTelefono}
                            error={errores.telefono}
                        />
                    </Col>
                </Row>
            </fieldset>

            <fieldset className="mb-3">
                <legend className="h5 mb-3">Datos de la cita</legend>
                <CampoSeleccion
                    id="cita-servicio"
                    label="Servicio"
                    valor={idServicio}
                    onChange={setIdServicio}
                    opciones={opcionesServicios}
                    error={errores.idServicio}
                />
                <CampoSeleccion
                    id="cita-nutricionista"
                    label="Nutricionista"
                    valor={nutricionistaCodigo}
                    onChange={setNutricionistaCodigo}
                    opciones={opcionesNutricionistas}
                    error={errores.nutricionistaCodigo}
                />
                <p className="small text-secondary">
                    Las citas duran {DURACION_CITA} minutos.
                    {profesional && ` Atención: ${profesional.diasAtencion}, de ${profesional.horaInicio} a ${profesional.horaFin}.`}
                </p>
                <Row>
                    <Col xs={12} md={6}>
                        <FormularioCampo
                            id="cita-fecha" label="Fecha" type="date"
                            valor={fecha} onChange={setFecha} error={errores.fecha}
                            min={obtenerFechaActual()}
                        />
                    </Col>
                    <Col xs={12} md={6}>
                        <FormularioCampo
                            id="cita-hora" label="Hora" type="time"
                            valor={hora} onChange={setHora} error={errores.hora}
                            min={profesional?.horaInicio} max={profesional?.horaFin}
                            step={DURACION_CITA * 60}
                        />
                    </Col>
                </Row>
                {disponibilidad.cargando && <p role="status">Consultando disponibilidad…</p>}
                {disponibilidad.error && <Alert variant="warning">{disponibilidad.error}</Alert>}
                {!disponibilidad.cargando && disponibilidad.horas.length > 0 && (
                    <p role="status" className="small text-secondary">Horarios ocupados: {disponibilidad.horas.join(", ")}.</p>
                )}
                <FormularioCampo
                    id="cita-motivo" label="Motivo de consulta" as="textarea" rows={3}
                    valor={motivo} onChange={setMotivo} error={errores.motivo}
                />
            </fieldset>

            <Boton
                type="submit"
                texto="Solicitar cita"
                disabled={enviando || catalogo.cargando || Boolean(catalogo.error)
                    || catalogoServicios.cargando || Boolean(catalogoServicios.error)}
            />

        </Form>
    )
}

export default FormularioCita;
