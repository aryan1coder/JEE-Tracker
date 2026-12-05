# FINAL TEST REPORT — JEE COMMAND CENTER 2027

**Test Runner:** Vitest v5.1.2 (`jsdom` + `fake-indexeddb` + React Testing Library)  
**Command:** `npm run test`  
**Result:** **11 test files passed (11), 43 tests passed (43), 0 failed**

## Test Suite Breakdown

| Test File | Tests | Scope Covered |
|---|---:|---|
| `src/test/syllabusIntegrity.test.ts` | 5 | Canonical counts (20/21/16 = 57), missing chapter backfill, duplicate/categorization merge, outside-syllabus preservation, export count parity |
| `src/test/priorityEngine.test.ts` | 3 | `CRITICAL`/`LOW` derivation, manual override + auto fallback, unfinished prerequisite & low PYQ accuracy detection |
| `src/test/adaptivePlanner.test.ts` | 3 | Provisional flag with empty history, unknown `examDate` preservation, capacity cap, max 1 `HARD` chapter/day, mock analysis & backlog count |
| `src/test/planImporter.test.ts` | 10 | Valid JSON import, invalid JSON, invalid calendar dates, duplicate tasks, unknown chapters, missing fields, `replace_future`, `merge`, completed/mock preservation, atomic rollback, round-trip |
| `src/test/plannerBacklog.test.ts` | 4 | Backlog detection, `originalDate` & `rescheduleCount` tracking, capacity overload warning, completion timestamp |
| `src/test/mockCalculations.test.ts` | 5 | JEE Main +4/-1/0 & custom schemes, accuracy, negative marks, attempt rate, empty-state summary |
| `src/test/validation.test.ts` | 4 | Invalid PYQ bounds, inconsistent mock mark sums, corrupted backup JSON |
| `src/test/databaseBackup.test.ts` | 3 | Dexie seeding, study/mock CRUD persistence, backup export & restore |
| `src/test/exportReport.test.ts` | 2 | ChatGPT Markdown 13-section report + anti-hallucination prompt, JSON & CSV exports |
| `src/test/chapterRules.test.ts` | 3 | `REVISED` never auto-promotes to `MASTERED`, explicit `MASTERED`, session-to-chapter sync |
| `src/test/dashboardUi.test.tsx` | 1 | Empty-state Dashboard rendering without fabricated mock scores |

## Production Build Verification

- **Command:** `npm run build` (`tsc -b && vite build`)
- **Result:** `EXIT=0` (867ms–984ms)
- **PWA Output:** `dist/manifest.webmanifest`, `dist/sw.js`, `dist/workbox-2fbc6a65.js` (42 precached entries, `1103.74 KiB`)
- **Bundle Chunks:**
  - `dist/assets/index-*.js`: `30.16 kB` (`9.49 kB` gzip)
  - `dist/assets/useDatabase-*.js`: `34.50 kB` (`9.80 kB` gzip)
  - `dist/assets/vendor-react-*.js`: `259.83 kB` (`82.60 kB` gzip)
  - `dist/assets/vendor-dexie-*.js`: `98.98 kB` (`31.71 kB` gzip)
  - `dist/assets/vendor-zod-*.js`: `85.62 kB` (`24.36 kB` gzip)
  - `dist/assets/vendor-recharts-*.js`: `439.51 kB` (`123.63 kB` gzip, lazy-loaded on `/insights`)
