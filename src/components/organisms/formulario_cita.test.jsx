import { beforeEach, describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FormularioCita from './formulario_cita.jsx';
import { api, cliente } from '../../api/nutrivida.js';

const usuario = { nombre: 'Carlos', apellido: 'Pinto', correo: 'carlospinto@example.test' };

describe('FormularioCita', () => {
    beforeEach(() => {
        vi.spyOn(cliente, 'get').mockImplementation(ruta => Promise.resolve({ data:
            ruta.endsWith('/servicios') ? [{ id: 7, nombre: 'Consulta nutricional' }] :
                [{ id: 1, codigo: 'NUT001', nombre: 'Profesional de prueba', diasAtencion: 'Lunes',
                    horaInicio: '08:00', horaFin: '13:00' }]
        }));
        vi.spyOn(api, 'get').mockResolvedValue({ data: { horasDisponibles: ['09:00'], horasOcupadas: ['09:30'] } });
    });

    it('09 - impide enviar una solicitud vacía', async () => {
        const persona = userEvent.setup();
        const onAgendar = vi.fn();
        render(<FormularioCita usuarioActual={usuario} onAgendar={onAgendar} />);

        await screen.findByRole('option', { name: 'Consulta nutricional' });
        await persona.click(screen.getByRole('button', { name: 'Solicitar cita' }));

        expect(screen.getByText('Ingresa el RUT del paciente.')).toBeInTheDocument();
        expect(onAgendar).not.toHaveBeenCalled();
    });

    it('10 - envía el servicio, el RUT normalizado y un bloque libre de la API', async () => {
        const persona = userEvent.setup();
        const onAgendar = vi.fn().mockReturnValue({ correcto: true, mensaje: 'Solicitud registrada.' });
        render(<FormularioCita usuarioActual={usuario} onAgendar={onAgendar} />);

        expect(screen.getByLabelText('Nombre completo')).toHaveValue('Carlos Pinto');
        expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('readonly');
        await screen.findByRole('option', { name: 'Consulta nutricional' });
        await persona.selectOptions(screen.getByLabelText('Servicio'), '7');
        await persona.type(screen.getByLabelText('RUT'), '12.345.678-5');
        await persona.type(screen.getByLabelText('Teléfono'), '912345678');
        await persona.selectOptions(screen.getByLabelText('Nutricionista'), 'NUT001');
        // jsdom no ofrece el calendario nativo: cambiamos el valor del control.
        fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2030-01-07' } });
        await screen.findByRole('option', { name: '09:00' });
        expect(screen.queryByRole('option', { name: '09:30' })).not.toBeInTheDocument();
        await persona.selectOptions(screen.getByLabelText('Horarios disponibles'), '09:00');
        await persona.type(screen.getByLabelText('Motivo de consulta'), 'Evaluación inicial');
        await persona.click(screen.getByRole('button', { name: 'Solicitar cita' }));

        expect(onAgendar).toHaveBeenCalledTimes(1);
        expect(onAgendar).toHaveBeenCalledWith({
            rut: '123456785', telefono: '912345678', nutricionistaCodigo: 'NUT001', idServicio: 7,
            fecha: '2030-01-07', hora: '09:00', motivo: 'Evaluación inicial',
        });
    });
});
