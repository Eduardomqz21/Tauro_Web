# API Endpoints

## 0. Referencias transversales

- Convenciones y terminos comunes: [glosario-y-convenciones.md](glosario-y-convenciones.md)
- Registro de decisiones tecnicas: [decisiones-tecnicas.md](decisiones-tecnicas.md)
- Matriz de trazabilidad: [matriz-trazabilidad.md](matriz-trazabilidad.md)

## 1. Convenciones generales

- Base URL local: `http://localhost:3000`
- Respuestas: JSON para rutas API
- Excepcion: `GET /api/health` responde texto plano (`API running`)

### 1.1 Estructura comun de respuesta JSON

| Campo | Tipo | Significado |
|---|---|---|
| `success` | boolean | Resultado de la operacion |
| `message` | string | Mensaje de negocio/error |
| `data` | object/array | Payload principal |
| `total` | number | Conteo de registros (cuando aplica) |

## 2. Seguridad y headers

Headers opcionales usados por auditoria:

| Header | Uso |
|---|---|
| `x-admin-usuario` | Identidad del operador para auditoria |
| `x-audit-usuario` | Alternativa de usuario auditoria |

## 3. Endpoints de autenticacion

### 3.1 `POST /login`

Autentica contra tabla `Usuarios` y aplica control de intentos.

Body:

| Campo | Tipo | Requerido | Regla |
|---|---|---|---|
| `user` | string | Si | max 100 chars |
| `pass` | string | Si | max 200 chars |

Ejemplo:

```bash
curl -X POST http://localhost:3000/login \
	-H "Content-Type: application/json" \
	-d '{"user":"ADMIN01","pass":"1234"}'
```

Respuesta exitosa:

```json
{ "success": true }
```

Errores relevantes:

| HTTP | Escenario |
|---|---|
| `400` | Payload invalido |
| `401` | Credenciales invalidas |
| `429` | Demasiados intentos, incluye `Retry-After` |
| `500` | Error de autenticacion/DB |

## 4. Endpoints de salud y BD

### 4.1 `GET /api/health`

Respuesta: texto plano `API running`.

### 4.2 `GET /api/db/test-db`

Valida conectividad SQL.

Respuesta ejemplo:

```json
{ "success": true, "message": "Database connection successful" }
```

### 4.3 `POST /api/db/repair`

Desactiva triggers legacy en tablas de pagos/adeudos.

Respuesta ejemplo:

```json
{
	"success": true,
	"message": "La base de datos quedo compatible con el flujo de pagos de Tauro Web.",
	"steps": [
		{ "table": "PagosSinCuenta", "action": "triggers-disabled" }
	]
}
```

## 5. Endpoints de contribuyentes

Base: `/api/contribuyentes`

### 5.1 `GET /api/contribuyentes?term=...`

Busca por RFC exacto o nombre (`LIKE`).

Query params:

| Param | Tipo | Requerido |
|---|---|---|
| `term` | string | Si |

Respuesta:

```json
{
	"success": true,
	"total": 1,
	"data": [{ "IdContribuyente": 910001, "RFC": "PUNO910001AA1" }]
}
```

### 5.2 `POST /api/contribuyentes`

Alta de contribuyente con validaciones.

Body principal:

| Campo | Tipo | Requerido |
|---|---|---|
| `IdContribuyente` | number | Si |
| `RFC` | string | Si |
| `Nombre` | string | Si |
| `PersonaMoral` | 0/1 | Si |
| `ApellidoPaterno` | string | Condicional (fisica) |
| `ApellidoMaterno` | string | Condicional (fisica) |
| `Sexo` | string | Condicional (fisica) |
| `Domicilio`, `Colonia`, `CP`, `Ciudad`, `Municipio`, `Estado`, `Pais` | string | Si |

Respuesta exitosa:

```json
{
	"success": true,
	"message": "Contribuyente guardado correctamente.",
	"data": { "IdContribuyente": 910001 }
}
```

### 5.3 `GET /api/contribuyentes/adeudos/buscar?term=...`

Busca adeudos por nombre de contribuyente.

Respuesta incluye:

- `total`
- `totalAdeudo`
- `data[]`

### 5.4 `GET /api/contribuyentes/:id/adeudos`

Consulta adeudos activos por `IdContribuyente`.

Path params:

| Param | Tipo |
|---|---|
| `id` | number |

Respuesta:

```json
{
	"success": true,
	"adeudos": [],
	"totalAdeudos": 0
}
```

### 5.5 `GET /api/contribuyentes/:id/cuenta-depto`

Obtiene `cuentaDepto` principal y nombre del contribuyente.

### 5.6 `POST /api/contribuyentes/:id/pagos`

Registra pago de uno o mas adeudos dentro de transaccion.

Body:

| Campo | Tipo | Requerido |
|---|---|---|
| `adeudos` | array | Si |
| `adeudos[].cuentaDepto` | string | Si |
| `adeudos[].concepto` | string | Si |
| `adeudos[].referencia` | string | No |
| `adeudos[].fechaVence` | date/string | Si |
| `adeudos[].descripcion` | string | No |
| `adeudos[].importe` | number | Si (>0) |
| `ClaveUsuario` | string | No (default `WEB`) |
| `Referencia` | string | No |

Respuesta exitosa:

```json
{
	"success": true,
	"message": "Pago registrado correctamente.",
	"recibo": "1234567890",
	"data": { "idContribuyente": 910001, "total": 54.22, "adeudosPagados": 2 }
}
```

### 5.7 `GET /api/contribuyentes/historial-pagos`

Consulta historial con filtros opcionales.

Query params:

| Param | Tipo | Requerido |
|---|---|---|
| `idContribuyente` | number | No |
| `cuentaDepto`/`cuenta` | string | No |
| `recibo` | string | No |
| `termino`/`term` | string | No |
| `estado` | string | No |
| `fechaInicio` | date | No |
| `fechaFin` | date | No |
| `limit` | number | No (1..500, default 100) |

Regla: si todos los filtros vienen vacios, responde `400`.

## 6. Endpoints de auditoria

Base: `/api/auditoria`

### 6.1 `POST /api/auditoria`

Registra movimiento de auditoria en archivo local.

Datos esperados:

| Campo | Fuente | Requerido |
|---|---|---|
| `movimiento` | body/query | Si |
| `usuario` | body/query/header | Si |

### 6.2 `GET /api/auditoria`

Devuelve bitacora del mes actual.

Respuesta:

```json
{
	"success": true,
	"total": 10,
	"data": [
		{ "fecha": "2026-05-10", "hora": "12:40:05", "movimiento": "registro_pago", "usuario": "WEB" }
	]
}
```

## 7. Endpoints de administracion

Base: `/api/admin`

### 7.1 `GET /api/admin`

Lista usuarios para visualizacion en el modulo de administracion.

Respuesta:

```json
{
	"success": true,
	"data": [
		{ "ClaveUsuario": "ADM", "NombreUsuario": "ADMIN", "Activo": 1, "Grupo": "ADMIN", "FechaAlta": "2026-05-18" }
	]
}
```

### 7.2 `GET /api/admin/auditoria`

Devuelve la bitacora del mes actual con filtro opcional por `fechaInicio` y `fechaFin`.

Ejemplo:

```bash
GET /api/admin/auditoria?fechaInicio=2026-05-01&fechaFin=2026-05-31
```

## 8. Flujo de rutas en servidor

```mermaid
flowchart TD
	A[HTTP Request] --> B{Ruta}
	B -->|/login| C[Auth handler server.js]
	B -->|/api/contribuyentes| D[contribuyentes.routes]
	B -->|/api/db| E[db.routes]
	B -->|/api/auditoria| F[audit.routes]
	B -->|/api/health| G[health.routes]
	B -->|otra /api| H[404 JSON API]
```

## 9. Catalogo rapido de errores

| HTTP | Donde aparece | Causa comun |
|---|---|---|
| `400` | login, alta, adeudos, historial, auditoria | Validacion de entrada |
| `401` | login | Credenciales invalidas |
| `404` | cuenta-depto, rutas API no registradas | Recurso o ruta inexistente |
| `426` | middleware HTTPS | `ENFORCE_HTTPS=true` en request no TLS |
| `429` | login | Rate limit por IP+usuario |
| `500` | practicamente todos | Error interno o SQL |

## 10. Ejemplo de consumo con fetch

```js
const response = await fetch('/api/contribuyentes/historial-pagos?recibo=123&limit=1');
const data = await response.json();
if (!response.ok || !data.success) {
	throw new Error(data.message || 'Error de API');
}
```
