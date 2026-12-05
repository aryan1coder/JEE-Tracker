# FINAL USER GUIDE — JEE COMMAND CENTER 2027

## 1. Daily Workflow

1. **Dashboard (`/`)**: View your target score (`160/300`), sprint countdown, latest/highest mock scores, chapter completion, and today's targets.
2. **Planner (`/planner`)**:
   - Switch between **Daily**, **Calendar**, **Weekly**, **Subjects**, and **Backlog** views.
   - Use **Adaptive Suggestions** on any date to get balanced Physics/Chemistry/Maths recommendations based on your actual progress, prerequisites, and daily capacity.
   - Use **Start**, **Complete**, **Reschedule**, or **Skip** on any task. Missed tasks automatically appear in **Backlog** with their original date preserved.
3. **Chapters (`/chapters`)**:
   - Tap any chapter to update its status (`NOT STARTED` → `LEARNING` → `PRACTICING` → `REVISED` → `MASTERED`), confidence (1–5), PYQs, user difficulty, or manual priority override.
4. **Daily Study Tracker (`/study`)** & **Mock Test Analyzer (`/mocks`)**:
   - Log daily lectures, PYQs, revisions, and mock tests (default `+4 / -1 / 0` or custom marking scheme) with 8 mistake categories.

## 2. ChatGPT Plan Sync Loop (`/export` → ChatGPT → `/planner/import`)

1. Open **Export** (`/export`) → **Plan Request** tab and copy the generated prompt.
2. Paste it into ChatGPT; ChatGPT returns a `schema_version: "1.0"` JSON plan.
3. Open **Planner → Import AI Plan** (`/planner/import`), paste the JSON, click **Validate & Preview Plan**, choose **Replace future planned tasks** or **Merge**, and confirm.

## 3. Backup, Restore & Android PWA Installation

- **Backup & Restore (`/settings`)**: Click **Export Full JSON Backup** regularly. To restore on the same or a new device, click **Import Backup JSON** and confirm.
- **Install on Android Chrome**: Open the deployed HTTPS URL in Chrome on Android, tap **⋮ → Add to Home screen / Install app**, and launch from your home screen for standalone offline use.
