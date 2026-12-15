import { useState } from "react";
import { Alert, Col, Form, Row } from "react-bootstrap";
import Boton from "../atoms/boton.jsx";
import FormularioCampo from "../molecules/formulario_campo.jsx";
import { imagenesNutricionistas } from "../../api/catalogo.js";
import { mensajeApi } from "../../api/nutrivida.js";
import useConsultaApi from "../../hooks/useConsultaApi.js";
import CampoSeleccion from "../molecules/campo_seleccion.jsx";
import EstadoDatos from "./estado_datos.jsx";

const dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const camposServicio = [
    ["codigo", "Código", 20], ["nombre", "Nombre", 200],
    ["duracion", "Duración", 30], ["modalidad", "Modalidad", 80],
    ["profesional", "Profesional", 80], ["precio", "Precio", 12]
];
const camposProfesional = [
    ["codigo", "Código", 20], ["nombre", "Nombre", 200], ["especialidad", "Especialidad", 300],
    ["diasAtencion", "Días de atención (texto)", 100], ["horaInicio", "Hora de inicio", 5], ["horaFin", "Hora de término", 5]
];

export default function FormularioCatalogo({ recurso, item, onGuardar, onVolver }) {
    const esProfesional = recurso === "nutricionistas";
    const esServicio = recurso === "servicios";
    const campos = esProfesional ? camposProfesional : esServicio ? camposServicio : [["nombre", "Nombre", 80]];
    const categorias = useConsultaApi(esServicio ? "/api/v1/categorias?incluirInactivos=true" : "");
    const [datos, setDatos] = useState(() => ({
        ...Object.fromEntries(campos.map(([nombre]) => [nombre, ""])), descripcion: "", activo: "S",
        ...(esProfesional ? { diasSemana: [], imagen: Object.keys(imagenesNutricionistas)[0] } : {}),
        ...item,
        ...(esServicio ? { idCategoria: String(item?.categoria?.id ?? ""), destacado: item?.destacado ?? false,
            precioOferta: item?.precioOferta ?? "", umbralCritico: item?.umbralCritico ?? 3 } : {})
    }));
    const [errores, setErrores] = useState({});
    const [error, setError] = useState("");
    const [enviando, setEnviando] = useState(false);
    const cambiar = (campo, valor) => setDatos(actual => ({ ...actual, [campo]: valor }));

    async function guardar(evento) {
        evento.preventDefault();
        if (enviando) return;
        const fallos = {};
        for (const campo of [...campos.map(([nombre]) => nombre), ...((esProfesional || esServicio) ? ["descripcion"] : [])]) {
            if (String(datos[campo] ?? "").trim() === "") fallos[campo] = "Este campo es obligatorio.";
        }
        if (esProfesional && datos.diasSemana.length === 0) fallos.diasSemana = "Selecciona al menos un día.";
        if (esServicio && (!Number.isSafeInteger(Number(datos.precio)) || Number(datos.precio) < 0 || Number(datos.precio) >= 1e12)) {
            fallos.precio = "Ingresa un precio entero mayor o igual a cero.";
        }
        if (esServicio) {
            if (!datos.idCategoria) fallos.idCategoria = "Selecciona una categoría.";
            const oferta = Number(datos.precioOferta);
            if (datos.precioOferta !== "" && (!Number.isSafeInteger(oferta) || oferta < 0 || oferta >= Number(datos.precio))) {
                fallos.precioOferta = "Ingresa un entero menor al precio normal.";
            }
            const umbral = Number(datos.umbralCritico);
            if (datos.umbralCritico === "" || !Number.isInteger(umbral) || umbral < 0 || umbral > 10000) {
                fallos.umbralCritico = "Ingresa un entero entre 0 y 10000.";
            }
        }
        if (esProfesional && datos.horaFin <= datos.horaInicio) fallos.horaFin = "Debe ser posterior a la apertura.";
        setErrores(fallos);
        setError("");
        if (Object.keys(fallos).length) return;
        setEnviando(true);
        try {
            const cuerpo = Object.fromEntries(campos.map(([campo]) => [campo, datos[campo]]));
            cuerpo.activo = datos.activo;
            if (esProfesional || esServicio) cuerpo.descripcion = datos.descripcion;
            if (esProfesional) Object.assign(cuerpo, { diasSemana: datos.diasSemana, imagen: datos.imagen });
            if (esServicio) Object.assign(cuerpo, {
                precio: Number(datos.precio), idCategoria: Number(datos.idCategoria), destacado: datos.destacado,
                precioOferta: datos.precioOferta === "" ? null : Number(datos.precioOferta),
                umbralCritico: Number(datos.umbralCritico)
            });
            await onGuardar(cuerpo);
        } catch (fallo) {
            setError(mensajeApi(fallo, "No se pudo guardar el elemento del catálogo."));
            setErrores(fallo.response?.data?.errores || {});
        } finally {
            setEnviando(false);
        }
    }

    return <Form onSubmit={guardar} noValidate>
        {error && <Alert variant="danger" role="alert">{error}</Alert>}
        <fieldset disabled={enviando}>
            <Row>
                {campos.map(([campo, etiqueta, maximo]) => <Col xs={12} md={6} key={campo}>
                    <FormularioCampo id={`catalogo-${campo}`} label={etiqueta} valor={String(datos[campo])}
                        type={campo.startsWith("hora") ? "time" : campo === "precio" ? "number" : "text"}
                        min={campo === "precio" ? 0 : undefined} maxLength={maximo}
                        step={campo === "precio" ? 1 : undefined}
                        onChange={valor => cambiar(campo, valor)} error={errores[campo]} />
                </Col>)}
            </Row>
            {esServicio && <>
                <EstadoDatos {...categorias} />
                {categorias.datos?.length === 0 && <p>Primero crea una categoría.</p>}
                {categorias.datos?.length > 0 && <CampoSeleccion id="catalogo-categoria" label="Categoría"
                    valor={datos.idCategoria} error={errores.idCategoria} onChange={v => cambiar("idCategoria", v)}
                    opciones={categorias.datos.filter(c => c.activo === "S" || datos.activo === "N").map(c => ({
                        valor: String(c.id), texto: c.activo === "S" ? c.nombre : `${c.nombre} (inactiva)`
                    }))} />}
                <Row>
                    <Col md={6}><FormularioCampo id="catalogo-oferta" label="Precio de oferta (opcional)" type="number"
                        valor={datos.precioOferta} min={0} step={1} onChange={v => cambiar("precioOferta", v)}
                        error={errores.precioOferta} /></Col>
                    <Col md={6}><FormularioCampo id="catalogo-umbral" label="Umbral de cupos críticos" type="number"
                        valor={datos.umbralCritico} min={0} max={10000} step={1} onChange={v => cambiar("umbralCritico", v)}
                        error={errores.umbralCritico} /></Col>
                </Row>
                <Form.Check id="catalogo-destacado" className="mb-3" label="Destacar servicio"
                    checked={datos.destacado} onChange={e => cambiar("destacado", e.target.checked)} />
            </>}
            {esProfesional && <>
                <Form.Group className="mb-3">
                    <Form.Label>Días de atención (agenda)</Form.Label>
                    <div>{dias.map((dia, indice) => <Form.Check inline key={dia} id={`catalogo-dia-${indice}`}
                        label={dia} checked={datos.diasSemana.includes(indice)}
                        onChange={evento => cambiar("diasSemana", evento.target.checked
                            ? [...datos.diasSemana, indice].sort() : datos.diasSemana.filter(d => d !== indice))} />)}</div>
                    {errores.diasSemana && <p className="text-danger small">{errores.diasSemana}</p>}
                </Form.Group>
                <Form.Group className="mb-3" controlId="catalogo-imagen">
                    <Form.Label>Imagen</Form.Label>
                    <Form.Select value={datos.imagen} onChange={e => cambiar("imagen", e.target.value)}>
                        {!Object.hasOwn(imagenesNutricionistas, datos.imagen) && <option value={datos.imagen}>{datos.imagen}</option>}
                        {Object.keys(imagenesNutricionistas).map((imagen, indice) => <option key={imagen} value={imagen}>Imagen {indice + 1}</option>)}
                    </Form.Select>
                </Form.Group>
            </>}
            {(esProfesional || esServicio) && <FormularioCampo id="catalogo-descripcion" label="Descripción" as="textarea" rows={4}
                valor={datos.descripcion} maxLength={2000} onChange={valor => cambiar("descripcion", valor)} error={errores.descripcion} />}
            <Form.Group className="mb-3" controlId="catalogo-activo">
                <Form.Label>Estado</Form.Label>
                <Form.Select value={datos.activo} onChange={e => cambiar("activo", e.target.value)}>
                    <option value="S">Activo</option><option value="N">Inactivo</option>
                </Form.Select>
            </Form.Group>
            <div className="d-flex gap-2">
                <Boton texto="Volver" variant="outline-secondary" onClick={onVolver} />
                <Boton texto={enviando ? "Guardando…" : "Guardar"} type="submit"
                    disabled={esServicio && !categorias.datos?.length} />
            </div>
        </fieldset>
    </Form>;
}
