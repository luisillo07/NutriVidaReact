import Inicio from "./pages/inicio.jsx";
import Nutricionistas from "./pages/nutricionistas.jsx";
import Login from "./pages/login.jsx";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import NoEncontrada from "./pages/no_encontrada.jsx";
import Nosotros from "./pages/nosotros.jsx";
import Servicios from "./pages/servicios.jsx";
import Contacto from "./pages/contacto.jsx";
import MisCitas from "./pages/mis_citas.jsx";
import GestionCitas from "./pages/gestion_citas.jsx";
import { useState } from "react";
import AgendarCita from "./pages/agendar_cita.jsx";
import nutricionistas from "./data/nutricionistas.js";
import { normalizarRut } from "./utils/validaciones.js";
import { validarAccionCita, validarHorarioCita, validarSolicitudCita } from "./utils/citas.js";

import useSesion from "./hooks/useSesion.js";
import Usuarios from "./pages/usuarios.jsx";
import Registro from "./pages/registro.jsx";
import PlantillaPrincipal from "./components/templates/plantilla_principal.jsx";
import { Alert, Button, Container } from "react-bootstrap";

function RutaProtegida({ sesion, rol }) {
    const location = useLocation();
    const { usuarioActual, verificando, errorSesion, reintentar, cerrarSesion } = sesion;

    if (verificando) {
        return <Container className="py-4">
            {errorSesion ? (
                <Alert variant="warning">
                    <p>{errorSesion}</p>
                    <Button onClick={reintentar} className="me-2">Reintentar</Button>
                    <Button variant="outline-secondary" onClick={cerrarSesion}>Volver al login</Button>
                </Alert>
            ) : <p role="status">Verificando sesión…</p>}
        </Container>;
    }
    if (!usuarioActual) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
    if (usuarioActual.rolBackend !== rol) {
        return <PlantillaPrincipal usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion}>
            <Container className="py-4"><Alert variant="warning">No tienes permiso para acceder a esta página.</Alert></Container>
        </PlantillaPrincipal>;
    }
    return <Outlet />;
}

function App() {

    const sesion = useSesion();
    const { usuarioActual, cerrarSesion } = sesion;
    const [citas, setCitas] = useState([]);

    async function ingresar(credenciales) {
        const perfil = await sesion.ingresar(credenciales);
        if (perfil.rol === "paciente") {
            const correo = perfil.correo.trim().toLowerCase();
            setCitas((actuales) => actuales.map((cita) =>
                cita.idPaciente == null && cita.correo === correo ? { ...cita, idPaciente: perfil.id } : cita));
        }
        return perfil;
    }

    function agendarCita(datos) {
        const errores = validarSolicitudCita(datos, nutricionistas, citas);
        if (Object.values(errores).some((error) => error !== "")) {
            return { correcto: false, mensaje: "Revisa los datos de la solicitud.", errores };
        }

        const nuevaCita = {
            id: crypto.randomUUID(),
            idPaciente: usuarioActual?.rol === "paciente" ? usuarioActual.id : null,
            nombre: datos.nombre.trim(),
            rut: normalizarRut(datos.rut),
            correo: datos.correo.trim().toLowerCase(),
            telefono: datos.telefono.trim(),
            nutricionistaCodigo: datos.nutricionistaCodigo,
            fecha: datos.fecha,
            hora: datos.hora,
            motivo: datos.motivo.trim(),
            fechaSolicitud: new Date().toISOString(),
            estado: "Pendiente"
        };

        setCitas((actuales) => [...actuales, nuevaCita]);
        return { correcto: true, mensaje: "Solicitud registrada. Tu cita está pendiente de confirmación." };
    }

    function reprogramarCita(id, datos) {
        const cita = citas.find((item) => item.id === id);
        const mensaje = validarAccionCita(cita, usuarioActual, "reprogramar");
        if (mensaje) return { correcto: false, mensaje };

        const propuesta = { ...cita, fecha: datos.fecha, hora: datos.hora };
        const errores = validarHorarioCita(propuesta, nutricionistas, citas, id);
        if (Object.values(errores).some((error) => error !== "")) {
            return { correcto: false, mensaje: "Revisa la nueva fecha y hora.", errores };
        }

        setCitas((actuales) => actuales.map((item) => item.id === id
            ? { ...item, fecha: datos.fecha, hora: datos.hora, estado: "Pendiente" }
            : item));
        return { correcto: true, mensaje: "Cita reprogramada. Queda pendiente de una nueva confirmación." };
    }

    function confirmarCita(id) {
        const cita = citas.find((item) => item.id === id);
        const mensaje = validarAccionCita(cita, usuarioActual, "confirmar");
        if (mensaje) return { correcto: false, mensaje };

        const errores = validarHorarioCita(cita, nutricionistas, citas, id);
        if (Object.values(errores).some((error) => error !== "")) {
            return { correcto: false, mensaje: "La cita ya no tiene un horario disponible.", errores };
        }

        setCitas((actuales) => actuales.map((item) => item.id === id
            ? { ...item, estado: "Confirmada" }
            : item));
        return { correcto: true, mensaje: "Cita confirmada." };
    }

    function cancelarCita(id) {
        const cita = citas.find((item) => item.id === id);
        const mensaje = validarAccionCita(cita, usuarioActual, "cancelar");
        if (mensaje) return { correcto: false, mensaje };

        setCitas((actuales) => actuales.map((item) => item.id === id
            ? { ...item, estado: "Cancelada" }
            : item));
        return { correcto: true, mensaje: "Cita cancelada. El horario vuelve a estar disponible." };
    }

    function eliminarCita(id) {
        const cita = citas.find((item) => item.id === id);
        const mensaje = validarAccionCita(cita, usuarioActual, "eliminar");
        if (mensaje) return { correcto: false, mensaje };

        setCitas((actuales) => actuales.filter((item) => item.id !== id));
        return { correcto: true, mensaje: "Cita cancelada eliminada del listado." };
    }

    const citasPaciente = usuarioActual?.rol === "paciente"
        ? citas.filter((cita) => cita.idPaciente === usuarioActual.id)
        : [];

    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Inicio usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/nosotros" element={<Nosotros usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/servicios" element={<Servicios usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/contacto" element={<Contacto usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/nutricionistas" element={<Nutricionistas usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/login" element={ <Login usuarioActual={usuarioActual} onIngresar={ingresar}/>}/>
                <Route path="/registro" element={<Registro />} />
                <Route path="/agendar" element={
                    <AgendarCita usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion}
                        citas={citas} onAgendar={agendarCita} />
                } />
                <Route element={<RutaProtegida sesion={sesion} rol="USUARIO" />}>
                    <Route path="/mis-citas" element={
                        <MisCitas usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion}
                            citas={citasPaciente} onReprogramar={reprogramarCita} onCancelar={cancelarCita} />
                    } />
                </Route>
                <Route element={<RutaProtegida sesion={sesion} rol="ADMIN" />}>
                    <Route path="/gestion-citas" element={
                        <GestionCitas usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion}
                            citas={citas} onConfirmar={confirmarCita} onCancelar={cancelarCita} onEliminar={eliminarCita} />
                    } />
                    <Route path="/usuarios" element={<Usuarios usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                </Route>
                <Route path="*" element={<NoEncontrada usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
