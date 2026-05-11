# Indice Maestro de Documentacion

## 1. Proposito
Este indice centraliza la navegacion de la documentacion tecnica de Tauro_Web por:

- rol del lector
- objetivo de trabajo
- ruta de lectura recomendada

## 2. Mapa rapido de documentos

| Documento | Alcance |
|---|---|
| [arquitectura.md](arquitectura.md) | Vista de alto nivel, stack, componentes, flujo de datos |
| [base-de-datos.md](base-de-datos.md) | Conexion SQL, tablas/vistas usadas, flujo transaccional |
| [frontend.md](frontend.md) | Estructura UI, componentes, estilos y UX |
| [javascript-logic.md](javascript-logic.md) | Estado cliente, eventos y logica de negocio JS |
| [api-endpoints.md](api-endpoints.md) | Catalogo de rutas, metodos, payloads y respuestas |
| [instalacion.md](instalacion.md) | Setup local, variables, verificacion y troubleshooting |
| [glosario-y-convenciones.md](glosario-y-convenciones.md) | Estandares de redaccion y terminos comunes |
| [decisiones-tecnicas.md](decisiones-tecnicas.md) | ADR liviano de decisiones actuales y candidatas |
| [matriz-trazabilidad.md](matriz-trazabilidad.md) | Trazabilidad requisito -> documento -> codigo |

## 3. Navegacion por rol

### 3.1 Backend Developer

Ruta recomendada:

1. [arquitectura.md](arquitectura.md#L38)
2. [api-endpoints.md](api-endpoints.md#L100)
3. [base-de-datos.md](base-de-datos.md#L66)
4. [matriz-trazabilidad.md](matriz-trazabilidad.md#L15)

### 3.2 Frontend Developer

Ruta recomendada:

1. [frontend.md](frontend.md#L30)
2. [javascript-logic.md](javascript-logic.md#L86)
3. [api-endpoints.md](api-endpoints.md#L100)
4. [matriz-trazabilidad.md](matriz-trazabilidad.md#L15)

### 3.3 QA / Testing

Ruta recomendada:

1. [instalacion.md](instalacion.md#L99)
2. [api-endpoints.md](api-endpoints.md#L277)
3. [javascript-logic.md](javascript-logic.md#L192)
4. [matriz-trazabilidad.md](matriz-trazabilidad.md#L15)

### 3.4 Operaciones / Soporte

Ruta recomendada:

1. [instalacion.md](instalacion.md#L48)
2. [base-de-datos.md](base-de-datos.md#L209)
3. [arquitectura.md](arquitectura.md#L174)
4. [decisiones-tecnicas.md](decisiones-tecnicas.md#L20)

### 3.5 Lider Tecnico / Arquitectura

Ruta recomendada:

1. [arquitectura.md](arquitectura.md#L53)
2. [decisiones-tecnicas.md](decisiones-tecnicas.md#L20)
3. [matriz-trazabilidad.md](matriz-trazabilidad.md#L15)
4. [base-de-datos.md](base-de-datos.md#L268)

## 4. Navegacion por objetivo

| Objetivo | Documento recomendado |
|---|---|
| Entender como arranca el sistema | [arquitectura.md](arquitectura.md#L183), [instalacion.md](instalacion.md#L81) |
| Ver todos los endpoints disponibles | [api-endpoints.md](api-endpoints.md#L32) |
| Revisar flujo de pago completo | [arquitectura.md](arquitectura.md#L106), [base-de-datos.md](base-de-datos.md#L182), [javascript-logic.md](javascript-logic.md#L125) |
| Confirmar variables de entorno | [base-de-datos.md](base-de-datos.md#L41), [instalacion.md](instalacion.md#L48) |
| Auditar cobertura documental | [matriz-trazabilidad.md](matriz-trazabilidad.md#L15) |
| Revisar vocabulario y convenciones | [glosario-y-convenciones.md](glosario-y-convenciones.md#L12) |

## 5. Ruta de lectura acelerada (30 minutos)

1. [arquitectura.md](arquitectura.md#L8)
2. [api-endpoints.md](api-endpoints.md#L100)
3. [base-de-datos.md](base-de-datos.md#L66)
4. [frontend.md](frontend.md#L71)
5. [matriz-trazabilidad.md](matriz-trazabilidad.md#L15)

## 6. Mapa de dependencias documentales

```mermaid
flowchart TD
  A[indice-maestro.md] --> B[arquitectura.md]
  A --> C[base-de-datos.md]
  A --> D[frontend.md]
  A --> E[javascript-logic.md]
  A --> F[api-endpoints.md]
  A --> G[instalacion.md]
  A --> H[glosario-y-convenciones.md]
  A --> I[decisiones-tecnicas.md]
  A --> J[matriz-trazabilidad.md]

  B --> J
  C --> J
  D --> J
  E --> J
  F --> J
  G --> J
  H --> J
  I --> J
```

## 7. Politica de mantenimiento

Actualizar este indice cuando:

1. Se cree un documento nuevo en `docs/`.
2. Cambie el alcance de un documento existente.
3. Se agreguen o eliminen rutas API relevantes.
4. Se ajuste la estrategia de despliegue o arquitectura.
