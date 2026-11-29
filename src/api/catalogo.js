import { cliente } from "./nutrivida.js";
import foto1 from "../assets/imagen-nutricionista-1.jpg";
import foto2 from "../assets/imagen-nutricionista-2.jpg";
import foto3 from "../assets/imagen-nutricionista-3.jpg";
import foto4 from "../assets/imagen-nutricionista-4.jpg";

export const imagenesNutricionistas = {
    "imagen-nutricionista-1.jpg": foto1,
    "imagen-nutricionista-2.jpg": foto2,
    "imagen-nutricionista-3.jpg": foto3,
    "imagen-nutricionista-4.jpg": foto4
};

// Solo adapta las imágenes empaquetadas por Vite; los datos del profesional vienen de Oracle.
export function adaptarNutricionista(item) {
    return { ...item, imagen: imagenesNutricionistas[item.imagen] || item.imagen };
}

export async function consultarCatalogo(recurso, signal) {
    const { data } = await cliente.get(`/api/v1/${recurso}`, { signal });
    return recurso === "nutricionistas" ? data.map(adaptarNutricionista) : data;
}
