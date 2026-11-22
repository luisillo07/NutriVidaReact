# NutriVida — Team Salud

Aplicación frontend para una clínica nutricional de Temuco, desarrollada con React y Vite. Permite consultar servicios y profesionales, solicitar una cita y gestionarla según el rol de paciente o secretaría.

La API Java con Spring Security y Oracle está en [backend-nutrivida](https://github.com/luisillo07/backend-nutrivida), rama base `main`.

## Integrantes

- Javier Espinoza
- Benjamin Neira
- Luis Laffertte

## Desarrollo y compilación

Usa Node.js 24 LTS (probado con 24) y npm. Desde la raíz:

```bash
npm ci
npm run test:run
npm run lint
npm run build
npm run dev
```

En desarrollo, Vite reenvía `/api` a `http://127.0.0.1:8080`. Ejecuta Spring localmente o conecta el túnel existente en ese puerto. Para otro destino, inicia Vite con `NUTRIVIDA_BACKEND=http://127.0.0.1:8081 npm run dev`. Esta variable configura el proxy de Vite desde el shell. En producción, publica `dist/` con el Nginx del backend para servir la aplicación, reenviar API y Swagger y resolver recargas de React Router. React usa rutas relativas y no necesita variables secretas.

El paquete de producción se genera con `npm run build`. Usa la [guía de EC2](https://github.com/luisillo07/backend-nutrivida/blob/main/deploy/EC2.md) de la rama coordinada del backend y su `deploy/nutrivida.nginx.conf`. Los enlaces a archivos nuevos de la rama base funcionarán después de integrar los cambios.

## Rutas y datos

| Rutas | Acceso |
| --- | --- |
| `/`, `/nosotros`, `/servicios`, `/contacto`, `/nutricionistas`, `/agendar`, `/login`, `/registro` | Público |
| `/mis-citas` | `USUARIO` (rol local `paciente`) |
| `/usuarios`, `/gestion-citas` | `ADMIN` (rol local `secretaria`) |

`POST /api/auth/login` recibe `correo` y `contrasena`. El cliente conserva solo el JWT en `sessionStorage` de la pestaña y revalida con `GET /api/auth/sesion` al recargar. Axios envía Bearer en las peticiones autenticadas. Un `401` borra la sesión vigente. Un `403` de una operación indica permiso insuficiente. Al salir se elimina el JWT local y la navegación vuelve al inicio. El backend verifica firma, vencimiento, estado y rol aunque se acceda directamente a su API.

`/usuarios` llama a `GET /api/usuarios` para listar, `GET /api/usuarios/{id}` para consultar y abrir edición, `POST /api/usuarios` para crear, `PUT /api/usuarios/{id}` para editar nombre y apellido y `DELETE /api/usuarios/{id}` para desactivar. Los inactivos aparecen identificados en la lista. `/registro` usa `POST /api/auth/registro`, que crea una cuenta con rol `USUARIO`.

## Recorrido del código

- `src/api/nutrivida.js` configura Axios, el encabezado Bearer y el tratamiento de errores. `src/hooks/useSesion.js` inicia, restaura y cierra la sesión, adapta roles y controla el vencimiento.
- `src/App.jsx` aplica las reglas de acceso. `src/pages/login.jsx` redirige después del login y `src/components/organisms/formulario_login.jsx` conserva los campos y sus validaciones. El menú de cuenta enlaza al CRUD para `ADMIN`.
- `src/pages/usuarios.jsx` implementa la lista y los diálogos de detalle, edición y desactivación. `src/components/organisms/formulario_usuario.jsx` valida los datos de alta y edición. `src/pages/registro.jsx` reutiliza el formulario en el registro público.
- React → Axios → Spring Security → Controller → Service → Repository → JPA → Oracle es el flujo de usuarios. Las citas siguen en memoria y las citas agendadas durante una sesión de paciente se vinculan al ID de esa cuenta. Una cita solicitada sin sesión se vincula al iniciar sesión en la misma pestaña con el correo de esa solicitud.

## CRUD de citas y permisos

Las citas comienzan con estado **Pendiente** y un identificador generado con `crypto.randomUUID()`.

| Operación | Quién puede realizarla | Comportamiento |
| --- | --- | --- |
| Crear | Cualquier visitante | Solicita una cita con los datos del paciente y un horario válido. |
| Consultar | Paciente | Ve las citas asociadas con su cuenta. |
| Consultar | Secretaría | Ve todas las citas registradas en la sesión de la aplicación. |
| Reprogramar | Paciente | Cambia fecha y hora de una cita propia futura, Pendiente o Confirmada. Vuelve a quedar Pendiente. |
| Confirmar | Secretaría | Confirma una cita Pendiente futura, después de volver a validar el horario. |
| Cancelar | Paciente o secretaría | Cancela una cita futura activa; el paciente solo puede cancelar las propias. |
| Eliminar | Secretaría | Quita definitivamente del listado una cita Cancelada, incluso si su fecha ya pasó. |

**Cancelar y eliminar son acciones diferentes:** cancelar conserva el registro y libera su horario; eliminar lo quita del arreglo. Las acciones disponibles se muestran en cada tarjeta y se confirman mediante un diálogo.

## Reglas y validaciones

Las validaciones generales están en [src/utils/validaciones.js](src/utils/validaciones.js) y las reglas de agenda en [src/utils/citas.js](src/utils/citas.js).

- Nombre, RUT, correo, teléfono, nutricionista, fecha, hora y motivo son obligatorios en la solicitud.
- El RUT se normaliza y su dígito verificador se comprueba con módulo 11.
- El correo debe tener un formato válido y el teléfono debe corresponder al formato móvil chileno admitido, por ejemplo `912345678` o `+56912345678`.
- El profesional seleccionado debe existir y atender el día solicitado.
- La fecha y hora deben ser válidas y futuras, interpretadas en la zona local del navegador.
- Cada cita dura **30 minutos** y debe comenzar en un bloque de 30 minutos contado desde la apertura del profesional.
- La cita completa debe quedar dentro del horario de atención.
- Se impiden superposiciones tanto del nutricionista como del paciente, comparando este último por RUT.
- Las citas Canceladas no ocupan horario. Al reprogramar se excluye la propia cita de la búsqueda de conflictos.
- Las operaciones comprueban rol, propiedad, estado y fecha de la cita antes de modificarla.

Los días y horarios de cada profesional están definidos en [src/data/nutricionistas.js](src/data/nutricionistas.js).

## Arquitectura y Atomic Design

Estructura resumida; se muestran algunos componentes representativos de cada nivel:

```text
NutriVidaReact/
├── package.json
├── vite.config.js
├── README.md
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── atoms/          # Boton, Enlace, EntradaTexto, Imagen…
│   │   ├── molecules/      # FormularioCampo, CampoSeleccion, TarjetaCita…
│   │   ├── organisms/      # Formularios, ListaCitas, navegación y footer
│   │   │   ├── formulario_login.jsx
│   │   │   ├── formulario_login.test.jsx
│   │   │   ├── formulario_cita.jsx
│   │   │   └── formulario_cita.test.jsx
│   │   └── templates/      # PlantillaPrincipal
│   ├── api/                # Cliente Axios
│   ├── hooks/              # Sesión JWT
│   ├── data/               # Profesionales y contenido informativo
│   ├── pages/              # Las páginas del mapa de rutas
│   ├── utils/
│   │   ├── validaciones.js
│   │   ├── validaciones.test.js
│   │   ├── citas.js
│   │   └── citas.test.js
│   ├── App.jsx
│   ├── main.jsx
│   ├── index.css
│   └── setupTests.js
└── coverage/               # Generada por Vitest; excluida de Git
```

| Pieza | Responsabilidad |
| --- | --- |
| Átomos | Elementos básicos reutilizables, como botones e inputs. |
| Moléculas | Combinaciones pequeñas, como un campo con etiqueta y error o una tarjeta de cita. |
| Organismos | Formularios, listados, navegación y footer. Reciben datos y acciones mediante props. |
| Plantilla | Estructura común de cabecera, contenido recibido por `children` y pie. |
| Páginas | Contenido de cada ruta y conexión con la plantilla. |
| App | Estado compartido de usuario y citas, acciones del CRUD y mapa de rutas. |
| Utils | Funciones de validación y reglas reutilizadas por los formularios y las acciones. |

`useState` guarda los campos, errores y resultados de los formularios. El hook de sesión mantiene `usuarioActual` y `App` guarda las citas. Los datos bajan mediante props y los componentes avisan al padre mediante funciones como `onIngresar` y `onAgendar`. Las actualizaciones de citas crean nuevos arreglos y objetos con operaciones como `map`, `filter` y el operador de propagación (`...`).

## Pruebas unitarias

Las pruebas utilizan Vitest, jsdom y Testing Library. Cada caso sigue la preparación, acción y comprobación (Arrange, Act, Assert), con la sintaxis `describe`, `it` y `expect`.

| Archivo | Casos |
| --- | --- |
| `src/utils/validaciones.test.js` | 3: normalizar el RUT, aceptar un dígito correcto y rechazar uno incorrecto. |
| `src/utils/citas.test.js` | 3: fecha pasada, horario ocupado del profesional y cita de otro paciente. |
| `src/components/organisms/formulario_login.test.jsx` | 2: rechazo del servidor y contrato de las credenciales. |
| `src/components/organisms/formulario_cita.test.jsx` | 2: solicitud vacía y solicitud válida. |

Son **10 casos pequeños**: seis de funciones y cuatro de componentes. Las funciones del padre se simulan con `vi.fn()` para observar sus llamadas. `setupTests.js` fija la fecha de prueba al 7 de enero de 2030 a las 08:00 locales y limpia los componentes y los espías después de cada caso.

```bash
npm test                 # Modo vigilante; salir con q
npm run test:run         # Ejecutar las diez una vez
npm run test:cov         # Ejecutar y medir cobertura
npm run lint            # Analizar el código
```

`test:watch` y `test:coverage` se conservan como nombres alternativos del modo vigilante y de cobertura.

El flujo de usuarios también se comprobó con la API real, Nginx, Chromium y una base H2 de prueba. El formulario de contacto conserva su confirmación simulada.
