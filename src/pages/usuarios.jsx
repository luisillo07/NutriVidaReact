import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Container, Modal, Table } from "react-bootstrap";
import { api, mensajeApi } from "../api/nutrivida.js";
import FormularioUsuario from "../components/organisms/formulario_usuario.jsx";
import FormularioRolUsuario from "../components/organisms/formulario_rol_usuario.jsx";
import PlantillaPrincipal from "../components/templates/plantilla_principal.jsx";
import { ROLES } from "../utils/roles.js";

const ruta = "/api/v1/usuarios";
const titulos = {
    crear: "Crear usuario", detalle: "Datos del usuario", editar: "Editar usuario",
    rol: "Cambiar rol", desactivar: "Desactivar usuario"
};
const estado = (usuario) => usuario.activo === "S" ? "Activo" : "Inactivo";

export default function Usuarios({ usuarioActual, onCerrarSesion }) {
    const [usuarios, setUsuarios] = useState([]);
    const [modal, setModal] = useState(null);
    const [ocupado, setOcupado] = useState(false);
    const [cargando, setCargando] = useState(true);
    const [aviso, setAviso] = useState("");
    const [error, setError] = useState("");
    const [errorModal, setErrorModal] = useState("");

    const listar = useCallback((signal) => api.get(ruta, { signal })
        .then(({ data }) => {
            if (!signal?.aborted) setUsuarios(data);
        })
        .catch((fallo) => {
            if (!signal?.aborted) setError(mensajeApi(fallo, "No se pudo actualizar la lista de usuarios."));
        })
        .finally(() => {
            if (!signal?.aborted) setCargando(false);
        }), []);

    useEffect(() => {
        const control = new AbortController();
        listar(control.signal);
        return () => control.abort();
    }, [listar]);

    function actualizarLista() {
        setError("");
        setCargando(true);
        return listar();
    }

    function abrir(tipo, usuario) {
        setAviso("");
        setErrorModal("");
        setModal({ tipo, usuario });
    }

    async function consultar(id, tipo) {
        setOcupado(true);
        setError("");
        try {
            const { data } = await api.get(ruta + "/" + id);
            abrir(tipo, data);
        } catch (fallo) {
            setError(fallo.response?.status === 404
                ? "El usuario ya no existe."
                : mensajeApi(fallo, "No se pudo consultar el usuario."));
        } finally {
            setOcupado(false);
        }
    }

    async function guardar(datos) {
        if (modal.tipo === "editar") {
            await api.put(ruta + "/" + modal.usuario.idUsuario, datos);
            setAviso("Usuario actualizado.");
        } else {
            await api.post(ruta, datos);
            setAviso("Usuario creado.");
        }
        setModal(null);
        await actualizarLista();
    }

    async function desactivar() {
        setOcupado(true);
        setErrorModal("");
        try {
            await api.delete(ruta + "/" + modal.usuario.idUsuario);
            setModal(null);
            setAviso("Usuario desactivado.");
            await actualizarLista();
        } catch (fallo) {
            setErrorModal(mensajeApi(fallo, "No se pudo desactivar el usuario."));
        } finally {
            setOcupado(false);
        }
    }

    async function cambiarRol(datos) {
        await api.put(`${ruta}/${modal.usuario.idUsuario}/rol`, datos);
        setModal(null);
        setAviso("Rol actualizado.");
        await actualizarLista();
    }

    return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={onCerrarSesion}>
        <Container className="py-4">
            <h1>Gestión de usuarios</h1>
            <div className="d-flex gap-2 my-3">
                <Button variant="success" disabled={ocupado} onClick={() => abrir("crear")}>Crear usuario</Button>
                <Button variant="outline-secondary" disabled={cargando || ocupado} onClick={actualizarLista}>Actualizar lista</Button>
            </div>
            {aviso && <Alert variant="success" role="status">{aviso}</Alert>}
            {error && <Alert variant="danger" role="alert">{error}</Alert>}
            {cargando && <p role="status">Cargando usuarios…</p>}
            {!cargando && !error && usuarios.length === 0 && <p>No hay usuarios registrados.</p>}
            {usuarios.length > 0 && <Table responsive striped hover className="tabla-usuarios">
                <thead>
                    <tr><th>ID</th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr>
                </thead>
                <tbody>{usuarios.map((usuario) => (
                    <tr key={usuario.idUsuario}>
                        <td data-label="ID">{usuario.idUsuario}</td>
                        <td data-label="Nombre">{usuario.nombre} {usuario.apellido}</td>
                        <td data-label="Correo">{usuario.correo}</td>
                        <td data-label="Rol">{ROLES[usuario.rol]?.nombre ?? usuario.rol}</td>
                        <td data-label="Estado">{estado(usuario)}</td>
                        <td data-label="Acciones">
                            <div className="d-flex flex-wrap gap-2">
                                <Button size="sm" variant="outline-secondary" disabled={ocupado} onClick={() => consultar(usuario.idUsuario, "detalle")}>Ver</Button>
                                <Button size="sm" variant="outline-primary" disabled={ocupado} onClick={() => consultar(usuario.idUsuario, "editar")}>Editar</Button>
                                <Button size="sm" variant="outline-primary"
                                    disabled={ocupado || usuario.idUsuario === usuarioActual.id}
                                    onClick={() => consultar(usuario.idUsuario, "rol")}>Cambiar rol</Button>
                                <Button size="sm" variant="outline-danger"
                                    disabled={ocupado || usuario.activo !== "S" || usuario.idUsuario === usuarioActual.id}
                                    onClick={() => abrir("desactivar", usuario)}>Desactivar</Button>
                            </div>
                        </td>
                    </tr>
                ))}</tbody>
            </Table>}
        </Container>
        {modal && (
            <Modal show onHide={() => setModal(null)} backdrop={ocupado ? "static" : true} keyboard={!ocupado}>
                <Modal.Header closeButton={!ocupado}><Modal.Title>{titulos[modal.tipo]}</Modal.Title></Modal.Header>
                <Modal.Body>
                    {errorModal && <Alert variant="danger">{errorModal}</Alert>}
                    {(modal.tipo === "crear" || modal.tipo === "editar") &&
                        <FormularioUsuario usuario={modal.usuario} onGuardar={guardar} onOcupado={setOcupado} />}
                    {modal.tipo === "rol" &&
                        <FormularioRolUsuario usuario={modal.usuario} onGuardar={cambiarRol} onOcupado={setOcupado} />}
                    {modal.tipo === "detalle" && <dl className="mb-0">
                        <dt>ID</dt><dd>{modal.usuario.idUsuario}</dd>
                        <dt>Nombre</dt><dd>{modal.usuario.nombre} {modal.usuario.apellido}</dd>
                        <dt>Correo</dt><dd>{modal.usuario.correo}</dd>
                        <dt>Rol</dt><dd>{ROLES[modal.usuario.rol]?.nombre ?? modal.usuario.rol}</dd>
                        {modal.usuario.nutricionista && <>
                            <dt>Profesional vinculado</dt><dd>{modal.usuario.nutricionista.nombre}</dd>
                        </>}
                        <dt>Estado</dt><dd>{estado(modal.usuario)}</dd>
                    </dl>}
                    {modal.tipo === "desactivar" && <>
                        <p>¿Desactivar la cuenta {modal.usuario.correo}? Esta cuenta perderá el acceso al sistema.</p>
                        <Button variant="secondary" className="me-2" disabled={ocupado} onClick={() => setModal(null)}>Cancelar</Button>
                        <Button variant="danger" disabled={ocupado} onClick={desactivar}>Confirmar desactivación</Button>
                    </>}
                </Modal.Body>
            </Modal>
        )}
    </PlantillaPrincipal>;
}
