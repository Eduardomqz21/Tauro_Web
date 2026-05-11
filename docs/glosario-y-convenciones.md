# Glosario y Convenciones

## 1. Objetivo
Este documento define el lenguaje comun y las reglas editoriales para toda la documentacion tecnica de Tauro_Web.

Relacion documental:

- Indice maestro: [indice-maestro.md](indice-maestro.md)
- Matriz de trazabilidad: [matriz-trazabilidad.md](matriz-trazabilidad.md)
- Decisiones tecnicas: [decisiones-tecnicas.md](decisiones-tecnicas.md)

## 2. Convenciones de redaccion

| Regla | Descripcion |
|---|---|
| Idioma | Espanol tecnico, frases directas y accionables |
| Terminologia | Se usan nombres reales de modulos, endpoints y tablas |
| Timebox verbal | Presente para comportamiento actual; futuro para recomendaciones |
| Estructura | Secciones numeradas (`## 1`, `## 2`, etc.) |
| Evidencia | Cada afirmacion tecnica debe mapear a codigo existente |

## 3. Convenciones de formatos

| Elemento | Convencion |
|---|---|
| Endpoints | `METHOD /ruta` |
| Variables de entorno | `NOMBRE_VARIABLE` |
| Claves JSON | `camelCase` (como en respuesta real) |
| Tablas SQL | `dbo.Tabla` cuando aplica |
| Monto moneda | Formato MXN en ejemplos de interfaz |

## 4. Convenciones de seccion

Todo documento funcional debe priorizar, en este orden:

1. Contexto y alcance.
2. Tabla(s) de parametros o entidades.
3. Flujo en Mermaid (si aplica).
4. Ejemplos de uso.
5. Riesgos, limites o mejoras.

## 5. Glosario comun

| Termino | Definicion |
|---|---|
| Contribuyente | Persona fisica o moral registrada en padron |
| Adeudo | Cargo pendiente asociado a cuenta/licencia |
| CuentaDepto | Identificador de cuenta de cobro (relacionado a licencia) |
| Recibo | Folio generado al registrar un pago |
| Trigger legacy | Trigger SQL heredado con comportamiento incompatible |
| Auditoria | Registro de eventos de operacion en archivos log |
| Modulo | Seccion funcional del dashboard (Busqueda, Alta, Pagos, Historial) |
| Recaudadora | Clave operativa de cobro en registro de pagos |

## 6. Criterios de trazabilidad

| Tipo de afirmacion | Evidencia minima requerida |
|---|---|
| Ruta API | Presencia en archivo de rutas/controlador |
| Campo de payload | Uso en frontend o controlador |
| Tabla/vista SQL | Query explicita en codigo |
| Flujo UX | Evento DOM + llamada API correspondiente |

## 7. Alcance de recomendaciones

Las secciones de recomendaciones deben:

- distinguir claramente estado actual vs propuesta
- evitar suposiciones no sustentadas por codigo
- indicar impacto tecnico de adoptar el cambio
