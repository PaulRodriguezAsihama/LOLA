---
name: csv-requirements-implementer
description: "Use when: implementing user stories or requirements from a CSV file such as docs/clickup_import.csv; reading docs/plan.md and docs/solana_plan.md; organizing requirements; generating an implementation plan; making code changes; validating them; and always finishing with a final compliance checklist."
---

# csv-requirements-implementer

## Purpose
This skill runs a complete workflow from CSV-based user stories to code changes and a final traceable compliance checklist.

## Use when
- The user provides or references a CSV file with user stories, tasks, or requirements.
- The work must move from business input to concrete code changes.
- The user needs traceability from CSV row to implementation status.
- The expected source file is something like `docs/clickup_import.csv`.

## Do not use when
- The user only wants a quick answer without code changes.
- There is no requirements source and no minimum scope can be inferred.

## Expected inputs
- Exact path to the CSV file.
- Repository context where the changes will be implemented.
- Optional expected columns such as `task_id`, `task_name`, `description`, `priority`, `status`, `sprint`, `epic`, `story_points`, `dependency_ids`, `tags`.

## Mandatory workflow
1. **Read the CSV**
   - Load the file the user named.
   - Detect headers and delimiter.
   - Report invalid, empty, or ambiguous rows.

2. **Organize requirements**
   - Normalize rows into atomic requirements.
   - Group by module, topic, priority, sprint, or epic when useful.
   - Separate functional vs non-functional requirements.
   - Mark dependencies, assumptions, and risks.

3. **Generate the implementation plan**
   - Read `docs/plan.md` first.
   - If `docs/plan.md` delegates to a more detailed plan such as `docs/solana_plan.md`, read and align with it.
   - If `docs/plan.md` does not exist, report that explicitly and continue with stated assumptions.
   - Propose phases in execution order.
   - List probable files to modify or create.
   - Define validation strategy per requirement.

4. **Implement requirements**
   - Execute code changes in priority order, preferring low-risk slices.
   - Validate with build, lint, tests, or focused runtime checks when feasible.
   - If blocked, document the blocker and continue with unblocked scope.

5. **Present the final compliance checklist**
   - This step is mandatory and must never be omitted.
   - Emit one checklist item per implemented or analyzed requirement.
   - Allowed states are only:
     - `Cumplido`
     - `Parcial`
     - `No cumplido`
     - `Bloqueado`
   - Every item must include minimal evidence: file, validation, or justification.

## Required output structure

### A. Organized requirements
- Numbered list of normalized requirements.
- Include priority and module labels when available.

### B. Plan
- Implementation phases with objective and scope.
- Risks, assumptions, and mitigations.

### C. Executed implementation
- Summary of changes made.
- Files touched.
- Validations run and results.

### D. Final compliance checklist
- This section is mandatory.
- The response is incomplete if this section is missing.
- Use one item per requirement with final status and evidence.

## Quality rules
- Do not invent requirements that are not present in the CSV unless they are clearly marked as assumptions.
- Preserve 1:1 traceability between CSV row and final requirement whenever possible.
- Prefer small, verifiable, reversible changes.
- State explicitly what could not be implemented and why.
- If implementation happens, finish with validation results and the final checklist.

## Final checklist template
- [ ] REQ-001 - <short name> - Estado: <Cumplido|Parcial|No cumplido|Bloqueado> - Evidencia: <file/test/justification>
- [ ] REQ-002 - <short name> - Estado: <Cumplido|Parcial|No cumplido|Bloqueado> - Evidencia: <file/test/justification>
- [ ] REQ-003 - <short name> - Estado: <Cumplido|Parcial|No cumplido|Bloqueado> - Evidencia: <file/test/justification>

## Execution note
If the CSV path is missing, ask for the exact path or propose detection in common workspace folders before proceeding.