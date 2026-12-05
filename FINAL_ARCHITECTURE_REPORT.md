# FINAL ARCHITECTURE REPORT — JEE COMMAND CENTER 2027

## 1. Architecture Overview

The application follows a local-first, offline-capable single-page architecture with strict separation between UI components, domain services, Zod validation schemas, and Dexie IndexedDB persistence.

- **UI Layer (`src/app/`, `src/components/`, `src/features/`)**: React 19 + Tailwind CSS v4 mobile-first views (`Dashboard`, `Planner`, `AiPlanImport`, `StudyTracker`, `Chapters`, `MockTests`, `Insights`, `Export`, `Settings`) lazy-loaded via `React.lazy()`.
- **Validation Layer (`src/schemas/index.ts`)**: Zod v4 schemas enforcing date validity, PYQ/mark consistency, AI plan `schema_version: "1.0"`, and backup schema `v1`/`v2` compatibility.
- **Domain Services (`src/services/`)**:
  - `syllabusIntegrity.ts`: Canonical syllabus reconciliation and integrity auditing.
  - `priorityEngine.ts`: Transparent `CRITICAL`/`HIGH`/`MEDIUM`/`LOW` priority derivation + manual overrides.
  - `adaptivePlanner.ts`: Evidence-based daily recommendations respecting capacity, prerequisites, and difficulty caps.
  - `planImporter.ts`: Atomic transactional AI plan validation, preview, and `replace_future`/`merge` execution.
  - `plannerService.ts`: Backlog detection, rescheduling, and completion rules.
  - `mockCalculations.ts` & `analytics.ts`: Measured score, accuracy, negative marks, and subject analytics.
  - `exportReport.ts`: ChatGPT analysis report, plan request prompt, and current plan JSON/Markdown/CSV exports.
  - `backup.ts`: Versioned JSON backup/restore and full reset.
- **Persistence Layer (`src/database/`)**: Dexie.js IndexedDB (`jee-command-center-2027`, schema `version(3)`) with tables `profile`, `chapters`, `studySessions`, `mockTests`, `plannedTasks`, and `plannedDays`.

## 2. Privacy & Local-First Guarantees

- Zero backend servers, zero cloud databases, zero authentication walls, and zero paid AI APIs.
- All user data remains on-device in IndexedDB; ChatGPT integration operates strictly via manual copy/paste and file export/import.
