import { useCallback, useEffect, useState } from "react";
import { Alert, Badge, Button, Container, Modal, Nav, Table } from "react-bootstrap";
import { api, mensajeApi } from "../api/nutrivida.js";
import FormularioCatalogo from "../components/organisms/formulario_catalogo.jsx";
import EstadoDatos from "../components/organisms/estado_datos.jsx";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";

export default function Catalogo({ usuarioActual, onCerrarSesion }) {
    const [recurso, setRecurso] = useState("servicios");
    const [items, setItems] = useState([]);
    const [modal, setModal] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [ocupado, setOcupado] = useState(false);
    const [error, setError] = useState("");
    const [errorModal, setErrorModal] = useState("");
    const [aviso, setAviso] = useState("");
    const ruta = `/api/v1/${recurso}`;
    const cargar = useCallback((signal) => api.get(ruta, { params: { incluirInactivos: true }, signal })
        .then(({ data }) => {
            if (!signal?.aborted) setItems(data);
        }).catch(fallo => {
            if (!signal?.aborted) setError(mensajeApi(fallo, "No se pudo cargar el catálogo."));
        }).finally(() => {
            if (!signal?.aborted) setCargando(false);
        }), [ruta]);
    useEffect(() => {
        const control = new AbortController();
        cargar(control.signal);
        return () => control.abort();
    }, [cargar]);

    function actualizar() {
        setCargando(true);
        setError("");
        return cargar();
    }

    async function abrir(tipo, id) {
        setErrorModal("");
        setAviso("");
        if (tipo === "crear") { setModal({ tipo }); return; }
        setOcupado(true);
        setError("");
        try {
            const { data } = await api.get(`${ruta}/${id}`);
            setModal({ tipo, item: data });
        } catch (fallo) {
            setError(mensajeApi(fallo, fallo.response?.status === 404 ? "El elemento ya no existe." : "No se pudo consultar el elemento."));
        } finally { setOcupado(false); }
    }

    async function guardar(datos) {
        const { data } = modal.tipo === "crear" ? await api.post(ruta, datos) : await api.put(`${ruta}/${modal.item.id}`, datos);
        setItems(actual => [...actual.filter(item => item.id !== data.id), data].sort((a, b) => a.id - b.id));
        setAviso(modal.tipo === "crear" ? "Elemento creado." : "Elemento actualizado.");
        setModal(null);
    }

    async function desactivar() {
        if (ocupado) return;
        setOcupado(true);
        setErrorModal("");
        try {
            await api.delete(`${ruta}/${modal.item.id}`);
            setItems(actual => actual.map(item => item.id === modal.item.id ? { ...item, activo: "N" } : item));
            setModal(null);
            setAviso("Elemento desactivado.");
        } catch (fallo) {
            setErrorModal(mensajeApi(fallo, "No se pudo desactivar el elemento."));
        } finally { setOcupado(false); }
    }

    const etiquetas = { codigo: "Código", nombre: "Nombre", tipo: "Tipo", duracion: "Duración", modalidad: "Modalidad",
        profesional: "Profesional", precio: "Precio", descripcion: "Descripción", especialidad: "Especialidad",
        diasAtencion: "Días de atención", horaInicio: "Hora de inicio", horaFin: "Hora de término", imagen: "Imagen",
        precioOferta: "Precio de oferta", umbralCritico: "Umbral crítico", cuposProximos: "Cupos próximos 7 días" };
    const nombreRecurso = { servicios: "servicio", nutricionistas: "nutricionista", categorias: "categoría" }[recurso];

    return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
        <Container className="py-4">
            <h1>Gestión del catálogo</h1>
            <Nav variant="tabs" className="mb-3" activeKey={recurso} onSelect={valor => {
                if (ocupado || valor === recurso) return;
                setRecurso(valor); setItems([]); setAviso(""); setError(""); setCargando(true);
            }}>
                <Nav.Item><Nav.Link eventKey="servicios" disabled={ocupado}>Servicios y planes</Nav.Link></Nav.Item>
                <Nav.Item><Nav.Link eventKey="categorias" disabled={ocupado}>Categorías</Nav.Link></Nav.Item>
                <Nav.Item><Nav.Link eventKey="nutricionistas" disabled={ocupado}>Nutricionistas</Nav.Link></Nav.Item>
            </Nav>
            <EstadoDatos cargando={cargando} error={error} recargar={actualizar} />
            {aviso && <Alert variant="success" role="status" dismissible onClose={() => setAviso("")}>{aviso}</Alert>}
            <div className="d-flex gap-2 mb-3">
                <Button variant="success" disabled={ocupado || cargando} onClick={() => abrir("crear")}>Crear {nombreRecurso}</Button>
                <Button variant="outline-success" disabled={ocupado || cargando} onClick={actualizar}>Actualizar lista</Button>
            </div>
            {!cargando && !error && <Table responsive striped bordered hover>
                <thead><tr>{recurso !== "categorias" && <th>Código</th>}<th>Nombre</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>{items.map(item => <tr key={item.id}>
                    {recurso !== "categorias" && <td>{item.codigo}</td>}<td>{item.nombre}
                        {item.categoria && <small className="d-block text-secondary">{item.categoria.nombre}</small>}
                    </td>
                    <td><div className="d-flex gap-1 flex-wrap">
                        <Badge bg={item.activo === "S" ? "success" : "secondary"}>{item.activo === "S" ? "Activo" : "Inactivo"}</Badge>
                        {item.activo === "S" && item.disponibilidadCritica && <Badge bg="warning" text="dark">Disponibilidad crítica</Badge>}
                        {item.destacado && <Badge bg="primary">Destacado</Badge>}
                        {item.precioOferta != null && <Badge bg="success">Oferta</Badge>}
                    </div></td>
                    <td><div className="d-flex flex-wrap gap-2">
                        <Button size="sm" variant="outline-success" disabled={ocupado} onClick={() => abrir("detalle", item.id)}>Ver detalle</Button>
                        <Button size="sm" variant="success" disabled={ocupado} onClick={() => abrir("editar", item.id)}>Editar</Button>
                        <Button size="sm" variant="outline-danger" disabled={ocupado || item.activo !== "S"} onClick={() => abrir("desactivar", item.id)}>Desactivar</Button>
                    </div></td>
                </tr>)}</tbody>
            </Table>}
            {!cargando && !error && !items.length && <p role="status">No hay elementos en el catálogo.</p>}
            {modal && <Modal show centered size="lg" onHide={() => { if (!ocupado) setModal(null); }} backdrop="static">
                <Modal.Header><Modal.Title>{({ crear: "Crear elemento", editar: "Editar elemento", detalle: "Detalle del elemento", desactivar: "Desactivar elemento" })[modal.tipo]}</Modal.Title></Modal.Header>
                <Modal.Body>
                    {errorModal && <Alert variant="danger" role="alert">{errorModal}</Alert>}
                    {["crear", "editar"].includes(modal.tipo) ? <FormularioCatalogo recurso={recurso} item={modal.item} onGuardar={guardar} onVolver={() => setModal(null)} />
                        : modal.tipo === "detalle" ? <>
                            {Object.entries(etiquetas).filter(([campo]) => modal.item[campo] != null).map(([campo, etiqueta]) => <p className="text-break" key={campo}><strong>{etiqueta}:</strong> {modal.item[campo]}</p>)}
                            {modal.item.categoria && <p><strong>Categoría:</strong> {modal.item.categoria.nombre}</p>}
                            <p><strong>Estado:</strong> {modal.item.activo === "S" ? "Activo" : "Inactivo"}</p>
                            <Button variant="outline-secondary" onClick={() => setModal(null)}>Volver</Button>
                        </> : <>
                            <p>¿Deseas desactivar {modal.item.nombre}?</p>
                            <div className="d-flex gap-2">
                                <Button variant="outline-secondary" disabled={ocupado} onClick={() => setModal(null)}>Volver</Button>
                                <Button variant="danger" disabled={ocupado} onClick={desactivar}>Desactivar</Button>
                            </div>
                        </>}
                </Modal.Body>
            </Modal>}
        </Container>
    </PlantillaPrincipal>;
}
