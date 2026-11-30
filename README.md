# NutriVida — Team Salud

Aplicación frontend para una clínica nutricional de Temuco, desarrollada con React y Vite. Permite consultar servicios y profesionales, solicitar una cita y gestionarla según el rol de paciente o secretaría.

La API Java con Spring Security y Oracle está en [backend-nutrivida](https://github.com/luisillo07/backend-nutrivida).

## Integrantes

- Javier Espinoza
- Benjamín Neira
- Luis Laffertte

## Desarrollo y compilación

1. Usa Node.js 24 LTS y npm, con ambos repositorios en `main`.
2. Primero prepara Oracle e inicia el backend en http://localhost:8081 siguiendo su [README](https://github.com/luisillo07/backend-nutrivida/blob/main/README.md). Conserva tus credenciales y wallet.
3. En otra terminal, desde la raíz de este frontend:

```bash
npm ci
npm run build
npm run dev
```

4. Abre http://localhost:5173. El catálogo se consulta públicamente; para solicitar o gestionar citas inicia sesión. ADMIN dispone de Gestión del catálogo en el menú Mi cuenta.

En desarrollo, Vite reenvía `/api`, `/swagger-ui` y `/v3/api-docs` a una única dirección: `http://localhost:8081`. Para otro destino usa `NUTRIVIDA_BACKEND`; en PowerShell: `$env:NUTRIVIDA_BACKEND="http://localhost:8081"; npm run dev`. También se puede configurar en `.env.local`. Swagger local está en http://localhost:8081/swagger-ui/index.html y, en AWS, en `http://<IP_PUBLICA_AWS>/swagger-ui/index.html` (se documenta en el README del backend). En producción, publica `dist/` con Nginx para servir la aplicación, reenviar API y Swagger y resolver recargas de React Router. React usa rutas relativas y no necesita variables secretas.

El paquete de producción se genera con `npm run build`. Los pasos para publicarlo en la instancia EC2 y la configuración de Nginx están en la sección [Despliegue en AWS (EC2)](https://github.com/luisillo07/backend-nutrivida#despliegue-en-aws-ec2) del README del backend.

## Rutas y datos

| Rutas | Acceso |
| --- | --- |
| `/`, `/nosotros`, `/servicios`, `/contacto`, `/nutricionistas`, `/login`, `/registro` | Público |
| `/agendar` | Sesión ADMIN o USUARIO |
| `/mis-citas` | `USUARIO` (rol local `paciente`) |
| `/usuarios`, `/gestion-citas`, `/catalogo` | `ADMIN` (rol local `secretaria`) |

`POST /api/v1/auth/login` recibe `correo` y `contrasena`. El cliente conserva solo el JWT en `sessionStorage` de la pestaña y revalida con `GET /api/v1/auth/sesion` al recargar. Axios envía Bearer en las peticiones autenticadas. Un `401` borra la sesión vigente. Un `403` de una operación indica permiso insuficiente. Al salir se elimina el JWT local y la navegación vuelve al inicio. El backend verifica firma, vencimiento, estado y rol aunque se acceda directamente a su API.

`/usuarios` llama a `GET /api/v1/usuarios` para listar, `GET /api/v1/usuarios/{id}` para consultar y abrir edición, `POST /api/v1/usuarios` para crear, `PUT /api/v1/usuarios/{id}` para editar nombre y apellido y `DELETE /api/v1/usuarios/{id}` para desactivar. Los inactivos aparecen identificados en la lista. `/registro` usa `POST /api/v1/auth/registro`, que crea una cuenta con rol `USUARIO`.

`/servicios` y `/nutricionistas` consultan `GET /api/v1/servicios` y `GET /api/v1/nutricionistas`. `/catalogo` (ADMIN) lista con `incluirInactivos=true` y usa `POST`, `PUT` y `DELETE` sobre ambos recursos; el `DELETE` solo desactiva el ítem. `/agendar` consulta `GET /api/v1/nutricionistas/{id}/disponibilidad?fecha=AAAA-MM-DD` para mostrar los horarios ocupados y envía `POST /api/v1/citas`. `/mis-citas` usa `GET /api/v1/citas`, `PATCH /api/v1/citas/{id}/estado` y `PUT /api/v1/citas/{id}/reprogramacion`; `/gestion-citas` usa `GET /api/v1/citas/administracion`, `PATCH /api/v1/citas/{id}/estado` y `DELETE /api/v1/citas/{id}`.

## Secuencia de operaciones

Inicio de sesión y recarga de la página:

1. El usuario ingresa correo y contraseña en `/login` y `useSesion` llama a `POST /api/v1/auth/login`.
2. El backend valida las credenciales y responde con un JWT, el tipo `Bearer` y el perfil.
3. El cliente guarda el JWT en `sessionStorage`, adapta el rol y redirige a la ruta de origen o a la vista que corresponde al rol.
4. En cada petición protegida, Axios agrega `Authorization: Bearer <token>`.
5. Al recargar la página, `RutaProtegida` muestra «Verificando sesión…» mientras `useSesion` consulta `GET /api/v1/auth/sesion`.
6. Si el token es válido, se restaura el usuario y la vista; si venció o es inválido (`401`), se limpia la sesión y se redirige a `/login`.

Solicitud de una cita:

1. En `/agendar`, el formulario carga servicios y nutricionistas activos y, al elegir profesional y fecha, consulta los horarios ocupados.
2. El usuario completa los datos y la interfaz valida RUT, correo, teléfono, fecha y horario.
3. `useCitas` envía `POST /api/v1/citas`. El backend obtiene el propietario del JWT y valida disponibilidad y solapamientos.
4. Con `201`, la interfaz muestra la confirmación y la cita aparece en `/mis-citas` como Pendiente. Con `400` o `409` muestra el mensaje del backend y no indica éxito.

## Recorrido del código

- `src/api/nutrivida.js` configura Axios, el encabezado Bearer y el tratamiento de errores. `src/hooks/useSesion.js` inicia, restaura y cierra la sesión, adapta roles y controla el vencimiento.
- `src/components/RutaProtegida.jsx` aplica las reglas de acceso y revalidación; `src/App.jsx` conserva las rutas visuales. `src/pages/login.jsx` redirige después del login y `src/components/organisms/formulario_login.jsx` conserva los campos y sus validaciones. El menú de cuenta enlaza al CRUD para `ADMIN`.
- `src/pages/usuarios.jsx` implementa la lista y los diálogos de detalle, edición y desactivación. `src/components/organisms/formulario_usuario.jsx` valida los datos de alta y edición. `src/pages/registro.jsx` reutiliza el formulario en el registro público.
- React → Axios → Spring Security → Controller → Service → Repository → JPA → Oracle es el flujo de usuarios. El catálogo y las citas se consultan y guardan en Oracle a través de `/api/v1/servicios`, `/api/v1/nutricionistas` y `/api/v1/citas`. El backend obtiene el propietario del JWT. React conserva una copia de los datos consultados y actualiza la interfaz solo tras una respuesta exitosa; los errores de conexión se muestran sin sustituir la API por datos estáticos.

## CRUD de citas y permisos

Las citas comienzan con estado **Pendiente** y un identificador generado en Oracle.

| Operación | Quién puede realizarla | Comportamiento |
| --- | --- | --- |
| Crear | Usuario autenticado | Solicita una cita con los datos del paciente y un horario válido. |
| Consultar | Paciente | Ve las citas asociadas con su cuenta. |
| Consultar | Secretaría | Ve todas las citas persistidas en Oracle. |
| Reprogramar | Paciente | Cambia fecha y hora de una cita propia futura, Pendiente o Confirmada. Vuelve a quedar Pendiente. |
| Confirmar | Secretaría | Confirma una cita Pendiente futura, después de volver a validar el horario. |
| Cancelar | Paciente o secretaría | Cancela una cita futura activa; el paciente solo puede cancelar las propias. |
| Eliminar | Secretaría | Quita definitivamente del listado una cita Cancelada, incluso si su fecha ya pasó. |

**Cancelar y eliminar son acciones diferentes:** cancelar conserva el registro y libera su horario; eliminar borra la cita cancelada en Oracle. Las acciones disponibles se muestran en cada tarjeta y se confirman mediante un diálogo.

## Reglas y validaciones

Las validaciones generales están en [src/utils/validaciones.js](src/utils/validaciones.js) y las reglas de agenda en [src/utils/citas.js](src/utils/citas.js).

- Nombre, RUT, correo, teléfono, nutricionista, fecha, hora y motivo son obligatorios en la solicitud.
- El RUT se normaliza y su dígito verificador se comprueba con módulo 11.
- El correo debe tener un formato válido y el teléfono debe corresponder al formato móvil chileno admitido, por ejemplo `912345678` o `+56912345678`.
- El profesional seleccionado debe existir y atender el día solicitado.
- La fecha y hora deben ser válidas y futuras, interpretadas por el backend en `America/Santiago` (horario de la clínica); el navegador debe usar esa zona para coincidir con la validación visual.
- Cada cita dura **30 minutos** y debe comenzar en un bloque de 30 minutos contado desde la apertura del profesional.
- La cita completa debe quedar dentro del horario de atención.
- Se impiden superposiciones tanto del nutricionista como del paciente, comparando este último por RUT.
- Las citas Canceladas no ocupan horario. Al reprogramar se excluye la propia cita de la búsqueda de conflictos.
- Las operaciones comprueban rol, propiedad, estado y fecha de la cita antes de modificarla.

Los días y horarios de cada profesional provienen de Oracle. Los arreglos originales de `src/data` se conservan como referencia.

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
│   │   ├── RutaProtegida.jsx
│   │   ├── atoms/          # Boton, Enlace, EntradaTexto, Imagen…
│   │   ├── molecules/      # FormularioCampo, CampoSeleccion, TarjetaCita…
│   │   ├── organisms/      # Formularios, ListaCitas, navegación y footer
│   │   │   ├── formulario_login.jsx
│   │   │   ├── formulario_login.test.jsx
│   │   │   ├── formulario_cita.jsx
│   │   │   └── formulario_cita.test.jsx
│   │   └── templates/      # PlantillaPrincipal
│   ├── api/                # Cliente Axios
│   ├── hooks/              # Sesión JWT, catálogo y citas
│   ├── data/               # Contenido informativo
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
| App | Estado compartido de usuario y citas (hooks `useSesion` y `useCitas`), acciones del CRUD y mapa de rutas protegidas con `RutaProtegida`. |
| Utils | Funciones de validación y reglas reutilizadas por los formularios y las acciones. |

`useState` guarda los campos, errores y resultados de los formularios. El hook de sesión mantiene `usuarioActual` y `useCitas` mantiene una copia de las citas consultadas a la API. Los datos bajan mediante props y los componentes avisan al padre mediante funciones como `onIngresar` y `onAgendar`. Las actualizaciones de citas crean nuevos arreglos y objetos con operaciones como `map`, `filter` y el operador de propagación (`...`).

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
