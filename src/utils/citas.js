import {normalizarRut, validarCorreo, validarObligatorio, validarRut, validarTelefono} from "./validaciones.js";

export const DURACION_CITA = 30;
const relojClinica = new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});

export function horaAMinutos(hora) {
    const [horas, minutos] = hora.split(":").map(Number);
    return horas * 60 + minutos;
}

export function obtenerFechaActual(ahora = new Date()) {
    return fechaHoraClinica(ahora).slice(0, 10);
}

function fechaHoraClinica(fecha) {
    const { year, month, day, hour, minute } = Object.fromEntries(
        relojClinica.formatToParts(fecha).map(({ type, value }) => [type, value]));
    return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function obtenerFechaHoraCita(fecha, hora) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
        return null;
    }

    // Sin "Z": la fecha y la hora se interpretan en la zona local del navegador.
    const instante = new Date(`${fecha}T${hora}:00`);
    const [anio, mes, dia] = fecha.split("-").map(Number);
    if (
        !Number.isFinite(instante.getTime()) ||
        instante.getFullYear() !== anio || instante.getMonth() !== mes - 1 ||
        instante.getDate() !== dia ||
        instante.getHours() * 60 + instante.getMinutes() !== horaAMinutos(hora)
    ) return null;

    return instante;
}

export function esCitaFutura(cita, ahora = new Date()) {
    return `${cita.fecha}T${cita.hora}` > fechaHoraClinica(ahora);
}

export function formatearFechaCita(cita) {
    const instante = obtenerFechaHoraCita(cita.fecha, cita.hora);
    return instante ? instante.toLocaleString("es-CL", {
        dateStyle: "long", timeStyle: "short"
    }) : "Fecha no válida";
}

export function validarHorarioCita(datos, profesionales, citas = [], idExcluido = null, ahora = new Date()) {
    const errores = {
        nutricionistaCodigo: validarObligatorio(datos.nutricionistaCodigo),
        fecha: validarObligatorio(datos.fecha),
        hora: validarObligatorio(datos.hora)
    };
    const profesional = profesionales.find((item) => item.codigo === datos.nutricionistaCodigo);
    if (!errores.nutricionistaCodigo && !profesional) {
        errores.nutricionistaCodigo = "Selecciona un nutricionista disponible.";
    }

    const dia = obtenerFechaHoraCita(datos.fecha, "00:00");
    if (!errores.fecha && !dia) errores.fecha = "Ingresa una fecha válida.";
    if (dia && datos.fecha < obtenerFechaActual(ahora)) {
        errores.fecha = "La fecha no puede estar en el pasado.";
    }
    if (dia && profesional && !profesional.diasSemana.includes(dia.getDay())) {
        errores.fecha = `El profesional atiende ${profesional.diasAtencion.toLowerCase()}.`;
    }

    const instante = obtenerFechaHoraCita(datos.fecha, datos.hora);
    if (!errores.hora && !instante) errores.hora = "Ingresa una hora válida.";
    if (instante && instante <= ahora) errores.hora = "La cita debe tener una fecha y hora futuras.";

    if (instante && profesional) {
        const inicio = horaAMinutos(datos.hora);
        const apertura = horaAMinutos(profesional.horaInicio);
        const cierre = horaAMinutos(profesional.horaFin);
        if (inicio < apertura || inicio + DURACION_CITA > cierre) {
            errores.hora = `La cita debe comenzar y terminar entre ${profesional.horaInicio} y ${profesional.horaFin}.`;
        } else if ((inicio - apertura) % DURACION_CITA !== 0) {
            errores.hora = "Selecciona una hora en bloques de 30 minutos.";
        }
    }

    if (Object.values(errores).some((error) => error !== "")) return errores;

    const inicio = horaAMinutos(datos.hora);
    const citasSuperpuestas = citas.filter((cita) =>
        cita.id !== idExcluido && cita.estado !== "Cancelada" && cita.fecha === datos.fecha &&
        inicio < horaAMinutos(cita.hora) + DURACION_CITA &&
        inicio + DURACION_CITA > horaAMinutos(cita.hora)
    );

    if (citasSuperpuestas.some((cita) => cita.nutricionistaCodigo === datos.nutricionistaCodigo)) {
        errores.hora = "El nutricionista ya tiene una cita en ese horario.";
    } else if (citasSuperpuestas.some((cita) => normalizarRut(cita.rut) === normalizarRut(datos.rut))) {
        errores.hora = "El paciente ya tiene una cita en ese horario.";
    }

    return errores;
}

export function validarSolicitudCita(datos, profesionales, citas = [], ahora = new Date()) {
    return {
        nombre: validarObligatorio(datos.nombre),
        rut: validarRut(datos.rut),
        correo: validarCorreo(datos.correo),
        telefono: validarTelefono(datos.telefono),
        motivo: validarObligatorio(datos.motivo),
        ...validarHorarioCita(datos, profesionales, citas, null, ahora)
    };
}

export function validarAccionCita(cita, usuario, accion, ahora = new Date()) {
    const rol = usuario?.rolBackend ?? ({ paciente: "USUARIO", secretaria: "ADMIN" })[usuario?.rol];
    if (!rol) {
        return "Inicia sesión con una cuenta autorizada.";
    }
    if (!cita) return "La cita ya no existe.";
    if (rol === "USUARIO" && (usuario.id == null || usuario.id !== cita.idPaciente)) {
        return "Solo puedes gestionar tus propias citas.";
    }

    if (accion === "eliminar") {
        if (rol !== "ADMIN") return "Solo un administrador puede archivar citas.";
        return cita.estado === "Cancelada" ? "" : "Solo se pueden archivar citas canceladas.";
    }
    if (rol === "NUTRICIONISTA" && usuario.nutricionista?.id !== cita.nutricionista?.id) {
        return "Esta cita pertenece a otro profesional.";
    }
    if (accion === "atender" || accion === "inasistencia") {
        return rol === "NUTRICIONISTA" && cita.estado === "Confirmada" && !esCitaFutura(cita, ahora)
            ? "" : "La cita aún no admite registrar el resultado.";
    }
    if (accion === "confirmar" && rol !== "NUTRICIONISTA") {
        return "Solo el nutricionista asignado puede confirmar citas.";
    }
    if (accion === "reprogramar" && rol !== "USUARIO") {
        return "La reprogramación corresponde al paciente.";
    }
    if (accion === "cancelar" && rol === "NUTRICIONISTA") return "El paciente o un administrador puede cancelar la cita.";
    if (!["confirmar", "cancelar", "reprogramar"].includes(accion)) return "Acción no permitida.";
    if (!["Pendiente", "Confirmada"].includes(cita.estado)) return "La cita ya está cancelada.";
    if (accion === "confirmar" && cita.estado !== "Pendiente") return "La cita ya está confirmada.";
    if (!esCitaFutura(cita, ahora)) return "Solo se pueden modificar citas futuras.";

    return "";
}
