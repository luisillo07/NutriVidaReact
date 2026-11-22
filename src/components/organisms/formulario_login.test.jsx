import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FormularioLogin from './formulario_login.jsx';

describe('FormularioLogin', () => {
    async function enviar(onIngresar, correo, contrasena) {
        const persona = userEvent.setup();
        render(<FormularioLogin onIngresar={onIngresar} />);
        await persona.type(screen.getByLabelText('Correo electrónico'), correo);
        await persona.type(screen.getByLabelText('Contraseña'), contrasena);
        await persona.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    }

    it('07 - muestra el rechazo del servidor y vacía la contraseña', async () => {
        const onIngresar = vi.fn().mockRejectedValue({ response: { status: 401 } });
        await enviar(onIngresar, 'carlospinto@example.com', 'incorrecta');

        expect(await screen.findByRole('status')).toHaveTextContent('El correo o contraseña son incorrectos');
        expect(screen.getByLabelText('Contraseña')).toHaveValue('');
    });

    it('08 - envía las credenciales con el contrato del backend', async () => {
        const onIngresar = vi.fn().mockResolvedValue(undefined);
        const contrasena = globalThis.crypto.randomUUID();
        await enviar(onIngresar, 'CarlosPinto@example.com', contrasena);

        expect(onIngresar).toHaveBeenCalledTimes(1);
        expect(onIngresar).toHaveBeenCalledWith({
            correo: 'carlospinto@example.com', contrasena,
        });
    });
});
