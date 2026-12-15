import { useNavigate } from "react-router-dom";
import NavbarNutriVida from "../organisms/navegacion";
import Footer from "../organisms/footer";
import { ROLES_CITAS } from "../../utils/roles.js";

function PlantillaPrincipal({ children, usuarioActual, onCerrarSesion }) {
    const navigate = useNavigate();
    const puedeAgendar = !usuarioActual || ROLES_CITAS.includes(usuarioActual.rolBackend);

    return (
        <>
            <div className="pantalla-principal">
                <NavbarNutriVida onNavegar={navigate} usuarioActual={usuarioActual}
                    onCerrarSesion={onCerrarSesion} puedeAgendar={puedeAgendar} />

                <main className="contenido-principal">
                    {children}
                </main>
            </div>

            <Footer onNavegar={navigate} puedeAgendar={puedeAgendar} />
        </>
    );
}

export default PlantillaPrincipal;
