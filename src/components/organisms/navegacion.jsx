import { startTransition } from "react";
import { Navbar, Nav, NavDropdown, Container } from "react-bootstrap";

function NavbarNutriVida({ onNavegar, usuarioActual, onCerrarSesion, puedeAgendar }) {
    function ir(evento, ruta) {
        // Permite abrir el enlace en otra pestaña con Ctrl/Cmd + clic.
        if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
        evento.preventDefault();
        onNavegar(ruta);
    }

    function salir() {
        startTransition(() => {
            onNavegar("/");
            onCerrarSesion();
        });
    }

    const rol = usuarioActual?.rolBackend;

    return (
        <Navbar expand="lg" className="navegacion-nutrivida">
            <Container>
                <Navbar.Brand href="/" onClick={(evento) => ir(evento, "/")}>
                    NutriVida
                </Navbar.Brand>

                <Navbar.Toggle aria-controls="navegacion-nutrivida" />

                <Navbar.Collapse id="navegacion-nutrivida">
                    <Nav className="mx-lg-auto gap-lg-2">
                        <Nav.Link href="/" onClick={(evento) => ir(evento, "/")}>
                            Inicio
                        </Nav.Link>

                        <Nav.Link href="/servicios" onClick={(evento) => ir(evento, "/servicios")}>
                            Servicios
                        </Nav.Link>

                        <Nav.Link href="/nosotros" onClick={(evento) => ir(evento, "/nosotros")}>
                            Nosotros
                        </Nav.Link>

                        <Nav.Link href="/nutricionistas" onClick={(evento) => ir(evento, "/nutricionistas")}>
                            Nutricionistas
                        </Nav.Link>

                        <Nav.Link href="/contacto" onClick={(evento) => ir(evento, "/contacto")}>
                            Contacto
                        </Nav.Link>
                        <Nav.Link href="/blog" onClick={(evento) => ir(evento, "/blog")}>
                            Blog
                        </Nav.Link>
                    </Nav>

                    <Nav className="gap-2 align-items-lg-center mt-3 mt-lg-0">
                        {usuarioActual ? (
                            <NavDropdown title="Mi cuenta" id="menu-cuenta">
                                <NavDropdown.Header>{usuarioActual.nombre} · {usuarioActual.nombreRol}</NavDropdown.Header>
                                <NavDropdown.Item href="/perfil" onClick={(evento) => ir(evento, "/perfil")}>
                                    Mi perfil
                                </NavDropdown.Item>
                                {rol === "USUARIO" && <>
                                    <NavDropdown.Item href="/mis-citas" onClick={(evento) => ir(evento, "/mis-citas")}>
                                        Mis citas
                                    </NavDropdown.Item>
                                    <NavDropdown.Item href="/seguimiento" onClick={(evento) => ir(evento, "/seguimiento")}>
                                        Mi seguimiento nutricional
                                    </NavDropdown.Item>
                                </>}
                                {rol === "NUTRICIONISTA" && (
                                    <NavDropdown.Item href="/panel-nutricionista" onClick={(evento) => ir(evento, "/panel-nutricionista")}>
                                        Panel nutricionista
                                    </NavDropdown.Item>
                                )}
                                {rol === "ADMIN" && <>
                                    <NavDropdown.Item href="/gestion-citas" onClick={(evento) => ir(evento, "/gestion-citas")}>
                                        Gestión de citas
                                    </NavDropdown.Item>
                                    <NavDropdown.Item href="/catalogo" onClick={(evento) => ir(evento, "/catalogo")}>
                                        Gestión del catálogo
                                    </NavDropdown.Item>
                                    <NavDropdown.Item href="/usuarios" onClick={(evento) => ir(evento, "/usuarios")}>
                                        Gestión de usuarios
                                    </NavDropdown.Item>
                                    <NavDropdown.Item href="/asignaciones" onClick={(evento) => ir(evento, "/asignaciones")}>
                                        Asignaciones clínicas
                                    </NavDropdown.Item>
                                    <NavDropdown.Item href="/reportes" onClick={(evento) => ir(evento, "/reportes")}>
                                        Reportes
                                    </NavDropdown.Item>
                                    <NavDropdown.Item href="/mensajes-contacto" onClick={(evento) => ir(evento, "/mensajes-contacto")}>
                                        Consultas de contacto
                                    </NavDropdown.Item>
                                </>}
                                <NavDropdown.Divider />
                                <NavDropdown.Item as="button" type="button" onClick={salir}>
                                    Cerrar sesión
                                </NavDropdown.Item>
                            </NavDropdown>
                        ) : (
                            <Nav.Link href="/login" className="navegacion-login" onClick={(evento) => ir(evento, "/login")}>
                                Iniciar sesión
                            </Nav.Link>
                        )}

                        {puedeAgendar && <Nav.Link
                            href="/agendar"
                            className="navegacion-agendar text-center"
                            onClick={(evento) => ir(evento, "/agendar")}
                        >
                            Agendar cita
                        </Nav.Link>}
                    </Nav>
                </Navbar.Collapse>
            </Container>
        </Navbar>
    );
}

export default NavbarNutriVida;
