# Matriz de Trazabilidad

Relacion documental:

- Indice maestro: [indice-maestro.md](indice-maestro.md)
- Convenciones y glosario: [glosario-y-convenciones.md](glosario-y-convenciones.md)
- Decisiones tecnicas: [decisiones-tecnicas.md](decisiones-tecnicas.md)

## 1. Objetivo
Vincular requerimientos de documentacion con:

- cobertura documental por archivo/seccion
- evidencia tecnica en el codigo fuente
- estado de cobertura y observaciones

## 2. Matriz requisito -> documentacion -> codigo

| ID | Requisito original | Cobertura documental principal | Evidencia en codigo | Estado | Observaciones |
|---|---|---|---|---|---|
| RT-001 | Arquitectura general, stack y flujo de datos | [docs/arquitectura.md#L8](arquitectura.md#L8), [docs/arquitectura.md#L25](arquitectura.md#L25), [docs/arquitectura.md#L53](arquitectura.md#L53) | [server.js#L99](../server.js#L99), [server.js#L117](../server.js#L117), [src/routes/contribuyentes.routes.js#L14](../src/routes/contribuyentes.routes.js#L14) | Completo | Incluye diagrama Mermaid de flujo general y secuencia de pagos. |
| RT-002 | Base de datos: tablas/vistas, modelos y conexion + env vars | [docs/base-de-datos.md#L15](base-de-datos.md#L15), [docs/base-de-datos.md#L41](base-de-datos.md#L41), [docs/base-de-datos.md#L66](base-de-datos.md#L66) | [src/config/database.js#L1](../src/config/database.js#L1), [src/controllers/contribuyentes.controller.js#L486](../src/controllers/contribuyentes.controller.js#L486), [server.js#L70](../server.js#L70) | Completo | Esquema inferido desde queries (no desde migraciones DDL versionadas). |
| RT-003 | Frontend: estructura HTML, componentes y CSS/frameworks | [docs/frontend.md#L30](frontend.md#L30), [docs/frontend.md#L71](frontend.md#L71), [docs/frontend.md#L112](frontend.md#L112) | [public/index.html#L1](../public/index.html#L1), [public/dashboard.html#L1](../public/dashboard.html#L1), [public/styles.css#L1](../public/styles.css#L1) | Completo | Incluye stack visual, layout responsive y dependencias CDN. |
| RT-004 | JavaScript client logic: funciones clave, estado, eventos, negocio | [docs/javascript-logic.md#L19](javascript-logic.md#L19), [docs/javascript-logic.md#L86](javascript-logic.md#L86), [docs/javascript-logic.md#L192](javascript-logic.md#L192) | [public/app.js#L2](../public/app.js#L2), [public/dashboard.js#L706](../public/dashboard.js#L706), [public/dashboard.js#L883](../public/dashboard.js#L883) | Completo | Incluye flujo de pago, historial, auditoria y manejo de errores de parseo. |
| RT-005 | API endpoints: rutas, metodos y formato de respuesta | [docs/api-endpoints.md#L32](api-endpoints.md#L32), [docs/api-endpoints.md#L100](api-endpoints.md#L100), [docs/api-endpoints.md#L233](api-endpoints.md#L233) | [src/routes/contribuyentes.routes.js#L14](../src/routes/contribuyentes.routes.js#L14), [src/routes/db.routes.js#L5](../src/routes/db.routes.js#L5), [src/routes/audit.routes.js#L5](../src/routes/audit.routes.js#L5) | Completo | Incluye ejemplos curl/fetch, errores HTTP y diagrama de ruteo. |
| RT-006 | Instalacion local: dependencias y scripts de inicio | [docs/instalacion.md#L11](instalacion.md#L11), [docs/instalacion.md#L48](instalacion.md#L48), [docs/instalacion.md#L81](instalacion.md#L81) | [package.json#L1](../package.json#L1), [README.md#L1](../README.md#L1), [scripts/seed_test_personas.js#L1](../scripts/seed_test_personas.js#L1) | Completo | Incluye verificaciones post-arranque y troubleshooting. |
| RT-007 | Uso de tablas, bloques de codigo y Mermaid | [docs/arquitectura.md#L53](arquitectura.md#L53), [docs/base-de-datos.md#L182](base-de-datos.md#L182), [docs/instalacion.md#L157](instalacion.md#L157) | N/A (estandar documental) | Completo | Estandar aplicado de forma uniforme en los documentos principales. |

## 3. Matriz de endpoints -> controlador -> documento

| Endpoint | Ruta registrada | Controlador | Documento de referencia |
|---|---|---|---|
| `POST /login` | [server.js#L117](../server.js#L117) | Handler inline en `server.js` | [docs/api-endpoints.md#L36](api-endpoints.md#L36) |
| `GET /api/health` | [src/routes/health.routes.js#L5](../src/routes/health.routes.js#L5) | [src/controllers/health.controller.js#L1](../src/controllers/health.controller.js#L1) | [docs/api-endpoints.md#L70](api-endpoints.md#L70) |
| `GET /api/db/test-db` | [src/routes/db.routes.js#L5](../src/routes/db.routes.js#L5) | [src/controllers/db.controller.js#L3](../src/controllers/db.controller.js#L3) | [docs/api-endpoints.md#L74](api-endpoints.md#L74) |
| `POST /api/db/repair` | [src/routes/db.routes.js#L6](../src/routes/db.routes.js#L6) | [src/controllers/db.controller.js#L12](../src/controllers/db.controller.js#L12) | [docs/api-endpoints.md#L84](api-endpoints.md#L84) |
| `GET /api/contribuyentes` | [src/routes/contribuyentes.routes.js#L14](../src/routes/contribuyentes.routes.js#L14) | [src/controllers/contribuyentes.controller.js#L239](../src/controllers/contribuyentes.controller.js#L239) | [docs/api-endpoints.md#L104](api-endpoints.md#L104) |
| `POST /api/contribuyentes` | [src/routes/contribuyentes.routes.js#L15](../src/routes/contribuyentes.routes.js#L15) | [src/controllers/contribuyentes.controller.js#L307](../src/controllers/contribuyentes.controller.js#L307) | [docs/api-endpoints.md#L126](api-endpoints.md#L126) |
| `GET /api/contribuyentes/adeudos/buscar` | [src/routes/contribuyentes.routes.js#L17](../src/routes/contribuyentes.routes.js#L17) | [src/controllers/contribuyentes.controller.js#L272](../src/controllers/contribuyentes.controller.js#L272) | [docs/api-endpoints.md#L155](api-endpoints.md#L155) |
| `GET /api/contribuyentes/:id/adeudos` | [src/routes/contribuyentes.routes.js#L18](../src/routes/contribuyentes.routes.js#L18) | [src/controllers/contribuyentes.controller.js#L429](../src/controllers/contribuyentes.controller.js#L429) | [docs/api-endpoints.md#L164](api-endpoints.md#L164) |
| `POST /api/contribuyentes/:id/pagos` | [src/routes/contribuyentes.routes.js#L20](../src/routes/contribuyentes.routes.js#L20) | [src/controllers/contribuyentes.controller.js#L486](../src/controllers/contribuyentes.controller.js#L486) | [docs/api-endpoints.md#L188](api-endpoints.md#L188) |
| `GET /api/contribuyentes/historial-pagos` | [src/routes/contribuyentes.routes.js#L16](../src/routes/contribuyentes.routes.js#L16) | [src/controllers/contribuyentes.controller.js#L683](../src/controllers/contribuyentes.controller.js#L683) | [docs/api-endpoints.md#L218](api-endpoints.md#L218) |
| `GET /api/auditoria` | [src/routes/audit.routes.js#L5](../src/routes/audit.routes.js#L5) | [src/controllers/audit.controller.js#L26](../src/controllers/audit.controller.js#L26) | [docs/api-endpoints.md#L252](api-endpoints.md#L252) |
| `POST /api/auditoria` | [src/routes/audit.routes.js#L6](../src/routes/audit.routes.js#L6) | [src/controllers/audit.controller.js#L7](../src/controllers/audit.controller.js#L7) | [docs/api-endpoints.md#L237](api-endpoints.md#L237) |

## 4. Cobertura global

```mermaid
pie title Estado de cobertura documental
  "Completo" : 7
  "Parcial" : 0
  "Pendiente" : 0
```

## 5. Criterio de mantenimiento

Actualizar esta matriz cuando ocurra cualquiera de los siguientes cambios:

1. Se agrega, elimina o renombra endpoint.
2. Cambia el flujo principal de pagos o autenticacion.
3. Se modifica la estructura de datos en tablas/vistas clave.
4. Se agrega un nuevo documento tecnico a la carpeta docs.
