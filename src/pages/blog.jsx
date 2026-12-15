import { Alert, Card, Col, Container, Row } from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import { articulos } from "../data/blog.js";

export default function Blog({ usuarioActual, onCerrarSesion }) {
    const { slug } = useParams();
    const articulo = articulos.find(item => item.slug === slug);
    return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
        <Container className="py-4">
            {!slug && <>
                <h1>Blog de nutrición</h1>
                <Row className="g-3 mt-2">
                    {articulos.map(item => <Col md={6} key={item.slug}>
                        <Card as="article" className="h-100 shadow-sm">
                            <Card.Body>
                                <Card.Title as="h2" className="h4">{item.titulo}</Card.Title>
                                <Card.Text>{item.resumen}</Card.Text>
                                <Link className="btn btn-outline-success" to={`/blog/${item.slug}`}>Leer artículo</Link>
                            </Card.Body>
                        </Card>
                    </Col>)}
                </Row>
            </>}
            {slug && <>
                <Link to="/blog" className="btn btn-outline-secondary mb-3">Volver al blog</Link>
                {!articulo ? <Alert variant="warning">Artículo no encontrado.</Alert> : <article>
                    <h1>{articulo.titulo}</h1>
                    <p className="lead">{articulo.resumen}</p>
                    {articulo.secciones.map(seccion => <section key={seccion.titulo} className="mb-4">
                        <h2 className="h4">{seccion.titulo}</h2>
                        <p>{seccion.texto}</p>
                    </section>)}
                </article>}
            </>}
        </Container>
    </PlantillaPrincipal>;
}
