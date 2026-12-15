import { useEffect, useState } from "react";
import { Alert, Card, Col, Container, Row } from "react-bootstrap";
import { api, mensajeApi } from "../api/nutrivida.js";
import EstadoDatos from "../components/organisms/estado_datos.jsx";
import FormularioUsuario from "../components/organisms/formulario_usuario.jsx";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import { ROLES } from "../utils/roles.js";

const ruta = "/api/v1/auth/perfil";

export default function Perfil({ usuarioActual, onCerrarSesion, onPerfilActualizado }) {
    const [perfil, setPerfil] = useState(null);
    const [intento, setIntento] = useState(0);
    const [error, setError] = useState("");
    const [aviso, setAviso] = useState("");
    const idUsuario = usuarioActual.id;

    useEffect(() => {
        const control = new AbortController();
        api.get(ruta, { signal: control.signal }).then(({ data }) => {
            if (control.signal.aborted) return;
            onPerfilActualizado(data);
            setPerfil(data);
        }).catch(fallo => {
            if (!control.signal.aborted) setError(mensajeApi(fallo, "No se pudo consultar tu perfil."));
        });
        return () => control.abort();
    }, [idUsuario, intento, onPerfilActualizado]);

    async function guardar(datos) {
        setAviso("");
        const { data } = await api.put(ruta, datos);
        onPerfilActualizado(data);
        setPerfil(data);
        setAviso("Perfil actualizado.");
    }

    return (
        <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
            <Container className="py-4">
                <Row className="justify-content-center">
                    <Col xs={12} md={8} lg={6}>
                        <Card className="border-0 shadow-sm rounded-4">
                            <Card.Body className="p-4">
                                <h1 className="h3 mb-4">Mi perfil</h1>
                                <EstadoDatos cargando={!perfil && !error} error={error} recargar={() => {
                                    setError("");
                                    setIntento(actual => actual + 1);
                                }} />
                                {perfil && <>
                                    <dl>
                                        <dt>Correo electrónico</dt><dd className="text-break">{perfil.correo}</dd>
                                        <dt>Rol</dt><dd>{ROLES[perfil.rol].nombre}</dd>
                                        {perfil.nutricionista && <>
                                            <dt>Profesional vinculado</dt><dd>{perfil.nutricionista.nombre}</dd>
                                        </>}
                                    </dl>
                                    {aviso && <Alert variant="success" role="status">{aviso}</Alert>}
                                    <FormularioUsuario usuario={perfil} onGuardar={guardar} />
                                </>}
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </Container>
        </PlantillaPrincipal>
    );
}
