import { useState } from "react";
import { Alert, Form, Row, Col } from "react-bootstrap";
import { Link } from "react-router-dom";
import FormularioCampo from "../molecules/formulario_campo";
import Boton from "../atoms/boton";
import CampoSeleccion from "../molecules/campo_seleccion.jsx";
import useCatalogo from "../../hooks/useCatalogo.js";
import useConsultaApi from "../../hooks/useConsultaApi.js";
import EstadoDatos from "./estado_datos.jsx";
import { mensajeApi } from "../../api/nutrivida.js";
import { normalizarRut, validarObligatorio, validarRut, validarTelefono } from "../../utils/validaciones.js";
import { DURACION_CITA, obtenerFechaActual } from "../../utils/citas.js";


function FormularioCita({ usuarioActual, contacto, onAgendar, servicioInicial = "" }) {
    const catalogo = useCatalogo("nutricionistas");
    const catalogoServicios = useCatalogo("servicios");
    const nutricionistas = catalogo.datos;
    const [idServicio, setIdServicio] = useState(servicioInicial);
    const opcionesServicios = catalogoServicios.datos.map(servicio => ({
        valor: String(servicio.id),
        texto: servicio.nombre
    }));
    const [enviando, setEnviando] = useState(false);
    const [rutIngresado, setRut] = useState(null);
    const [telefonoIngresado, setTelefono] = useState(null);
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
    const disponibilidad = useConsultaApi(profesional && fecha
        ? `/api/v1/nutricionistas/${profesional.id}/disponibilidad?fecha=${encodeURIComponent(fecha)}` : "");
    const horas = disponibilidad.datos?.horasDisponibles ?? [];
    const nombre = usuarioActual ? `${usuarioActual.nombre} ${usuarioActual.apellido}` : "";
    const correo = usuarioActual?.correo ?? "";
    const rut = rutIngresado ?? contacto?.rut ?? "";
    const telefono = telefonoIngresado ?? contacto?.telefono ?? "";

    async function envio(evento) {
        evento.preventDefault();
        if (enviando || catalogo.cargando || catalogo.error || catalogoServicios.cargando
                || catalogoServicios.error || disponibilidad.cargando || disponibilidad.error) return;
        setResultado(null);

        const datos = {
            rut: normalizarRut(rut),
            telefono,
            nutricionistaCodigo,
            idServicio: idServicio === "" ? null : Number(idServicio),
            fecha,
            hora,
            motivo
        };
        const nuevosErrores = {
            rut: validarRut(datos.rut),
            telefono: validarTelefono(datos.telefono),
            motivo: validarObligatorio(datos.motivo),
            nutricionistaCodigo: profesional ? "" : "Selecciona un nutricionista.",
            fecha: validarObligatorio(fecha),
            hora: horas.includes(hora) ? "" : "Selecciona un horario disponible.",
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
            if (respuesta.estadoHttp === 409) {
                setHora("");
                disponibilidad.recargar();
            }
            return;
        }

        setRut(null);
        setTelefono(null);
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
                    {resultado.cita && <div className="mt-2 d-flex gap-3 flex-wrap">
                        <Link to={`/citas/${resultado.cita.id}/comprobante`}>Ver comprobante de reserva</Link>
                        {usuarioActual?.rolBackend === "USUARIO" && <Link to={`/citas/${resultado.cita.id}/pago`}>Pagar reserva</Link>}
                    </div>}
                </Alert>
            )}

            <fieldset className="mb-4">
                <legend className="h5 mb-3">
                    Datos del paciente
                </legend>

                <Row>
                    <Col xs={12} md={6}>
                        <Form.Group controlId="cita-nombre" className="mb-3">
                            <Form.Label>Nombre completo</Form.Label>
                            <Form.Control value={nombre} readOnly />
                        </Form.Group>
                    </Col>

                    <Col xs={12} md={6}>
                        <FormularioCampo
                            id="cita-rut"
                            label="RUT"
                            type="text"
                            valor={rut}
                            onChange={setRut}
                            error={errores.rut}
                            maxLength={20}
                        />
                    </Col>

                    <Col xs={12} md={6}>
                        <Form.Group controlId="cita-correo" className="mb-3">
                            <Form.Label>Correo electrónico</Form.Label>
                            <Form.Control value={correo} readOnly />
                        </Form.Group>
                    </Col>

                    <Col xs={12} md={6}>
                        <FormularioCampo
                            id="cita-telefono"
                            label="Teléfono"
                            type="tel"
                            valor={telefono}
                            onChange={setTelefono}
                            error={errores.telefono}
                            maxLength={20}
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
                    onChange={valor => { setNutricionistaCodigo(valor); setHora(""); }}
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
                            valor={fecha} onChange={valor => { setFecha(valor); setHora(""); }} error={errores.fecha}
                            min={obtenerFechaActual()}
                        />
                    </Col>
                    <Col xs={12} md={6}>
                        {horas.length > 0 && !disponibilidad.cargando && <CampoSeleccion
                            id="cita-hora" label="Horarios disponibles" valor={hora} onChange={setHora}
                            opciones={horas.map(h => ({ valor: h, texto: h }))} error={errores.hora} />}
                    </Col>
                </Row>
                <EstadoDatos {...disponibilidad} />
                {disponibilidad.datos && !disponibilidad.cargando && !horas.length && <p role="status">No hay bloques libres en esa fecha.</p>}
                {errores.hora && !horas.length && <p className="text-danger small">{errores.hora}</p>}
                <FormularioCampo
                    id="cita-motivo" label="Motivo de consulta" as="textarea" rows={3}
                    valor={motivo} onChange={setMotivo} error={errores.motivo} maxLength={2000}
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
