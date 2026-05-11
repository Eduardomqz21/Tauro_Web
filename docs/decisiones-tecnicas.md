# Decisiones Tecnicas

## 1. Objetivo
Registrar decisiones de arquitectura y operacion observables en el codigo actual, junto con su razon y trade-off.

Relacion documental:

- Indice maestro: [indice-maestro.md](indice-maestro.md)
- Matriz de trazabilidad: [matriz-trazabilidad.md](matriz-trazabilidad.md)
- Convenciones y glosario: [glosario-y-convenciones.md](glosario-y-convenciones.md)

## 2. Catalogo de decisiones actuales

| ID | Decision | Estado |
|---|---|---|
| DT-001 | Arquitectura monolitica cliente-servidor (frontend estatico + backend Express) | Adoptada |
| DT-002 | SQL Server como fuente principal de persistencia | Adoptada |
| DT-003 | Auditoria en archivos locales por mes | Adoptada |
| DT-004 | Control de intentos de login en memoria de proceso | Adoptada |
| DT-005 | Desactivacion temporal de triggers legacy durante pago | Adoptada |
| DT-006 | Uso de CDNs para Tailwind y SweetAlert2 | Adoptada |

## 3. Detalle por decision

### DT-001 Monolito web

- Contexto: la aplicacion integra API y frontend en un mismo proceso.
- Razon: simplicidad de despliegue y operacion local.
- Trade-off: acoplamiento entre release de frontend y backend.

### DT-002 SQL Server como sistema de registro

- Contexto: toda operacion de negocio consulta/escribe en base `Ingresos`.
- Razon: compatibilidad con sistema historico institucional.
- Trade-off: fuerte dependencia de estructura existente y vistas heredadas.

### DT-003 Auditoria en archivos

- Contexto: `auditLogger` escribe JSON lineal en `logs/audit`.
- Razon: implementacion ligera y sin dependencia adicional.
- Trade-off: consulta limitada, sin indices ni retencion avanzada.

### DT-004 Rate limit de login en memoria

- Contexto: `Map` en memoria por clave `IP::USUARIO`.
- Razon: mitigacion rapida de fuerza bruta.
- Trade-off: no persiste tras reinicio y no escala horizontalmente.

### DT-005 Gestion de triggers legacy

- Contexto: triggers viejos bloquean flujo de pagos.
- Razon: asegurar continuidad operativa sin rediseno inmediato de BD.
- Trade-off: operacion sensible si no se reactivan triggers correctamente.

### DT-006 Dependencia de CDN en frontend

- Contexto: estilos/dialogos cargados desde internet.
- Razon: acelerar entrega y reducir pipeline local.
- Trade-off: degradacion visual o funcional en redes restringidas.

## 4. Decisiones candidatas (pendientes)

| ID | Decision propuesta | Prioridad |
|---|---|---|
| DTP-001 | Centralizar una sola fuente de conexion SQL para login y API | Alta |
| DTP-002 | Migrar password de login a hash con salt | Alta |
| DTP-003 | Versionar DDL minimo y checks de precondicion de BD | Alta |
| DTP-004 | Extraer `dashboard.js` por modulos de dominio | Media |
| DTP-005 | Empaquetar assets frontend de forma local (sin CDN obligatorio) | Media |

## 5. Criterio de actualizacion

Cuando una decision cambie:

1. actualizar estado (`Adoptada`, `Deprecada`, `Reemplazada`)
2. agregar fecha y evidencia en PR/commit
3. revisar impacto en los documentos de arquitectura, API e instalacion
