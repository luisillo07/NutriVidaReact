import { useState } from "react";
import { Col, Container, Form, Row } from "react-bootstrap";

import ListaServicios from "../components/organisms/lista_servicio.jsx";
import PlantillaPublica from "../components/templates/plantilla_principal";
import useCatalogo from "../hooks/useCatalogo.js";
import EstadoDatos from "../components/organisms/estado_datos.jsx";

function Servicios({ usuarioActual, onCerrarSesion }) {
    const catalogo = useCatalogo("servicios");
    const categorias = useCatalogo("categorias");
    const [busqueda, setBusqueda] = useState("");
    const [categoria, setCategoria] = useState("");
    const [soloOfertas, setSoloOfertas] = useState(false);
    const consulta = normalizar(busqueda);
    const servicios = catalogo.datos.filter(s =>
        (!categoria || String(s.categoria?.id) === categoria) && (!soloOfertas || s.precioOferta != null)
        && normalizar(`${s.nombre} ${s.descripcion} ${s.categoria?.nombre ?? ""}`).includes(consulta)
    ).sort((a, b) => Number(b.destacado) - Number(a.destacado) || a.nombre.localeCompare(b.nombre, "es"));
    return (
        <PlantillaPublica usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
            <Container className="pagina-servicios">
                <h1>Servicios y planes</h1>
                <EstadoDatos {...catalogo} />
                <EstadoDatos {...categorias} />
                <Row className="g-3 mb-4 align-items-end">
                    <Col md={5}><Form.Group controlId="buscar-servicio">
                        <Form.Label>Buscar servicio</Form.Label>
                        <Form.Control type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
                    </Form.Group></Col>
                    <Col md={5}><Form.Group controlId="filtrar-categoria">
                        <Form.Label>Categoría</Form.Label>
                        <Form.Select value={categoria} disabled={categorias.cargando || Boolean(categorias.error)}
                            onChange={e => setCategoria(e.target.value)}>
                            <option value="">Todas</option>
                            {categorias.datos.map(c => <option value={c.id} key={c.id}>{c.nombre}</option>)}
                        </Form.Select>
                    </Form.Group></Col>
                    <Col md={2}><Form.Check id="solo-ofertas" label="Solo ofertas" checked={soloOfertas}
                        onChange={e => setSoloOfertas(e.target.checked)} /></Col>
                </Row>
                {!catalogo.cargando && !catalogo.error && <ListaServicios servicios={servicios} />}
            </Container>
        </PlantillaPublica>
    );
}

function normalizar(texto) {
    return texto.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

export default Servicios;
