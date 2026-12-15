# NutriVidaReact

Entrega final del **Examen Final Transversal (EFT) de Desarrollo Full Stack II · Duoc UC**.

NutriVida es una aplicación web para una clínica nutricional de Temuco. El frontend permite consultar servicios, reservar citas, acceder al seguimiento nutricional y hacer pagos opcionales de integración. El catálogo, las reservas y los datos clínicos se obtienen de la API. El blog contiene dos artículos estáticos.

## Grupo 10

- Javier Espinoza
- Benjamín Neira
- Luis Laffertte

## Tecnologías y repositorios

React 19, Vite 8, JavaScript, React Router, Bootstrap 5 y React-Bootstrap. Los componentes siguen Atomic Design y las solicitudes HTTP pasan por Axios. Las pruebas utilizan Vitest, Testing Library, jsdom y cobertura V8.

- [NutriVidaReact · rama prueba](https://github.com/luisillo07/NutriVidaReact/tree/prueba)
- [backend-nutrivida · rama prueba](https://github.com/luisillo07/backend-nutrivida/tree/prueba) · API Spring Boot con Oracle, JWT y Webpay Plus de integración.

## Funcionalidades y acceso

| Acceso | Funcionalidades y rutas |
| --- | --- |
| Público | Inicio, Nosotros, profesionales, catálogo con categorías, búsqueda, filtros, ofertas y disponibilidad, detalle de servicio, blog y contacto con folio y mapa de Temuco. Incluye registro e inicio de sesión. |
| Paciente · `USUARIO` | `/agendar`, `/mis-citas`, `/seguimiento` y `/citas/:id/pago`. Reserva, reprograma y cancela citas propias según su estado, recibe recordatorios, consulta su seguimiento y accede al pago opcional y su comprobante. |
| Nutricionista · `NUTRICIONISTA` | `/panel-nutricionista`. Consulta su agenda, confirma y registra resultados de sus citas. Gestiona las fichas, mediciones y planes de sus pacientes asignados. |
| Administrador · `ADMIN` | `/usuarios`, `/catalogo`, `/gestion-citas`, `/asignaciones`, `/reportes` y `/mensajes-contacto`. Gestiona usuarios, roles, profesionales, servicios, categorías y asignaciones. Consulta reportes agregados y puede cancelar o archivar citas según su estado. También puede reservar para su cuenta desde `/agendar`. |
| Roles autenticados | `/perfil` permite editar el nombre y apellido propios. `/citas/:id/comprobante` está sujeto a la autorización de la API. |

La interfaz guarda el JWT en `sessionStorage` y revalida la sesión al recargar. El registro público crea cuentas `USUARIO`. La API protege los datos clínicos por rol y pertenencia. Una cita pendiente no habilita acceso clínico y el administrador no consulta fichas, mediciones ni planes.

Las citas ocupan bloques de 30 minutos. La API calcula los horarios libres y vuelve a validar la disponibilidad al reservar, confirmar o reprogramar. Los comprobantes de reserva, el historial y los comprobantes de pago son consultas distintas.

## Instalación y ejecución

**Requisitos:** Node.js 24, npm y el backend operativo desde Windows. Usa la rama `prueba` en ambos repositorios. El backend se conecta a una base de datos Oracle compartida y previamente configurada. [Configuración del backend](https://github.com/luisillo07/backend-nutrivida/blob/prueba/README.md)

Si el backend corre en EC2, mantén el túnel abierto en una terminal. El siguiente comando requiere que el alias `backend-nutrivida` ya esté configurado en tu usuario Windows y que el backend escuche en el puerto remoto 8081.

```powershell
ssh -N -L 8081:127.0.0.1:8081 backend-nutrivida
```

Desde la raíz de `NutriVidaReact`, en otra terminal:

```powershell
curl.exe -fsS http://localhost:8081/api/v1/estado
npm ci
npm run dev -- --port 5173 --strictPort
```

Abre [NutriVida](http://localhost:5173). Si Spring Boot se ejecuta directamente en Windows en el puerto 8081, el túnel se puede omitir.

| Variable | Uso |
| --- | --- |
| `NUTRIVIDA_BACKEND` | Opcional. Destino del proxy de desarrollo de Vite. Por defecto usa `http://localhost:8081` y reenvía `/api`, `/swagger-ui` y `/v3/api-docs`. Se puede definir en el entorno o en `.env.local`. |

El frontend no necesita la Wallet, las credenciales de Oracle, la clave de firma JWT ni la llave de Transbank. Los valores privados se configuran en el proceso del backend.

```bash
npm run build
```

La compilación genera `dist/`. Para servir el build, el servidor web debe entregar `index.html` al recargar una ruta de React Router y reenviar `/api` al backend. El proxy de Vite corresponde al servidor de desarrollo.

## Swagger y Webpay Plus

La documentación de la API está en [Swagger UI](http://localhost:8081/swagger-ui/index.html) y [OpenAPI JSON](http://localhost:8081/v3/api-docs). Para probar una operación protegida, inicia sesión desde `POST /api/v1/auth/login` y pega el valor del token en **Authorize → bearerAuth**.

Para demostrar Webpay Plus de integración, abre el frontend en `http://localhost:5173` y mantén el túnel en 8081. Como paciente, reserva un servicio con precio positivo y selecciona **Pagar reserva** o **Pago Webpay** desde **Mis citas**. El formulario de tarjeta se abre en Webpay. Después del retorno, React consulta al backend el estado persistido y ofrece descargar el comprobante si el pago fue aprobado. La reserva también puede completarse sin pagar.

La llave de integración se configura en el backend. Usa las tarjetas oficiales de prueba y conserva el mismo origen de React para mantener la sesión al volver. [Ambientes de Transbank](https://www.transbankdevelopers.cl/documentacion/como_empezar#ambientes)

## Arquitectura y pruebas

- `src/App.jsx` define las rutas y `src/components/RutaProtegida.jsx` aplica las restricciones de navegación.
- `src/components/` agrupa átomos, moléculas, organismos y plantillas. `src/pages/` contiene las vistas.
- `src/api/nutrivida.js` centraliza Axios y el encabezado Bearer. `src/hooks/` contiene la sesión y las consultas a la API.
- `src/data/blog.js` contiene los artículos públicos. Los flujos clínicos, de agenda y de pago usan la API.

**Resultado de la ejecución de entrega con Vitest 5.0.5:** 6 archivos de pruebas y 12 pruebas aprobadas. La suite incluye validación de RUT, reglas de citas, formularios de login y reserva, filtro de reportes y presentación del estado de pago recibido del servidor.

| Cobertura global V8 | Resultado |
| --- | ---: |
| Statements | 19,61 % |
| Branches | 19,69 % |
| Functions | 16,62 % |
| Lines | 20,69 % |

```bash
npm run test:run
npm run test:coverage
```

El reporte se genera en `coverage/index.html`, que se puede abrir localmente tras ejecutar la cobertura. Vitest comprueba el comportamiento del frontend. La verificación de extremo a extremo de un pago de integración requiere el backend y el sandbox de Webpay.

## Material de entrega

| Material | Enlace |
| --- | --- |
| Google Drive | https://drive.google.com/drive/folders/12_JQH7DPRTeXOF1_4YPEE1JQZkvM2jN6?usp=sharing |
| Video de defensa | https://drive.google.com/file/d/1EC6fridwt4YQhdM7lVRjPdM7Wqx-UaN4/view?usp=sharing |
