export const ROLES = {
    ADMIN: { nombre: "Administrador", inicio: "/usuarios", rolCitas: "secretaria" },
    NUTRICIONISTA: { nombre: "Nutricionista", inicio: "/panel-nutricionista" },
    USUARIO: { nombre: "Paciente", inicio: "/mis-citas", rolCitas: "paciente" }
};

export const ROLES_CITAS = ["ADMIN", "USUARIO"];
