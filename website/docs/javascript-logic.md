# Logica JavaScript

## 0. Referencias transversales

- Convenciones y terminos comunes: [glosario-y-convenciones.md](glosario-y-convenciones.md)
- Registro de decisiones tecnicas: [decisiones-tecnicas.md](decisiones-tecnicas.md)
- Matriz de trazabilidad: [matriz-trazabilidad.md](matriz-trazabilidad.md)

## 1. Alcance
La logica del cliente se divide en dos archivos principales:

- `public/app.js` (login)
- `public/dashboard.js` (operacion de negocio)

Complementos:

- `public/swal-utils.js` (envoltura de alertas)
- `public/tubes-animation.js` (solo efecto visual)

## 2. Estado en cliente

### 2.1 Variables de estado en dashboard

| Variable | Tipo | Proposito |
|---|---|---|
| `currentContribuyenteId` | number/null | Contribuyente activo |
| `currentAdeudos` | array | Adeudos cargados en modulo pagos |
| `currentSearchResults` | array | Resultados de busqueda |
| `currentSelectedRow` | object/null | Contribuyente seleccionado para ficha |
| `currentHistorialPagos` | array | Filas del historial |
| `currentPagoDetalle` | object/null | Pago actual en modal |

### 2.2 Estado de sesion

| Clave | Storage | Uso |
|---|---|---|
| `tauro_admin_usuario` | `sessionStorage` | Se envia en headers de auditoria |

## 3. Logica de login (`app.js`)

### 3.1 Funcion `cmdAceptar_Click()`

Responsabilidades:

1. localizar inputs usuario/password
2. validar campos obligatorios
3. enviar `POST /login`
4. interpretar respuesta JSON
5. guardar usuario en `sessionStorage`
6. redirigir a `/dashboard` si success

Ejemplo de request generado:

```js
fetch('/login', {
	method: 'POST',
	headers: { 'Content-Type': 'application/json' },
	body: JSON.stringify({ user: txtUsuario.value, pass: txtPassword.value })
});
```

### 3.2 Funcion `cmdCancelar_Click()`

Limpia ambos campos del formulario de acceso.

## 4. Utilidades principales de `dashboard.js`

### 4.1 Formato y transformacion

| Funcion | Objetivo |
|---|---|
| `currency(value)` | Formato moneda `es-MX` |
| `formatDate(value)` | Formato fecha legible |
| `escapeHtml(value)` | Sanitizacion para render HTML |
| `toText(value)` | Fallback de valores vacios a `-` |
| `removeAccents(value)` | Normaliza cadenas |
| `normalizeAltaPayload(payload)` | Limpia payload de alta |

### 4.2 Mensajes y UX

| Funcion | Objetivo |
|---|---|
| `showMessage(elementId, message, isError)` | Estado textual por modulo |
| `showValidationErrors(...)` | Alerta con lista de errores |
| `showAltaSuccessDialog(info)` | Confirmacion de alta y opcion imprimir |

## 5. Logica de negocio por modulo

### 5.1 Busqueda de contribuyentes

Funcion principal: `buscarContribuyentes()`

Flujo:

```mermaid
flowchart TD
	A[Captura term] --> B{Term vacio?}
	B -->|Si| C[Mostrar error]
	B -->|No| D[GET /api/contribuyentes]
	D --> E{success?}
	E -->|Si| F[Guardar currentSearchResults]
	F --> G[renderContribuyentes]
	E -->|No| H[Mostrar error]
```

Funciones relacionadas:

- `renderContribuyentes(rows)`
- `verDetalleBusqueda(index)`
- `seleccionarContribuyenteDesdeBusqueda(index)`
- `irAHistorialDesdeBusqueda(index)`
- `updateDetalleContribuyente(row)`

### 5.2 Alta de contribuyentes

Funcion principal: `guardarContribuyente(event)`

Validaciones cliente:

- campos obligatorios
- tipo de persona
- formato CP y email
- telefono y longitudes

Si pasa validacion, envia `POST /api/contribuyentes` y muestra comprobante imprimible.

### 5.3 Consulta de adeudos

Funciones principales:

- `buscarAdeudosContribuyente()` via nombre
- `consultarAdeudos()` via `IdContribuyente`
- `renderAdeudos(rows)`
- `toggleSeleccionTodos()`

El total se calcula y presenta con `currency(...)`.

### 5.4 Pago de adeudos

Funcion principal: `pagarSeleccionados()`

Pasos:

1. validar contribuyente activo
2. construir arreglo de adeudos seleccionados
3. confirmar pago con dialogo
4. enviar `POST /api/contribuyentes/:id/pagos`
5. mostrar folio de recibo
6. opcion de imprimir recibo
7. recargar adeudos e historial

Ejemplo de payload:

```json
{
	"adeudos": [
		{
			"cuentaDepto": "9100000001",
			"concepto": "03001",
			"referencia": "910001-01",
			"fechaVence": "2026-05-31T00:00:00.000Z",
			"descripcion": "AGUA POTABLE CUOTA FIJA",
			"importe": 52.64
		}
	],
	"ClaveUsuario": "WEB",
	"Referencia": ""
}
```

### 5.5 Historial de pagos

Funcion principal: `consultarHistorialPagos(soloIdContribuyente = false)`

Construye query params dinamicos con filtros opcionales:

- `idContribuyente`
- `cuentaDepto`
- `recibo`
- `termino`
- `estado`
- `fechaInicio`
- `fechaFin`
- `limit`

Funciones auxiliares:

- `renderHistorialPagos(rows)`
- `abrirDetallePago(row)` / `cerrarDetallePago()`
- `imprimirPagoHistorial(index)`
- `imprimirDetallePagoActual()`

## 6. Manejo de eventos

Inicializacion principal:

- `setupTabs()` registra tabs
- `bindEvents()` conecta botones, modales y teclado
- `openModule('busqueda')` activa vista inicial

### 6.1 Eventos importantes

| Evento | Target | Accion |
|---|---|---|
| `click` | botones de tabs | Cambia modulo visible |
| `click` | `btnBuscar` | Ejecuta busqueda |
| `submit` | `formAlta` | Alta contribuyente |
| `click` | `btnPagar` | Registro de pago |
| `keydown` Enter | `searchTerm` | Shortcut de busqueda |
| `keydown` Escape | `document` | Cierra menu opciones |

## 7. Auditoria desde cliente

Funcion: `registrarAuditoria(movimiento)`

Header agregado automaticamente cuando hay sesion:

```http
x-admin-usuario: <usuario_session_storage>
```

Movimientos observados en cliente:

- `salida_plataforma`
- `reimpresion_recibo`

## 8. Patrón de parseo robusto

La funcion `parseApiResponse(response)` evita errores de parseo cuando el backend devuelve HTML por rutas inexistentes o servidor desincronizado, detectando `content-type` antes de interpretar JSON.

## 9. Exposicion global controlada

Se exportan al objeto `window` solo funciones necesarias para handlers inline de tablas:

- `window.verDetalleBusqueda`
- `window.seleccionarContribuyenteDesdeBusqueda`
- `window.irAHistorialDesdeBusqueda`
- `window.verDetallePagoHistorial`
- `window.imprimirPagoHistorial`

## 10. Riesgos y mejoras

| Riesgo | Impacto | Recomendacion |
|---|---|---|
| Archivo `dashboard.js` extenso y monolitico | Complejidad y deuda tecnica | Separar por modulos (search/alta/pagos/historial/ui) |
| Estado mutable global | Efectos colaterales | Adoptar store simple por dominio |
| Mecanismo de auth solo en sessionStorage | Seguridad limitada | Agregar tokens de sesion/JWT y expiracion |
| Validacion duplicada cliente-servidor | Mantenimiento doble | Centralizar reglas compartidas cuando sea posible |
