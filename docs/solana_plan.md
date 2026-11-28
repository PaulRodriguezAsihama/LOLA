> Documento histórico de la migración. Describe componentes del proyecto anterior y decisiones de esa etapa. Para iniciar el fork actual, consulta el [README](../README.md).

## Plan: Migración de CattleToken a Solana

TL;DR: El repo actual no se trata como un proyecto nuevo. Se toma su arquitectura de tres capas como base, se conserva la lógica de negocio y la estructura de datos, y se reescribe únicamente la capa on-chain para Solana. La estrategia recomendada es construir primero el marco multi-proyecto y multi-campaña, con una campaña piloto como primer caso de uso, para que luego lanzar otra campaña en Solana sea una extensión natural y no una reescritura.

### 1) Arquitectura actual que sí se debe respetar

```mermaid
graph TD
    A[admin / Next.js] --> B[backend / LoopBack 4]
    B --> C[contracts / Foundry + Solidity]
    B --> D[(PostgreSQL)]
    A --> E[ethers.js / MetaMask]
    B --> F[Alchemy / EVM RPC]
    C --> G[ProjectFactory]
    C --> H[Project]
    C --> I[ProjectToken]
    C --> J[CampaignsFactory]
    C --> K[TemporalCampaign]
    C --> L[EquityCampaign]
    C --> M[Chainlink Oracle / Automation]
```

El patrón a preservar es:
- frontend para operación y seguimiento,
- backend como orquestador y fuente de verdad de negocio off-chain,
- contratos/programas como capa de ejecución on-chain,
- base de datos como espejo de estado y auditoría.

### 2) Matriz de reutilización del repo

#### Reutilizar conceptualmente
- Modelo de proyecto: un proyecto emite su propio activo.
- Ciclo de campaña: estados, inicio, fin, cierre y liquidación.
- Relación inversor ↔ inversión ↔ campaña.
- Cálculo de retornos y lógica de colateral.
- Roles y permisos de administrador, operador e inversor.

#### Adaptar
- Models de PostgreSQL.
- Controllers REST.
- Servicios de blockchain del backend.
- Flujos de UI en el frontend.
- Validación de wallet y transacciones.

#### Reescribir
- Contratos Solidity completos.
- Integración MetaMask / ethers para operaciones on-chain.
- Lógica de automatización EVM específica.
- Gestión de mints, cuentas y firmas para Solana.

### 3) Especificación funcional del MVP

El primer MVP debe cubrir un ciclo completo y cerrado dentro de una plataforma preparada para repetir el patrón:
- crear un proyecto,
- crear su token,
- abrir una campaña temporal,
- recibir inversión pública en USDT,
- registrar colateral,
- cerrar la campaña,
- liquidar retorno al inversionista.

El objetivo no es terminar con una sola campaña, sino validar el marco base para que después se puedan lanzar nuevas campañas y nuevos proyectos sin rediseñar la plataforma.

#### Reglas de negocio cerradas para el MVP
- Cada proyecto emite un solo mint propio.
- El supply es fijo por proyecto.
- La campaña es pública.
- El colateral se deposita en un vault controlado por programa.
- El retorno del caso ganadero se trata como una obligación cerrada, no como rendimiento abierto de mercado.
- Si la campaña falla, la devolución o liquidación se define por política de campaña hasta cerrar la regla definitiva.

#### Criterio de conservación del negocio original
El comportamiento original se conserva si:
- cada proyecto puede lanzar su propio token,
- cada proyecto puede tener una campaña asociada,
- el backend sigue coordinando estados,
- el frontend sigue mostrando y operando el ciclo completo.

### 4) Marco general de plataforma

La plataforma debe funcionar como un tokenizador multi-proyecto y multi-campaña. El MVP actual es solo una instancia de esa plataforma.

### 5) Arquitectura objetivo en Solana

#### 4.1 Objetos de plataforma
- Platform Registry: configuración global, autoridades, parámetros por defecto y catálogos.
- Project: entidad madre que representa un activo/proyecto independiente.
- Project Mint: mint asociado a un proyecto específico.
- Campaign: instancia operativa que recauda, registra colateral y liquida.
- Campaign Template: definición reutilizable para crear campañas del mismo tipo.
- Vault Policy: reglas de custodia para USDT y activos del proyecto.
- Metadata Policy: nombre, símbolo, imagen, descripción y atributos del proyecto.

#### 4.2 Principio de reutilización
Cada nuevo proyecto no debe requerir una nueva arquitectura, sino una nueva instancia con sus propios seeds, cuentas y configuración. Lo mismo aplica a cada campaña.

#### 4.3 Relación entre plantilla e instancia
- La plantilla define el comportamiento común.
- La instancia guarda el estado particular del proyecto o campaña.
- El backend crea, sincroniza y consulta instancias.
- El frontend muestra listas, detalle y estados de múltiples instancias.

#### 4.4 Flujo multi-proyecto
1. Se registra o configura un proyecto.
2. Se crea su mint asociado.
3. Se crea una o más campañas para ese proyecto.
4. Cada campaña opera con su propio estado, colateral y calendario.
5. Al cerrar una campaña, el proyecto puede abrir otra sin rediseñar la plataforma.

#### 4.5 Flujo multi-campaña
1. El operador selecciona un proyecto existente.
2. Crea una nueva campaña con parámetros propios.
3. Reutiliza la misma estructura de cuentas e instrucciones.
4. La campaña hereda reglas comunes, pero conserva su configuración específica.

#### 4.6 Arquitectura de datos deseada
- `platform_settings`
- `projects`
- `project_mints`
- `campaigns`
- `campaign_schedules`
- `investors`
- `vaults`
- `transactions`
- `audit_logs`

#### 4.7 Regla de diseño
La plataforma debe estar pensada para que lanzar el proyecto 2 o la campaña 3 sea una operación de configuración y no una nueva implementación.


#### 4.8 Modelo global de plataforma
- `PlatformRegistry`: mantiene parámetros globales, autoridades, versiones y defaults.
- `ProjectFactory`: crea proyectos nuevos a partir de una configuración base.
- `CampaignFactory`: crea campañas reutilizando plantillas comunes.
- `ProjectTemplate`: define campos y validaciones comunes para proyectos del mismo tipo.
- `CampaignTemplate`: define estructuras comunes de campañas temporales o de reparto.
- `PolicyRegistry`: centraliza reglas de colateral, acceso, fallo y liquidación.

#### 4.9 Separación entre global e instancia
- Lo global vive en configuración de plataforma, catálogos y plantillas.
- Lo específico vive en cada Project PDA, Mint PDA y Campaign PDA.
- La plantilla define el comportamiento; la instancia define el estado.

#### 4.11 Qué cambia por instancia
Cada nueva instancia puede variar en:
- nombre, símbolo, imagen y metadata,
- supply,
- tipo de campaña,
- fechas,
- meta mínima y meta total,
- colateral,
- política de fallo,
- estructura de retorno,
- permisos de acceso.
- El backend crea instancias; la base de datos las indexa; el frontend las lista y opera.

#### 4.10 Regla de escalabilidad
La plataforma debe permitir que un segundo proyecto use el mismo flujo, pero con distinto mint, distinta campaña, distinta metadata y distinta política operativa, sin duplicar la arquitectura.
```mermaid
graph TD
    U[Usuario / Admin] --> FE[Frontend Next.js]
    FE --> BE[Backend API Solana]
    BE --> RP[RPC / Indexing Layer]
    BE --> PM[Programa Principal: ProjectManager]
    BE --> CM[Programa de Campañas: CampaignManager]
    BE --> TM[Token-2022 / SPL Token]
    BE --> MS[Multisig / Admin Authority]

    PM --> P[Project PDA]
    PM --> M[Mint PDA del proyecto]
    PM --> MT[Metadata PDA]
    PM --> V[Vault de colateral]

    CM --> C[Campaign PDA]
    CM --> S[Schedule PDA]
    CM --> I[Investor PDA]
    CM --> CV[Vault de campaña]

    TM --> M
    TM --> MT
    P --> C
    C --> S
    C --> I
```

#### Reglas de diseño Solana
- Un proyecto equivale a un mint.
- La campaña vive como PDA y no como contrato heredado.
- Las transferencias y locks se resuelven con Token-2022 si hacen falta restricciones.
- El estado se compone con cuentas y no con herencia de contratos.
- El backend no “manda” sobre el estado on-chain; solo lo orquesta y sincroniza.

### 4.12) Especificación funcional de PlatformRegistry

Objetivo:
- centralizar configuración global de la plataforma tokenizadora,
- evitar hardcodes por proyecto o campaña,
- habilitar versionado de políticas sin romper instancias existentes.

Responsabilidades:
- registrar autoridades globales activas,
- definir configuración por defecto para nuevos proyectos,
- definir configuración por defecto para nuevas campañas,
- mantener catálogo de plantillas habilitadas,
- mantener estado de la plataforma: active, paused, maintenance,
- registrar versión de reglas para trazabilidad.

Campos globales recomendados:
- `platform_id`
- `governance_authority`
- `operations_authority`
- `treasury_authority`
- `default_token_program`
- `default_collateral_mint`
- `default_soft_cap_bps`
- `default_hard_cap_bps`
- `default_investment_mode` (public o whitelist)
- `default_fail_policy`
- `platform_state`
- `policy_version`

Operaciones funcionales:
- crear registro de plataforma,
- actualizar autoridades,
- pausar o reactivar plataforma,
- actualizar defaults globales,
- habilitar o deshabilitar plantillas,
- consultar configuración vigente.

Reglas de control:
- solo autoridad de gobernanza puede cambiar defaults críticos,
- cambios globales impactan nuevas instancias, no retroactivamente a instancias ya creadas,
- toda mutación crítica debe quedar auditada en backend.

### 4.13) Especificación funcional de PolicyRegistry

Objetivo:
- definir reglas de negocio versionadas para campañas,
- permitir políticas distintas por tipo de proyecto sin duplicar programas,
- desacoplar la política operativa del estado de cada campaña.

Políticas mínimas:
- `funding_policy`: soft cap, hard cap, ventanas de recaudación,
- `collateral_policy`: ratio mínimo, momento de depósito, condiciones de liberación,
- `fail_policy`: reembolso, liquidación parcial o reestructuración,
- `return_policy`: fijo, por hitos o por calendario,
- `access_policy`: pública o whitelist,
- `closure_policy`: quién puede cerrar y bajo qué condiciones.

Modelo de versionado:
- cada política tiene `policy_id` y `version`,
- cada campaña referencia una versión de política al crearse,
- cambios futuros crean nueva versión y no alteran campañas históricas.

Operaciones funcionales:
- crear política,
- actualizar política por versionado,
- activar o deprecar versión,
- asociar política por defecto a tipo de plantilla,
- consultar política efectiva de una campaña.

### 4.14) Diseño preliminar de cuentas Solana

Cuentas globales:
- `platform_registry_pda`
- `policy_registry_pda`
- `template_registry_pda`

Cuentas por proyecto:
- `project_pda`
- `project_mint_pda`
- `project_metadata_pda`
- `project_config_pda`

Cuentas por campaña:
- `campaign_pda`
- `campaign_policy_ref_pda`
- `campaign_schedule_pda`
- `campaign_vault_pda`
- `campaign_stats_pda`

Cuentas por inversor:
- `investor_position_pda`
- `investor_claim_pda`

Cuentas operativas:
- `transaction_log_pda` opcional para trazabilidad on-chain,
- `authority_map_pda` para roles delegados.

### 4.15) Catálogo preliminar de instrucciones

Instrucciones de plataforma:
- initialize_platform_registry
- update_platform_authorities
- update_platform_defaults
- set_platform_state
- register_template
- deprecate_template

Instrucciones de políticas:
- create_policy
- create_policy_version
- activate_policy_version
- deprecate_policy_version
- bind_policy_to_template

Instrucciones de proyecto:
- create_project
- update_project_metadata
- configure_project_token
- pause_project
- resume_project

Instrucciones de campaña:
- create_campaign
- activate_campaign
- deposit_collateral
- invest
- close_campaign
- settle_campaign
- cancel_campaign

Instrucciones de inversionista:
- claim_return
- redeem_position
- emergency_withdraw si política lo permite.

### 4.16) Dependencias para implementación

Secuencia bloqueante:
1. PlatformRegistry y PolicyRegistry.
2. TemplateRegistry y enlaces policy-template.
3. ProjectFactory y creación de proyecto.
4. CampaignFactory y ciclo de campaña.
5. Inversión, cierre, liquidación y claims.

Trabajo paralelizable:
- backend DTOs y persistencia de mapeos PDA,
- frontend de listas multi-proyecto,
- telemetría y auditoría de transacciones,
- documentación operativa y runbooks.

Criterio de salida de fase de diseño:
- todas las instrucciones tienen precondiciones y postcondiciones definidas,
- toda cuenta tiene owner lógico y autoridad de mutación definida,
- toda transición de estado tiene política asociada y validación explícita.


### 4.17) Política por defecto recomendada para campañas

Para reducir ambigüedad en el primer diseño de plataforma:
- soft cap por defecto: 75% del objetivo,
- hard cap por defecto: 100% del objetivo,
- modo de inversión por defecto: público,
- política de fallo por defecto: configurable por campaña, con recomendación de reembolso si queda por debajo de soft cap,
- política de ejecución parcial: permitida entre soft cap y hard cap con ajuste de escala del proyecto.

Traducción funcional:
- si recaudación < soft cap: campaña en estado fail o cancel y se aplica política de devolución o liquidación definida,
- si soft cap <= recaudación < hard cap: campaña puede continuar como partial-success,
- si recaudación >= hard cap: campaña en estado success.

### 5) Roadmap de implementación

#### Fase 1: Congelar marco general y alcance del piloto
1. Confirmar el modelo de plataforma multi-proyecto y multi-campaña.
2. Definir qué elementos son globales de plataforma y qué elementos pertenecen a cada proyecto o campaña.
3. Definir primero el marco tokenizador reusable (registry + templates + factories + policies).
4. Definir el MVP piloto como una instancia de esa plataforma: proyecto + mint + campaña temporal + inversión + cierre + liquidación.
5. Definir supply, metadata, lockups y política de fallo.
6. Confirmar si el retorno se calcula fijo o por hitos.
7. Definir si la inversión será pública sin whitelist o con control opcional.

#### Fase 2: Diseño técnico Solana
1. Diseñar PDAs, seeds y autoridades.
2. Definir cuentas para proyecto, campaña, inversionista, schedule y vault.
3. Definir instrucciones del programa: crear proyecto, crear campaña, invertir, depositar colateral, cerrar, liquidar.
4. Elegir estrategia de metadata y restricciones de token.

#### Fase 3: Backend de orquestación
1. Reemplazar la capa EVM por cliente Solana.
2. Implementar firma con keypair o multisig.
3. Añadir confirmación de transacciones y manejo de errores.
4. Crear indexación para sincronizar cuentas, firmas y estados con PostgreSQL.

#### Fase 4: Frontend Solana
1. Reemplazar MetaMask por wallet adapter.
2. Reescribir la capa de interacción blockchain.
3. Mantener layouts, navegación y flujo general.
4. Ajustar los diálogos de depósito, inversión y seguimiento de campaña.

#### Fase 5: Validación
1. Probar creación de proyecto y mint en testnet.
2. Probar campaña temporal de punta a punta.
3. Verificar sincronización backend-DB.
4. Validar firma, wallet y UX en frontend.
5. Pasar a mainnet solo cuando el flujo sea consistente.

### 5.1) Matriz ejecutable por etapa

#### Etapa A: Clasificación oficial del fork (planificación)
Objetivo: congelar qué se reutiliza, qué se adapta y qué se reescribe antes de diseñar detalles técnicos.

Entregables:
- lista de módulos por categoría,
- criterio de por qué cae en cada categoría,
- impacto estimado en tiempo y riesgo.

Resultado esperado:
- no iniciar trabajo técnico sin clasificación aprobada,
- evitar reescritura innecesaria en backend y frontend.

#### Etapa B: Traducción técnica de la clasificación (diseño)
Objetivo: convertir la clasificación en decisiones de arquitectura Solana.

Entregables:
- mapeo de módulos EVM hacia módulos Solana,
- diseño de cuentas e instrucciones para la parte reescrita,
- contratos de API y sincronización para las partes adaptadas.

Resultado esperado:
- cada módulo tiene ruta clara: reutilizar, adaptar o reescribir,
- el equipo puede implementar sin ambigüedad.

#### Etapa C: Implementación por lotes
Objetivo: ejecutar el trabajo según la clasificación aprobada.

Lote 1:
- marco reusable de plataforma,
- registro global, plantillas, fábricas y políticas.

Lote 2:
- capa on-chain reescrita en Solana.

Lote 3:
- backend adaptado a Solana manteniendo la arquitectura LoopBack.

Lote 4:
- frontend adaptado con wallet adapter y flujos de firma.

Resultado esperado:
- la campaña piloto se implementa como instancia del marco general,
- la siguiente campaña se lanza por configuración, no por rediseño.

#### Etapa D: Verificación de clasificación
Objetivo: comprobar que se respetó la matriz durante la ejecución.

Checklist:
- lo marcado como reutilizable no fue reescrito sin justificación,
- lo marcado como adaptable conserva contratos de API y flujo de negocio,
- lo marcado como reescribir quedó aislado en capa on-chain y web3.

Resultado esperado:
- trazabilidad total entre plan y ejecución,
- reducción de desvíos de alcance.


### 5.2) Hitos y criterios de salida

Hito 1: marco de plataforma aprobado
- salida: PlatformRegistry, PolicyRegistry y TemplateRegistry definidos a nivel funcional,
- salida: políticas por defecto validadas para soft cap, fallo y acceso.

Hito 2: diseño técnico on-chain aprobado
- salida: PDAs, seeds e instrucciones con pre y postcondiciones,
- salida: matriz de permisos por instrucción y estado.

Hito 3: backend listo para integración
- salida: contrato de API para operaciones multi-proyecto,
- salida: estrategia de indexación y sincronización definida.

Hito 4: frontend listo para operación multi-instancia
- salida: navegación por múltiples proyectos y campañas,
- salida: flujo de inversión y seguimiento desacoplado de EVM.

Hito 5: piloto de campaña validado
- salida: proyecto + mint + campaña temporal ejecutados de punta a punta en testnet,
- salida: checklist de lanzamiento de segunda campaña sin rediseño.


### 6) Arquitectura de solución por componente

#### Backend
- Mantener LoopBack 4 como capa principal.
- Conservar JWT, roles y autorización.
- Sustituir servicios EVM por servicios Solana.
- Mantener PostgreSQL como espejo de estado.

#### Frontend
- Mantener Next.js, MUI y el layout existente.
- Sustituir solo la capa web3.
- No rehacer la app completa si el flujo actual sirve.

#### On-chain
- Reescribir completamente en Anchor.
- Implementar Token-2022 si se necesitan restricciones.
- Definir vaults y cuentas derivadas para colateral y distribución.

### 6.1) Matriz de permisos por rol e instrucción

Roles operativos de plataforma:
- Governance: define políticas globales y autoridades.
- Operations: crea proyectos/campañas y opera ciclo de vida.
- Treasury: gestiona movimientos de colateral y liquidación autorizada.
- Investor: invierte, consulta y reclama retornos.
- Auditor: rol de lectura y verificación.

Permisos de instrucciones globales:
- initialize_platform_registry: Governance.
- update_platform_authorities: Governance.
- update_platform_defaults: Governance.
- set_platform_state: Governance.
- register_template: Governance u Operations delegado.
- deprecate_template: Governance.

Permisos de políticas:
- create_policy: Governance.
- create_policy_version: Governance.
- activate_policy_version: Governance.
- deprecate_policy_version: Governance.
- bind_policy_to_template: Governance.

Permisos de proyecto:
- create_project: Operations.
- update_project_metadata: Operations.
- configure_project_token: Operations con validación de Governance si afecta supply/autoridad.
- pause_project: Operations o Governance.
- resume_project: Governance o Operations autorizado.

Permisos de campaña:
- create_campaign: Operations.
- activate_campaign: Operations.
- deposit_collateral: Treasury u Operations según política.
- invest: Investor cuando campaña esté activa y abierta.
- close_campaign: Operations.
- settle_campaign: Treasury u Operations con condiciones de estado cumplidas.
- cancel_campaign: Governance u Operations según fail policy.

Permisos de inversor:
- claim_return: Investor titular de posición.
- redeem_position: Investor titular de posición.
- emergency_withdraw: Investor o Treasury según política de emergencia.

Reglas transversales de seguridad:
- ninguna instrucción de escritura se ejecuta si platform_state es paused, salvo operaciones de emergencia.
- cambios de políticas no alteran campañas ya creadas.
- toda instrucción sensible exige validación de estado, rol y política vigente.

### 6.2) Mapa de estados y transiciones de campaña

Estados de campaña propuestos:
- draft: creada pero no habilitada.
- collateral_pending: esperando depósito o validación de colateral.
- active: recaudación abierta.
- partial_success: alcanzó soft cap pero no hard cap.
- success: alcanzó hard cap.
- settlement_pending: cerrada, pendiente de liquidación.
- settled: liquidada y cerrada.
- failed: no alcanzó soft cap.
- cancelled: cancelada por política o decisión administrativa válida.

Transiciones permitidas:
- draft -> collateral_pending
- collateral_pending -> active
- active -> partial_success
- active -> success
- active -> failed
- active -> cancelled
- partial_success -> settlement_pending
- success -> settlement_pending
- settlement_pending -> settled
- failed -> cancelled o settlement_pending, según fail policy

Transiciones bloqueadas por diseño:
- settled -> cualquier otro estado.
- cancelled -> active.
- failed -> active.
- draft -> settled.

Disparadores clave:
- tiempo: apertura/cierre por ventana temporal.
- monto: cambio de estado por soft cap y hard cap.
- colateral: activación condicionada a política de garantía.
- rol: cierre/cancelación/liquidación sólo por actor autorizado.

Validaciones mínimas por transición:
- transición válida desde estado actual.
- rol autorizado para ejecutar la instrucción.
- política aplicable activa para esa campaña.
- invariantes de saldo y colateral consistentes antes y después.

### 6.3) Precondiciones y postcondiciones por instrucción crítica

#### Plataforma
- initialize_platform_registry
  - precondiciones: no existe un registro activo previo o existe un flujo de migración explícito.
  - postcondiciones: registry creado, autoridades definidas y estado inicial activo o paused según política.

- update_platform_defaults
  - precondiciones: caller con rol Governance, platform_state no paused salvo emergencia autorizada.
  - postcondiciones: defaults globales actualizados y versionados, sin afectar instancias ya creadas.

- set_platform_state
  - precondiciones: caller con rol Governance.
  - postcondiciones: plataforma queda paused, active o maintenance según valor recibido.

#### Políticas
- create_policy / create_policy_version
  - precondiciones: Governance activo y template/policy namespace disponible.
  - postcondiciones: versión creada y referenciable por campañas futuras.

- activate_policy_version
  - precondiciones: versión válida y no deprecada.
  - postcondiciones: versión marcada como efectiva para nuevas instancias.

- bind_policy_to_template
  - precondiciones: template existente y policy version activa.
  - postcondiciones: template queda asociado a una política por defecto.

#### Proyecto
- create_project
  - precondiciones: platform_state activo, template permitido, governance no bloqueado.
  - postcondiciones: Project PDA, Mint PDA y Metadata PDA creados; project estado draft o inicializado.

- configure_project_token
  - precondiciones: proyecto en estado editable, supply o autoridad dentro de límites de política.
  - postcondiciones: token configurado y autoridad registrada.

- pause_project / resume_project
  - precondiciones: caller autorizado y proyecto en estado compatible.
  - postcondiciones: proyecto entra o sale de pausa sin perder integridad de estado.

#### Campaña
- create_campaign
  - precondiciones: proyecto existente, política asociada, mint del proyecto disponible.
  - postcondiciones: Campaign PDA y vínculos con policy, schedule y vault creados en draft.

- activate_campaign
  - precondiciones: collateral_pending resuelto, fechas válidas y permisos correctos.
  - postcondiciones: campaña pasa a active y acepta inversiones.

- deposit_collateral
  - precondiciones: vault creado, actor autorizado, monto válido según policy.
  - postcondiciones: colateral bloqueado y registrado.

- invest
  - precondiciones: campaña active, ventana de inversión abierta, inversión dentro de límites.
  - postcondiciones: posición de inversor creada o incrementada y fondos contabilizados.

- close_campaign
  - precondiciones: deadline cumplido o cierre anticipado autorizado.
  - postcondiciones: campaña deja de aceptar inversión y entra a settlement_pending o estado equivalente.

- settle_campaign
  - precondiciones: campaña cerrada, cálculo de retorno definido, fondos y colateral consistentes.
  - postcondiciones: retornos liquidados, campaña marcada settled y eventos auditables emitidos.

- cancel_campaign
  - precondiciones: fail policy válida o decisión de gobierno autorizada.
  - postcondiciones: campaña cancelada y flujo de devolución o liquidación ejecutado según política.

#### Inversionista
- claim_return
  - precondiciones: investor_position válida, campaña settled o en estado que permita claim.
  - postcondiciones: retorno transferido y claim marcado como consumido.

- redeem_position
  - precondiciones: política permite redención y posición no liquidada completamente.
  - postcondiciones: posición actualizada, token o derecho económico redimido según reglas de campaña.

- emergency_withdraw
  - precondiciones: situación de emergencia permitida por política y caller con permiso.
  - postcondiciones: salida parcial o total registrada con trazabilidad.

Criterio de cierre del bloque funcional:
- cada instrucción crítica tiene acceso, precondición y resultado definidos,
- cada transición de estado tiene validación y efecto final explícitos,
- el diseño ya permite pasar a implementación sin rehacer reglas de negocio.

### 7) Riesgos principales
- Reescritura completa de la capa on-chain.
- Cambio de paradigma entre ERC20 y SPL Token-2022.
- Necesidad de indexación y sincronización robusta.
- Riesgo de complejidad si se pretende automatizar demasiado pronto.
- Gestión segura de claves y multisig.

### 8) Scope boundaries

Incluido:
- diseño de programas Solana,
- backend de orquestación,
- indexación,
- frontend Solana,
- despliegue en testnet.

Excluido por ahora:
- auditoría externa,
- cross-chain,
- bridge de activos,
- migración histórica completa,
- automatización avanzada desde el día 1.

### 9) Siguiente decisión pendiente

Antes de cerrar diseño técnico detallado, falta aprobar la política de fallo por defecto propuesta en plataforma:
- soft cap 75%,
- ejecución parcial entre 75% y 100%,
- política de devolución o liquidación definida por campaña cuando quede por debajo de 75%.

Mi recomendación es aprobar esta política por defecto para el MVP y permitir override por campaña en PolicyRegistry.

### 10) Diseño técnico de implementación en Solana

#### 10.1) Enfoque de programa
Para el primer corte de la plataforma se recomienda un solo programa Anchor principal para la lógica de plataforma, proyectos y campañas, con PDAs separadas por dominio. Esto reduce complejidad operativa, simplifica despliegue y hace más fácil que el backend y el frontend trabajen contra una sola IDL.

Separación funcional dentro del mismo programa:
- registry: configuración global,
- policy: políticas versionadas,
- project: creación y configuración de proyectos,
- campaign: ciclo de campañas,
- investor: posiciones y claims,
- treasury: colateral y liquidación,
- events: emisión de eventos para indexación,
- errors: catálogo unificado de errores.

Criterio de evolución:
- si el programa crece demasiado por compute o mantenimiento, se puede separar en un segundo programa de treasury o automation,
- la decisión de split debe postergarse hasta que el MVP esté estabilizado.

#### 10.2) Estructura de repositorio objetivo
- `solana/programs/cattle_platform`
- `solana/tests`
- `solana/scripts`
- `solana/idl`
- `solana/migrations`
- `backend/src/solana`
- `backend/src/solana/services`
- `backend/src/solana/indexer`
- `backend/src/solana/dto`
- `admin/src/solana`
- `admin/src/solana/providers`
- `admin/src/solana/hooks`
- `admin/src/components/solana`

#### 10.3) Modelo de cuentas y seeds
Cuentas globales:
- `platform_registry_pda` con seed `platform_registry`
- `policy_registry_pda` con seed `policy_registry`
- `template_registry_pda` con seed `template_registry`

Cuentas por proyecto:
- `project_pda` con seed `project` + `project_id`
- `project_mint_pda` con seed `mint` + `project_id`
- `project_metadata_pda` con seed `metadata` + `project_id`
- `project_config_pda` con seed `project_config` + `project_id`

Cuentas por campaña:
- `campaign_pda` con seed `campaign` + `campaign_id`
- `campaign_policy_ref_pda` con seed `campaign_policy` + `campaign_id`
- `campaign_schedule_pda` con seed `schedule` + `campaign_id`
- `campaign_vault_pda` con seed `vault` + `campaign_id`
- `campaign_stats_pda` con seed `stats` + `campaign_id`

Cuentas por inversor:
- `investor_position_pda` con seed `position` + `campaign_id` + `investor_pubkey`
- `investor_claim_pda` con seed `claim` + `campaign_id` + `investor_pubkey`

Cuentas operativas:
- `authority_map_pda` con seed `authority_map`
- `transaction_log_pda` con seed `tx_log` + `signature`

#### 10.4) Instrucciones del programa
Inicialización global:
- `initialize_platform_registry`
- `update_platform_authorities`
- `update_platform_defaults`
- `set_platform_state`
- `register_template`
- `deprecate_template`

Políticas:
- `create_policy`
- `create_policy_version`
- `activate_policy_version`
- `deprecate_policy_version`
- `bind_policy_to_template`

Proyectos:
- `create_project`
- `update_project_metadata`
- `configure_project_token`
- `pause_project`
- `resume_project`

Campañas:
- `create_campaign`
- `activate_campaign`
- `deposit_collateral`
- `invest`
- `close_campaign`
- `settle_campaign`
- `cancel_campaign`

Inversionistas:
- `claim_return`
- `redeem_position`
- `emergency_withdraw`

#### 10.5) Flujo transaccional recomendado
1. Governance inicializa `PlatformRegistry`, `PolicyRegistry` y `TemplateRegistry`.
2. Governance habilita una plantilla y la asocia a una política base.
3. Operations crea un `Project` y su `Mint`.
4. Operations crea una `Campaign` asociada al proyecto.
5. Treasury deposita colateral y la campaña pasa a activa.
6. Investor invierte y se crea o actualiza su posición.
7. Operations cierra la campaña.
8. Treasury o Operations ejecuta `settle_campaign`.
9. Investor ejecuta `claim_return` o `redeem_position` según la política.

#### 10.6) Backend Solana
Servicios a crear o adaptar:
- `SolanaConnectionService`: conexión RPC, cluster y confirmaciones.
- `SolanaAnchorClientService`: cliente IDL y builders de instrucción.
- `SolanaPdaService`: derivación de cuentas y seeds.
- `SolanaTxService`: envío, confirmación y retry.
- `SolanaIndexerService`: lectura de logs, eventos y cuentas.
- `SolanaWalletService`: firma y validación de autoridades.

Persistencia recomendada:
- `platform_settings`
- `projects`
- `project_mints`
- `campaigns`
- `campaign_policies`
- `campaign_schedules`
- `investor_positions`
- `vaults`
- `transactions`
- `audit_logs`

#### 10.7) Frontend Solana
Mantener:
- Next.js,
- MUI,
- estructura de layouts,
- navegación general,
- formularios y validaciones base.

Reemplazar o añadir:
- `SolanaWalletProvider`,
- hooks para conexión y firma,
- componentes de estado de transacción,
- selector de red y cluster,
- componentes de multi-proyecto y multi-campaña.

Vistas mínimas del MVP:
- listado de proyectos,
- detalle de proyecto,
- listado de campañas por proyecto,
- detalle de campaña,
- panel de inversión,
- panel de claims y liquidación,
- consola de administración.

#### 10.8) Estrategia de implementación por sprints
Sprint 1:
- cerrar registry, policies y templates,
- definir cuentas, seeds e IDL base,
- crear esqueleto del programa Anchor.

Sprint 2:
- implementar proyectos y campañas,
- crear flujos de colateral, inversión y cierre,
- emitir eventos para indexación.

Sprint 3:
- adaptar backend LoopBack a Solana,
- integrar indexación y sincronización de estado,
- persistir mapeos PDA y firmas.

Sprint 4:
- adaptar frontend con wallet adapter,
- implementar vistas multi-proyecto/multi-campaña,
- probar flujo end-to-end en testnet.

Sprint 5:
- endurecer permisos, errores y validaciones,
- pruebas de estabilidad,
- preparación para mainnet.

#### 10.8.1) Plan por sprints con historias de usuario

Duración recomendada: 2 semanas por sprint.
Definición de terminado transversal:
- código revisado,
- pruebas unitarias o de integración según corresponda,
- documentación breve del cambio,
- despliegue en entorno de prueba cuando aplique.

Sprint 1: Núcleo de plataforma
Objetivo: dejar operativo el marco reusable de plataforma.

Historias:
- US-1.1
  Como Governance
  Quiero inicializar PlatformRegistry con defaults globales
  Para gobernar nuevas instancias sin hardcodes.
  Criterios de aceptación:
  - se puede crear el registro una sola vez por entorno,
  - se guardan authorities y parámetros base,
  - queda evento de inicialización para indexación.

- US-1.2
  Como Governance
  Quiero crear y versionar policies
  Para controlar reglas de campañas por configuración.
  Criterios de aceptación:
  - create_policy y create_policy_version funcionan,
  - activar/deprecar versión respeta permisos,
  - campañas futuras pueden referenciar la versión activa.

- US-1.3
  Como Operations
  Quiero registrar templates de campaña
  Para reutilizar estructuras sin rediseñar.
  Criterios de aceptación:
  - register_template guarda template válido,
  - bind_policy_to_template asocia policy activa,
  - deprecate_template impide nuevos usos.

Sprint 2: Proyectos y campañas
Objetivo: implementar el ciclo operativo de proyecto y campaña.

Historias:
- US-2.1
  Como Operations
  Quiero crear un proyecto con su mint
  Para tokenizar cada proyecto de forma independiente.
  Criterios de aceptación:
  - create_project crea project_pda y project_mint_pda,
  - metadata mínima queda registrada,
  - proyecto aparece en consultas backend.

- US-2.2
  Como Operations
  Quiero crear una campaña ligada a un proyecto
  Para abrir ciclos de recaudación reutilizando políticas.
  Criterios de aceptación:
  - create_campaign crea campaign_pda y referencias asociadas,
  - campaign inicia en estado draft,
  - activate_campaign valida colateral y ventana temporal.

- US-2.3
  Como Treasury
  Quiero depositar colateral en vault de campaña
  Para garantizar ejecución según policy.
  Criterios de aceptación:
  - deposit_collateral bloquea fondos en campaign_vault_pda,
  - se valida monto mínimo por policy,
  - el estado collateral_pending cambia correctamente.

- US-2.4
  Como Investor
  Quiero invertir en una campaña activa
  Para obtener posición y retorno según reglas.
  Criterios de aceptación:
  - invest crea o actualiza investor_position_pda,
  - se respeta ventana temporal y límites,
  - se emite evento con monto y wallet.

Sprint 3: Backend Solana
Objetivo: adaptar backend LoopBack para operar e indexar Solana.

Historias:
- US-3.1
  Como Backend
  Quiero derivar PDAs de forma determinística
  Para evitar inconsistencias entre API y on-chain.
  Criterios de aceptación:
  - SolanaPdaService cubre project, campaign, position, vault,
  - tests de derivación pasan en CI,
  - no hay colisiones en seeds del piloto.

- US-3.2
  Como Backend
  Quiero enviar y confirmar transacciones Anchor
  Para ejecutar operaciones de negocio con trazabilidad.
  Criterios de aceptación:
  - SolanaTxService maneja submit, confirm y retry,
  - errores se clasifican por tipo,
  - se persisten signatures y estado.

- US-3.3
  Como Operaciones
  Quiero ver sincronizado el estado on-chain en PostgreSQL
  Para operar desde dashboards confiables.
  Criterios de aceptación:
  - indexer procesa eventos clave,
  - tablas projects/campaigns/investor_positions actualizan estado,
  - existe reconciliación básica ante desincronización.

Sprint 4: Frontend Solana
Objetivo: habilitar operación multi-proyecto y flujo inversionista en testnet.

Historias:
- US-4.1
  Como Usuario
  Quiero conectar wallet Solana
  Para firmar operaciones sin MetaMask.
  Criterios de aceptación:
  - wallet adapter integrado,
  - conexión y desconexión estable,
  - manejo de error de red visible en UI.

- US-4.2
  Como Operations
  Quiero crear y activar campañas desde UI
  Para administrar ciclos sin herramientas externas.
  Criterios de aceptación:
  - formulario crea proyecto y campaña,
  - validaciones de política en frontend y backend,
  - estado de transacción visible hasta confirmación.

- US-4.3
  Como Investor
  Quiero invertir y luego reclamar retorno
  Para completar el ciclo económico en la plataforma.
  Criterios de aceptación:
  - panel de inversión funcional en testnet,
  - panel de claim/redeem funcional,
  - saldos y estados se refrescan correctamente.

Sprint 5: Hardening y release readiness
Objetivo: preparar salida estable para mainnet.

Historias:
- US-5.1
  Como Security
  Quiero validar permisos y transiciones críticas
  Para minimizar riesgos de abuso operativo.
  Criterios de aceptación:
  - tests negativos de permisos pasan,
  - transiciones bloqueadas no pueden ejecutarse,
  - emergency flows documentados.

- US-5.2
  Como QA
  Quiero ejecutar pruebas end-to-end del piloto
  Para garantizar integridad del flujo completo.
  Criterios de aceptación:
  - caso feliz completo aprobado,
  - caso soft cap parcial aprobado,
  - caso fail por debajo de soft cap aprobado.

- US-5.3
  Como Operaciones
  Quiero un checklist de lanzamiento de nueva campaña
  Para repetir despliegues sin rediseño.
  Criterios de aceptación:
  - runbook paso a paso disponible,
  - plantilla de configuración reutilizable,
  - tiempo de lanzamiento de campaña 2 medido y documentado.

#### 10.9) Criterio de finalización de la fase técnica
La fase de diseño técnico queda cerrada cuando:
- todas las cuentas y seeds están definidas,
- todas las instrucciones tienen pre y postcondiciones,
- la arquitectura backend/frontend está mapeada a Solana,
- el MVP piloto está definido como instancia de la plataforma,
- el siguiente lanzamiento de campaña puede hacerse por configuración, no por rediseño.

### 11) Backlog priorizado de ejecución

Supuestos de planificación:
- capacidad de equipo objetivo por sprint: 30 a 40 puntos,
- duración de sprint: 2 semanas,
- prioridad definida por valor de negocio, riesgo y capacidad de desbloqueo.

Escala de estimación:
- story points: 1, 2, 3, 5, 8, 13.
- prioridad: P0 crítico, P1 alto, P2 medio, P3 bajo.

#### 11.1) Backlog maestro ordenado
1. US-1.1 Inicializar PlatformRegistry
- prioridad: P0
- estimación: 5 puntos
- depende de: ninguno
- desbloquea: policies, templates, projects
- sprint objetivo: Sprint 1

2. US-1.2 Crear y versionar policies
- prioridad: P0
- estimación: 8 puntos
- depende de: US-1.1
- desbloquea: campaign rules, fail policy, soft cap
- sprint objetivo: Sprint 1

3. US-1.3 Registrar templates de campaña
- prioridad: P0
- estimación: 5 puntos
- depende de: US-1.2
- desbloquea: create_campaign reusable
- sprint objetivo: Sprint 1

4. US-2.1 Crear proyecto y mint
- prioridad: P0
- estimación: 8 puntos
- depende de: US-1.1, US-1.2
- desbloquea: campañas por proyecto
- sprint objetivo: Sprint 2

5. US-2.2 Crear campaña ligada a proyecto
- prioridad: P0
- estimación: 8 puntos
- depende de: US-2.1, US-1.3
- desbloquea: collateral, inversión
- sprint objetivo: Sprint 2

6. US-2.3 Depositar colateral
- prioridad: P1
- estimación: 5 puntos
- depende de: US-2.2
- desbloquea: activación de campaña
- sprint objetivo: Sprint 2

7. US-2.4 Invertir en campaña activa
- prioridad: P1
- estimación: 8 puntos
- depende de: US-2.2, US-2.3
- desbloquea: posiciones y claims
- sprint objetivo: Sprint 2

8. US-3.1 Derivación determinística de PDAs en backend
- prioridad: P0
- estimación: 5 puntos
- depende de: modelo de cuentas final
- desbloquea: consistencia API y on-chain
- sprint objetivo: Sprint 3

9. US-3.2 Envío y confirmación de transacciones Anchor
- prioridad: P0
- estimación: 8 puntos
- depende de: US-3.1
- desbloquea: operaciones backend de negocio
- sprint objetivo: Sprint 3

10. US-3.3 Indexación y sincronización PostgreSQL
- prioridad: P1
- estimación: 8 puntos
- depende de: US-3.2
- desbloquea: dashboards confiables
- sprint objetivo: Sprint 3

11. US-4.1 Conectar wallet Solana
- prioridad: P0
- estimación: 5 puntos
- depende de: base frontend y red testnet
- desbloquea: firma de operaciones
- sprint objetivo: Sprint 4

12. US-4.2 Crear y activar campañas desde UI
- prioridad: P1
- estimación: 8 puntos
- depende de: US-4.1, US-3.2
- desbloquea: operación end-to-end por UI
- sprint objetivo: Sprint 4

13. US-4.3 Invertir y reclamar retorno desde UI
- prioridad: P1
- estimación: 8 puntos
- depende de: US-4.2, US-3.3
- desbloquea: piloto funcional completo
- sprint objetivo: Sprint 4

14. US-5.1 Validar permisos y transiciones críticas
- prioridad: P0
- estimación: 5 puntos
- depende de: US-2.4, US-3.2
- desbloquea: hardening de seguridad
- sprint objetivo: Sprint 5

15. US-5.2 Pruebas E2E del piloto
- prioridad: P0
- estimación: 8 puntos
- depende de: US-4.3, US-5.1
- desbloquea: readiness para salida
- sprint objetivo: Sprint 5

16. US-5.3 Checklist de lanzamiento de campaña 2
- prioridad: P1
- estimación: 3 puntos
- depende de: US-5.2
- desbloquea: escalabilidad operativa real
- sprint objetivo: Sprint 5

#### 11.2) Backlog por sprint y capacidad estimada
Sprint 1 total estimado: 18 puntos
- US-1.1, US-1.2, US-1.3
- buffer recomendado: 8 a 12 puntos para setup de tooling Anchor y CI.

### 12) Formato ClickUp para importar backlog y sprints

Nota: el formato actual en Markdown no se interpreta automáticamente como estructura de tareas en ClickUp. Para que ClickUp lo organice bien por sprints, conviene usar CSV con mapeo de columnas.

Campos recomendados para importación:
- `Task Name`
- `Description`
- `Status`
- `Priority`
- `Sprint`
- `Story Points`
- `Dependencies`
- `Tags`
- `Epic`

Sugerencia de estados iniciales:
- `Backlog`
- `Ready`
- `In Progress`
- `In Review`
- `Done`

Sugerencia de prioridades:
- `Urgent` para P0
- `High` para P1
- `Normal` para P2
- `Low` para P3

CSV sugerido para ClickUp:

Task Name,Description,Status,Priority,Sprint,Story Points,Dependencies,Tags,Epic
US-1.1 Inicializar PlatformRegistry,"Como Governance quiero inicializar PlatformRegistry con defaults globales para gobernar nuevas instancias sin hardcodes.",Backlog,Urgent,Sprint 1,5,,solana;registry;governance,Solana Platform Core
US-1.2 Crear y versionar policies,"Como Governance quiero crear y versionar policies para controlar reglas de campañas por configuración.",Backlog,Urgent,Sprint 1,8,US-1.1,solana;policy;governance,Solana Platform Core
US-1.3 Registrar templates de campaña,"Como Operations quiero registrar templates de campaña para reutilizar estructuras sin rediseñar.",Backlog,Urgent,Sprint 1,5,US-1.2,solana;template;campaign,Solana Platform Core
US-2.1 Crear proyecto y mint,"Como Operations quiero crear un proyecto con su mint para tokenizar cada proyecto de forma independiente.",Backlog,Urgent,Sprint 2,8,"US-1.1|US-1.2",solana;project;mint,Project & Campaign Lifecycle
US-2.2 Crear campaña ligada a proyecto,"Como Operations quiero crear una campaña ligada a un proyecto para abrir ciclos de recaudación reutilizando políticas.",Backlog,Urgent,Sprint 2,8,"US-2.1|US-1.3",solana;campaign;factory,Project & Campaign Lifecycle
US-2.3 Depositar colateral,"Como Treasury quiero depositar colateral en vault de campaña para garantizar ejecución según policy.",Backlog,High,Sprint 2,5,US-2.2,solana;treasury;vault,Project & Campaign Lifecycle
US-2.4 Invertir en campaña activa,"Como Investor quiero invertir en una campaña activa para obtener posición y retorno según reglas.",Backlog,High,Sprint 2,8,"US-2.2|US-2.3",solana;investor;investment,Project & Campaign Lifecycle
US-3.1 Derivación determinística de PDAs,"Como Backend quiero derivar PDAs de forma determinística para evitar inconsistencias entre API y on-chain.",Backlog,Urgent,Sprint 3,5,US-2.2,backend;solana;pda,Backend Solana Integration
US-3.2 Envío y confirmación de transacciones Anchor,"Como Backend quiero enviar y confirmar transacciones Anchor para ejecutar operaciones de negocio con trazabilidad.",Backlog,Urgent,Sprint 3,8,US-3.1,backend;solana;tx,Backend Solana Integration
US-3.3 Indexación y sincronización PostgreSQL,"Como Operaciones quiero ver sincronizado el estado on-chain en PostgreSQL para operar desde dashboards confiables.",Backlog,High,Sprint 3,8,US-3.2,backend;indexer;postgres,Backend Solana Integration
US-4.1 Conectar wallet Solana,"Como Usuario quiero conectar wallet Solana para firmar operaciones sin MetaMask.",Backlog,Urgent,Sprint 4,5,US-3.2,frontend;wallet;solana,Frontend Solana Experience
US-4.2 Crear y activar campañas desde UI,"Como Operations quiero crear y activar campañas desde UI para administrar ciclos sin herramientas externas.",Backlog,High,Sprint 4,8,"US-4.1|US-3.2",frontend;campaign;admin,Frontend Solana Experience
US-4.3 Invertir y reclamar retorno desde UI,"Como Investor quiero invertir y luego reclamar retorno para completar el ciclo económico en la plataforma.",Backlog,High,Sprint 4,8,"US-4.2|US-3.3",frontend;investor;claims,Frontend Solana Experience
US-5.1 Validar permisos y transiciones críticas,"Como Security quiero validar permisos y transiciones críticas para minimizar riesgos de abuso operativo.",Backlog,Urgent,Sprint 5,5,"US-2.4|US-3.2",security;permissions;state-machine,Hardening & Release
US-5.2 Pruebas E2E del piloto,"Como QA quiero ejecutar pruebas end-to-end del piloto para garantizar integridad del flujo completo.",Backlog,Urgent,Sprint 5,8,"US-4.3|US-5.1",qa;e2e;pilot,Hardening & Release
US-5.3 Checklist de lanzamiento de campaña 2,"Como Operaciones quiero un checklist de lanzamiento de nueva campaña para repetir despliegues sin rediseño.",Backlog,High,Sprint 5,3,US-5.2,operations;runbook;scaling,Hardening & Release

Instrucciones de uso en ClickUp:
1. Crear Space/Folder/List para el proyecto.
2. Importar CSV y mapear columnas exactas.
3. Crear custom fields:
   - `Sprint` (dropdown)
   - `Story Points` (number)
   - `Epic` (dropdown)
4. Validar mapeo de prioridad (`Urgent/High/Normal/Low`).
5. Revisar dependencias:
   - Si ClickUp no resuelve dependencias por texto automáticamente, convertirlas manualmente tras importación.
6. Crear vistas:
   - `Sprint Board` por campo Sprint,
   - `Backlog` por prioridad,
   - `Roadmap` por Epic y Sprint.


Sprint 2 total estimado: 29 puntos
- US-2.1, US-2.2, US-2.3, US-2.4
- riesgo principal: complejidad de estados y validaciones.

Sprint 3 total estimado: 21 puntos
- US-3.1, US-3.2, US-3.3
- riesgo principal: indexación y reconciliación de estado.

Sprint 4 total estimado: 21 puntos
- US-4.1, US-4.2, US-4.3
- riesgo principal: UX de firma y manejo de errores de red.

Sprint 5 total estimado: 16 puntos
- US-5.1, US-5.2, US-5.3
- riesgo principal: defectos tardíos en flujo end-to-end.

#### 11.3) Regla de priorización durante ejecución
- primero P0 que desbloquea dependencias críticas,
- luego P1 de funcionalidad operativa del MVP,
- luego P2 o P3 de mejoras no bloqueantes.

#### 11.4) Criterio de entrada y salida por sprint
Entrada:
- historias definidas con criterios de aceptación claros,
- dependencias previas resueltas,
- entorno de prueba disponible.

Salida:
- historias completadas y verificadas,
- pruebas clave ejecutadas,
- documentación mínima actualizada,
- demo funcional del incremento del sprint.

#### 11.5) Definición de MVP listo para testnet operativo
El MVP se considera listo cuando se completa:
- US-1.1 a US-4.3,
- más validaciones críticas de US-5.1.

El release candidate para mainnet requiere además:
- US-5.2 aprobado,
- US-5.3 disponible,
- checklist de riesgos firmado por el equipo técnico y de operaciones.


### 12.1) CSV masivo compatible con ClickUp

Recomendacion para importacion masiva:
- usar texto ASCII,
- incluir IDs internos estables,
- separar dependencias en columna de texto para enlace posterior,
- incluir fechas para vista de timeline y sprint board.

Columnas recomendadas para CSV:
- task_id
- task_name
- description
- status
- priority
- sprint
- epic
- story_points
- start_date
- due_date
- dependency_ids
- tags

CSV disponible en archivo separado: `/memories/session/clickup_import.csv`

Mapeo sugerido en ClickUp Import:
- Task Name <- task_name
- Description <- description
- Status <- status
- Priority <- priority
- Start Date <- start_date
- Due Date <- due_date
- Sprint <- custom field dropdown
- Story Points <- custom field number
- Epic <- custom field dropdown
- Tags <- tags

Nota sobre dependencias:
- ClickUp suele no enlazar dependencias por texto en CSV.
- usar task_id como referencia y luego aplicar enlaces en masa con filtro por Sprint y dependency_ids.
