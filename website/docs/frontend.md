# Frontend

## 0. Referencias transversales

- Convenciones y terminos comunes: [glosario-y-convenciones.md](glosario-y-convenciones.md)
- Registro de decisiones tecnicas: [decisiones-tecnicas.md](decisiones-tecnicas.md)
- Matriz de trazabilidad: [matriz-trazabilidad.md](matriz-trazabilidad.md)

## 1. Panorama general
El frontend esta compuesto por vistas estaticas servidas desde `public/`:

- `index.html`: pantalla de inicio de sesion
- `dashboard.html`: modulo de contribuyentes
- `admin.html`: modulo de administracion
- `app.js`: logica del login
- `dashboard.js`: logica funcional del dashboard
- `admin.js`: logica de visualizacion del modulo de administracion
- `styles.css`: estilos complementarios del login
- `swal-utils.js`: adaptador para notificaciones
- `tubes-animation.js`: animacion de fondo para login

No existe framework SPA (React/Vue/Angular). Es JavaScript vanilla con manipulacion directa del DOM.

## 2. Stack y dependencias visuales

| Recurso | Tipo | Donde se usa | Objetivo |
|---|---|---|---|
| Tailwind CSS por CDN | CSS utility | `index.html`, `dashboard.html`, `admin.html` | Layout rapido y responsive |
| Google Fonts (Montserrat/Manrope) | Tipografia | `index.html`, `dashboard.html`, `admin.html` | Identidad visual |
| SweetAlert2 por CDN | UI dialogs | Login y dashboard | Alertas y confirmaciones |
| threejs-components TubesCursor | Efecto visual | `index.html` | Fondo animado interactivo |

## 3. Estructura de pantallas

### 3.1 Login (`index.html`)

Elementos clave:

| Elemento | Id | Funcion |
|---|---|---|
| Input usuario | `txtUsuario` | Captura credencial de usuario |
| Input password | `txtPassword` | Captura password |
| Boton iniciar | `cmdAceptar` | Ejecuta `cmdAceptar_Click()` |
| Boton limpiar | `cmdCancelar` | Ejecuta `cmdCancelar_Click()` |
| Canvas animado | `canvas` | Render del fondo 3D |

Flujo:

```mermaid
flowchart LR
	A[Usuario captura credenciales] --> B[app.js valida campos]
	B --> C[POST /login]
	C -->|success| D[sessionStorage tauro_admin_usuario]
	D --> E[window.location=/dashboard]
	C -->|error| F[Swal error]
```

### 3.2 Dashboard (`dashboard.html`)

La UI esta organizada por modulos tipo tab:

| Tab | Panel | Proposito |
|---|---|---|
| Busqueda | `modBusqueda` | Buscar contribuyentes y revisar ficha |
| Alta | `modAlta` | Registrar contribuyente |
| Adeudos y Pago | `modPagos` | Consultar adeudos y pagar |
| Historial de Pagos | `modHistorial` | Consultar pagos realizados |

Adicionales:

- menu de opciones (`opcionesMenu`) con acciones `Acerca de` y `Reparar BD`
- modal de detalle de pago (`pagoDetalleModal`) con accion de impresion

### 3.3 Administracion (`admin.html`)

La vista de administracion es independiente y presenta tabulacion entre usuarios y auditoria.

Elementos clave:

| Elemento | Id | Funcion |
|---|---|---|
| Tab usuarios | `tabUsuarios` | Cambia al panel de usuarios |
| Tab auditoria | `tabAuditoria` | Cambia al panel de auditoria |
| Tabla usuarios | `tblAdminUsuarios` | Lista usuarios en modo solo lectura |
| Tabla auditoria | `tblAdminAuditoria` | Lista movimientos con filtros de fecha |
| Boton reparar | `btnRepararBDAdmin` | Ejecuta mantenimiento de compatibilidad |

## 4. Componentes funcionales por modulo

### 4.1 Modulo Busqueda

| Componente | Id | Funcion |
|---|---|---|
| Campo termino | `searchTerm` | RFC exacto o nombre |
| Boton buscar | `btnBuscar` | Llama `buscarContribuyentes()` |
| Tabla resultados | `tblContribuyentes` | Lista resultados y acciones |
| Panel detalle | `detalleContribuyente` | Renderiza ficha completa |

### 4.2 Modulo Alta

| Componente | Id/Name | Funcion |
|---|---|---|
| Formulario | `formAlta` | Captura datos de alta |
| Campos negocio | `name=...` | Datos padron y contacto |
| Submit | boton submit | Ejecuta `guardarContribuyente(event)` |
| Mensaje estado | `altaStatus` | Feedback de guardado/validacion |

### 4.3 Modulo Adeudos y Pago

| Componente | Id | Funcion |
|---|---|---|
| Buscar por nombre | `adeudosTermino` | Consulta adeudos por nombre |
| Buscar adeudos | `btnBuscarAdeudosContribuyente` | Llama endpoint buscar adeudos |
| Id contribuyente | `adeudosIdContribuyente` | Consulta directa por ID |
| Tabla adeudos | `tblAdeudos` | Lista adeudos y checkboxes |
| Boton pagar | `btnPagar` | Envia seleccion a API pagos |
| Boton toggle | `btnToggleSeleccion` | Seleccionar/deseleccionar todos |
| Total adeudos | `adeudosTotal` | Total monetario mostrado |

### 4.4 Modulo Historial

| Componente | Id | Funcion |
|---|---|---|
| Filtros | `histCuentaDepto`, `histRecibo`, `histTermino`, etc. | Criteria de busqueda |
| Boton consultar | `btnHistorialPagos` | Ejecuta consulta de historial |
| Tabla historial | `tblHistorialPagos` | Renderiza pagos y acciones |
| Modal detalle | `pagoDetalleModal` | Visualizacion completa de fila |

## 5. Responsive y estilos

### 5.1 Estrategia de layout

- Tailwind con breakpoints (`sm:`, `lg:`)
- contenedores centrados con `max-w-*`
- tablas envueltas con `overflow-auto` para pantallas pequenas

### 5.2 Capas visuales

| Capa | Implementacion |
|---|---|
| Fondo login animado | `canvas` + `tubes-animation.js` |
| Overlay login | `login-overlay` con blur/transparencia |
| Dashboard | fondos difusos y cards con border + shadow |
| Estados | textos de estado por seccion (`*Status`) |

### 5.3 CSS tradicional

`styles.css` contiene estilos legacy de login y animaciones (`fadeIn`) que conviven con utilidades Tailwind.

## 6. Integracion con backend desde frontend

| Flujo UI | Endpoint |
|---|---|
| Login | `POST /login` |
| Buscar contribuyentes | `GET /api/contribuyentes?term=...` |
| Alta contribuyente | `POST /api/contribuyentes` |
| Buscar adeudos por nombre | `GET /api/contribuyentes/adeudos/buscar?term=...` |
| Adeudos por ID | `GET /api/contribuyentes/:id/adeudos` |
| Pagar adeudos | `POST /api/contribuyentes/:id/pagos` |
| Historial | `GET /api/contribuyentes/historial-pagos?...` |
| Reparar BD | `POST /api/db/repair` |
| Auditoria UI | `POST /api/auditoria` |
| Administracion | `GET /api/admin` |
| Auditoria admin | `GET /api/admin/auditoria?fechaInicio=...&fechaFin=...` |

## 7. Ejemplo de estructura HTML simplificada

```html
<main>
	<section id="modBusqueda">...</section>
	<section id="modAlta" class="hidden">...</section>
	<section id="modPagos" class="hidden">...</section>
	<section id="modHistorial" class="hidden">...</section>
</main>
```

## 8. Comportamientos UX importantes

| Comportamiento | Implementacion |
|---|---|
| Confirmacion de pago | Dialogo de confirmacion antes de POST pago |
| Reimpresion de recibo | Desde respuesta de pago y desde historial |
| Cierre de sesion | Limpia `sessionStorage` y vuelve a `/` |
| Escape para cerrar menu | Listener global de teclado |
| Enter para buscar | Listener keydown en `searchTerm` |

## 9. Riesgos y mejoras sugeridas

| Hallazgo | Impacto | Mejora recomendada |
|---|---|---|
| Dependencia de CDN | UI puede degradarse sin internet | Bundle local de assets criticos |
| Estado global en variables sueltas | Mantenimiento mas dificil | Modularizar estado/acciones |
| Mezcla inline styles + Tailwind + CSS legacy | Consistencia visual variable | Unificar estrategia de estilos |
| Sin router cliente | Navegacion limitada | Mantener como multipagina o migrar a SPA gradualmente |
