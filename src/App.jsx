import Inicio from "./pages/inicio.jsx";
import Nutricionistas from "./pages/nutricionistas.jsx";
import Login from "./pages/login.jsx";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import NoEncontrada from "./pages/no_encontrada.jsx";
import Nosotros from "./pages/nosotros.jsx";
import Servicios from "./pages/servicios.jsx";
import Contacto from "./pages/contacto.jsx";
import MisCitas from "./pages/mis_citas.jsx";
import GestionCitas from "./pages/gestion_citas.jsx";
import AgendarCita from "./pages/agendar_cita.jsx";

import useSesion from "./hooks/useSesion.js";
import Usuarios from "./pages/usuarios.jsx";
import Registro from "./pages/registro.jsx";

import RutaProtegida from "./components/RutaProtegida.jsx";
import useCitas from "./hooks/useCitas.js";
import Catalogo from "./pages/catalogo.jsx";
import Perfil from "./pages/perfil.jsx";
import PanelNutricionista from "./pages/panel_nutricionista.jsx";
import { ROLES_CITAS } from "./utils/roles.js";
import Asignaciones from "./pages/asignaciones.jsx";
import Seguimiento from "./pages/seguimiento.jsx";
import DetalleServicio from "./pages/detalle_servicio.jsx";
import ComprobanteCita from "./pages/comprobante_cita.jsx";
import Blog from "./pages/blog.jsx";
import Reportes from "./pages/reportes.jsx";
import MensajesContacto from "./pages/mensajes_contacto.jsx";
import PagoReserva from "./pages/pago_reserva.jsx";

function App() {
    const sesion = useSesion();
    const { usuarioActual, cerrarSesion } = sesion;
    const agenda = useCitas(usuarioActual);
    const { citas, agendar: agendarCita, reprogramar: reprogramarCita,
        cancelar: cancelarCita, eliminar: eliminarCita } = agenda;
    const ingresar = sesion.ingresar;
    const citasPaciente = citas;

    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Inicio usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/nosotros" element={<Nosotros usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/servicios" element={<Servicios usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/servicios/:id" element={<DetalleServicio usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/contacto" element={<Contacto usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/blog" element={<Blog usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/blog/:slug" element={<Blog usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/nutricionistas" element={<Nutricionistas usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                <Route path="/login" element={ <Login usuarioActual={usuarioActual} onIngresar={ingresar}/>}/>
                <Route path="/registro" element={<Registro />} />
                <Route element={<RutaProtegida sesion={sesion} />}>
                    <Route path="/citas/:id/comprobante" element={<ComprobanteCita usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                    <Route path="/perfil" element={
                        <Perfil usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion}
                            onPerfilActualizado={sesion.actualizarPerfil} />
                    } />
                </Route>
                <Route element={<RutaProtegida sesion={sesion} roles={["NUTRICIONISTA"]} />}>
                    <Route path="/panel-nutricionista" element={
                        <PanelNutricionista usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} agenda={agenda} />
                    } />
                </Route>
                <Route element={<RutaProtegida sesion={sesion} roles={ROLES_CITAS} />}>
                    <Route path="/agendar" element={
                        <AgendarCita usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion}
                            citas={citas} onAgendar={agendarCita} />
                    } />
                </Route>
                <Route element={<RutaProtegida sesion={sesion} roles={["USUARIO"]} />}>
                    <Route path="/citas/:id/pago" element={<PagoReserva usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                    <Route path="/pago/retorno" element={<PagoReserva usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                    <Route path="/seguimiento" element={<Seguimiento usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                    <Route path="/mis-citas" element={
                        <MisCitas usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion}
                            estadoCitas={agenda} citas={citasPaciente} onReprogramar={reprogramarCita} onCancelar={cancelarCita} />
                    } />
                </Route>
                <Route element={<RutaProtegida sesion={sesion} roles={["ADMIN"]} />}>
                    <Route path="/gestion-citas" element={
                        <GestionCitas usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion}
                            estadoCitas={agenda} citas={citas} onCancelar={cancelarCita} onEliminar={eliminarCita} />
                    } />
                    <Route path="/catalogo" element={<Catalogo usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                    <Route path="/usuarios" element={<Usuarios usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                    <Route path="/asignaciones" element={<Asignaciones usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                    <Route path="/reportes" element={<Reportes usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                    <Route path="/mensajes-contacto" element={<MensajesContacto usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
                </Route>
                <Route path="*" element={<NoEncontrada usuarioActual={usuarioActual} onCerrarSesion={cerrarSesion} />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
