---
description: "Usar cuando necesites implementar requisitos desde un CSV (ej. docs/clickup_import.csv), alineando con docs/plan.md y cerrando con checklist de cumplimiento."
name: "CSV Requirements Implementer"
argument-hint: "Ruta CSV y contexto (ej: docs/clickup_import.csv para backend)"
agent: "agent"
---
Ejecuta el flujo de implementación basado en CSV definido por la skill [csv-requirements-implementer](../skills/csv-requirements-implementer/SKILL.md).

Entrada del usuario: ${input}

Instrucciones:
1. Lee la ruta CSV indicada por el usuario. Si no la indica, intenta `docs/clickup_import.csv` y reporta si no existe.
2. Organiza requerimientos atómicos con prioridad, dependencias, riesgos y supuestos.
3. Lee `docs/plan.md`; si delega en otro plan (por ejemplo `docs/solana_plan.md`), alinea contra ese plan también.
4. Genera plan por fases con archivos objetivo y estrategia de validación.
5. Implementa cambios en código por slices de bajo riesgo.
6. Ejecuta validaciones viables (build/lint/tests/checks focalizados).
7. Cierra siempre con checklist final de cumplimiento por requerimiento, usando solo: `Cumplido`, `Parcial`, `No cumplido`, `Bloqueado`, con evidencia mínima por ítem.

Formato de salida obligatorio:
- A. Requisitos organizados
- B. Plan
- C. Implementación ejecutada
- D. Checklist final de cumplimiento
