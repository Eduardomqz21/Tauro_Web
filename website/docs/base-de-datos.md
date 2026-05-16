# Base de datos

## 0. Referencias transversales

- Convenciones y terminos comunes: [glosario-y-convenciones.md](glosario-y-convenciones.md)
- Registro de decisiones tecnicas: [decisiones-tecnicas.md](decisiones-tecnicas.md)
- Matriz de trazabilidad: [matriz-trazabilidad.md](matriz-trazabilidad.md)

## 1. Contexto
La aplicacion usa SQL Server como persistencia principal, con consultas orientadas a la base `Ingresos`.

Adicionalmente existe una bitacora local en archivos para auditoria en:

- `logs/audit/auditoria-YYYY-MM-DD.log`

## 2. Conexion y configuracion

### 2.1 Fuente principal de conexion

Archivo: `src/config/database.js`

```js
const dbConfig = {
	user: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	server: process.env.DB_SERVER,
	database: process.env.DB_DATABASE,
	port: parseInt(process.env.DB_PORT) || 1433,
	options: {
		encrypt: true,
		trustServerCertificate: process.env.NODE_ENV !== 'production',
	},
};
```

### 2.2 Conexion adicional en login

Archivo: `server.js`

`/login` usa una configuracion propia (`dbConfig` local), separada de `src/config/database.js`.

## 3. Variables de entorno requeridas

| Variable | Requerida | Ejemplo | Uso |
|---|---|---|---|
| `DB_USER` | Si | `sa` | Usuario SQL Server |
| `DB_PASSWORD` | Si | `***` | Password SQL Server |
| `DB_SERVER` | Si | `localhost` | Host/instancia SQL |
| `DB_DATABASE` | Si | `Ingresos` | Base objetivo |
| `DB_PORT` | No | `1433` | Puerto SQL |
| `DB_ENCRYPT` | No | `false` | Cifrado en `server.js` |
| `DB_TRUST_SERVER_CERTIFICATE` | No | `true` | Certificado SQL en `server.js` |
| `NODE_ENV` | No | `production` | Afecta `trustServerCertificate` en `database.js` |

Ejemplo de `.env`:

```env
DB_USER=tu_usuario
DB_PASSWORD=tu_contrasena
DB_SERVER=tu_servidor
DB_DATABASE=Ingresos
DB_PORT=1433
DB_ENCRYPT=false
DB_TRUST_SERVER_CERTIFICATE=true
```

## 4. Esquema funcional (tablas y vistas usadas)

Nota: la aplicacion no incluye DDL completo. El siguiente esquema esta inferido desde consultas reales del codigo.

### 4.1 Tabla `Usuarios`

Usada en `POST /login` para autenticar por usuario/password.

| Columna observada | Tipo aproximado | Uso |
|---|---|---|
| `NombreUsuario` | varchar | Comparacion exacta (`RTRIM`) |
| `Password` | varchar | Comparacion exacta (`RTRIM`) |

### 4.2 Tabla `PadronContribuyentes`

Entidad principal de contribuyentes.

| Columna observada | Uso |
|---|---|
| `IdContribuyente` | Identificador principal |
| `RFC` | Busqueda y alta |
| `NombreCompleto`, `Nombre`, `ApellidoPaterno`, `ApellidoMaterno` | Identificacion |
| `PersonaMoral`, `Sexo`, `RegimenFiscal` | Perfil fiscal/persona |
| `Domicilio`, `Exterior`, `Interior`, `Colonia`, `Cruce1`, `Cruce2` | Domicilio |
| `CP`, `Ciudad`, `Municipio`, `Estado`, `Pais` | Geografia |
| `Email`, `TelefonoCasa`, `TelefonoTrabajo` | Contacto |
| `FechaAlta`, `FechaModificacion`, `ClaveUsuario`, `IdSistema` | Auditoria de registro |

Operaciones en codigo:

- busqueda por RFC/nombre
- alta dinamica segun columnas existentes
- consulta de datos para generar pago

### 4.3 Tabla `Licencias`

Relaciona contribuyente con cuenta/licencia (`NumeroLicencia`).

| Columna observada | Uso |
|---|---|
| `NumeroLicencia` | CuentaDepto para adeudos/pagos |
| `IdContribuyente` | Relacion con padron |
| `NombreNegocio`, `FolioLicencia`, etc. | Usados en script de seed |

### 4.4 Tabla `Adeudos`

Representa adeudos por cuenta/licencia.

| Columna observada | Uso |
|---|---|
| `CuentaDepto` | Relacion con licencia |
| `Concepto`, `Descripcion` | Detalle de adeudo |
| `Referencia` | Match al pagar |
| `FechaVence` | Match al pagar |
| `Importe`, `ImporteRecargo` | Calculo total |
| `Estado` | `A` (activo) / `P` (pagado) |

### 4.5 Tabla `Pagos`

Registra pagos aplicados por adeudo.

| Columna observada | Uso |
|---|---|
| `CuentaDepto`, `Referencia`, `Concepto` | Identifica pago |
| `Estado` | `P` al registrar |
| `Recibo` | Folio de recibo |
| `Departamento`, `Caja`, `Recaudadora`, `ClaveUsuario` | Operacion de cobro |
| `FechaVence`, `FechaPago` | Fechas de control |
| `Descripcion`, `Importe` | Monto y descripcion |
| `EstadoAnterior`, `Calculado`, `Cargo` | Campos complementarios |

### 4.6 Tabla `PagosSinCuenta`

Registro auxiliar para encabezado de recibo antes/durante el pago.

| Columna observada | Uso |
|---|---|
| `Recibo` | Folio |
| `Nombre`, `Direccion`, `Exterior`, `Interior`, `Colonia`, `RFC` | Datos impresos |
| `CuentaDepto`, `Departamento`, `Caja` | Contexto de cobro |
| `Fecha`, `FechaHora` | Marca temporal |

### 4.7 Tabla `Departamentos`

Catalogo usado en historial para descripcion de departamento.

| Columna observada | Uso |
|---|---|
| `Departamento` | Clave |
| `Descripcion` | Etiqueta legible |

### 4.8 Vista `uvw_AdeudosPadronYLicencias`

Fuente principal para consulta de adeudos activos.

| Columna observada | Uso |
|---|---|
| `CuentaDepto` | Join con licencias |
| `Concepto`, `Descripcion`, `Referencia` | Detalle |
| `Importe`, `ImporteRecargo` | Monto base y recargos |
| `FechaVence` | Orden y pago |
| `Estado` | Filtro `A` |

### 4.9 Vista `uvw_pagosrealizados`

Fuente principal para historial de pagos.

| Columna observada | Uso |
|---|---|
| `Recibo`, `CuentaDepto`, `Nombre` | Identificacion |
| `Departamento`, `Concepto`, `Descripcion` | Clasificacion |
| `ClaveUsuario`, `Caja` | Operador |
| `Importe` | Monto |
| `FechaVence`, `FechaPago` | Fechas |
| `Estado` | Estado del pago |

## 5. Flujo transaccional de pago

El endpoint `POST /api/contribuyentes/:id/pagos` ejecuta una transaccion SQL para mantener consistencia.

```mermaid
flowchart TD
	A[Inicio pago] --> B[Validar payload]
	B --> C[Desactivar triggers legacy]
	C --> D[BEGIN TRANSACTION]
	D --> E[Insert PagosSinCuenta]
	E --> F[Loop adeudos]
	F --> G[UPDATE Adeudos Estado=P]
	G --> H[INSERT Pagos]
	H --> I{Mas adeudos?}
	I -->|Si| F
	I -->|No| J[COMMIT]
	J --> K[Reactivar triggers]
	K --> L[Respuesta success]

	G --> M[Error]
	H --> M
	E --> M
	M --> N[ROLLBACK]
	N --> O[Reactivar triggers]
	O --> P[Respuesta error]
```

## 6. Triggers legacy y reparacion

Se detecto incompatibilidad en triggers antiguos de estas tablas:

- `dbo.PagosSinCuenta`
- `dbo.Adeudos`
- `dbo.Pagos`

Estrategias implementadas:

1. En pago transaccional: desactivar triggers solo durante la operacion y reactivar al final.
2. Endpoint de reparacion (`POST /api/db/repair`): desactiva triggers de forma administrativa para ese entorno.

## 7. Consultas relevantes (ejemplos)

### 7.1 Buscar contribuyentes

```sql
SELECT IdContribuyente, RFC, NombreCompleto
FROM Ingresos.dbo.PadronContribuyentes
WHERE RFC = @term OR NombreCompleto LIKE @likeTerm;
```

### 7.2 Consultar adeudos por contribuyente

```sql
SELECT c.IdContribuyente, l.NumeroLicencia AS CuentaDepto, a.Concepto, a.Referencia,
			 a.Importe AS ImporteBase, ISNULL(a.ImporteRecargo,0) AS Recargos
FROM Ingresos.dbo.PadronContribuyentes c
JOIN Ingresos.dbo.Licencias l ON c.IdContribuyente = l.IdContribuyente
JOIN Ingresos.dbo.uvw_AdeudosPadronYLicencias a ON l.NumeroLicencia = a.CuentaDepto
WHERE a.Estado = 'A' AND c.IdContribuyente = @idContribuyente;
```

### 7.3 Historial de pagos

```sql
SELECT TOP (@limit) p.Recibo, p.CuentaDepto, p.Nombre, p.Importe, p.FechaPago, p.Estado
FROM Ingresos.dbo.uvw_pagosrealizados p
ORDER BY p.FechaPago DESC;
```

## 8. Auditoria en archivos

Implementada en `src/utils/auditLogger.js`.

### 8.1 Formato de linea

Cada linea en el archivo es JSON independiente:

```json
{"fecha":"2026-05-10","hora":"14:08:33","movimiento":"registro_pago","usuario":"ADMIN01"}
```

### 8.2 Politica de limpieza

- Se conserva solo el mes actual.
- Archivos de meses anteriores se eliminan al inicializar/leer/escribir.

## 9. Riesgos tecnicos detectados

| Riesgo | Impacto | Recomendacion |
|---|---|---|
| Config de conexion duplicada (`server.js` vs `database.js`) | Inconsistencias entre login y API | Unificar fuente de conexion |
| Password en texto plano para login | Riesgo de seguridad | Migrar a hash + salt |
| Dependencia de vistas SQL preexistentes | Fallas en instalaciones nuevas | Versionar DDL minimo requerido |
| Trigger management manual | Riesgo operativo | Corregir o retirar triggers legacy en BD fuente |

## 10. Comandos utiles para inspeccion

```bash
node scripts/inspect_columns.js
node scripts/inspect_history_view_columns.js
node src/testConnection.js
```
