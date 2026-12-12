# StudyMate AI — Testing Report

**Date:** 2026-12-10  
**Environment:** Laravel `13.46.0` • PHP `8.5.13` • MariaDB `10.11.19` • React `19.3.1` • Vite `8.4.2`

---

## 1. Backend Automated Test Suite (PHPUnit)

**Command:** `php artisan test` (in `backend/`)  
**Result:** **45 passed, 0 failed (`310` assertions, `1698ms`)**

| Test Suite | Tests | Key Scenarios Verified |
| --- | --- | --- |
| `Tests\Unit\ExampleTest` | 1 | Unit test runner sanity check |
| `Tests\Feature\ExampleTest` | 1 | Root `/` web route returns `200` |
| `Tests\Feature\ApiConfigurationTest` | 7 | `/api/hello`, `/api/health`, `/api/v1/health`, JSON `404`/`405`, Sanctum `401` & `/api/v1/user`, CORS headers |
| `Tests\Feature\AuthApiTest` | 7 | Student registration, server-enforced `student` role, validation (`422`), login, `/auth/me`, token revocation on logout (`401` afterward), profile isolation, password update & token invalidation, forgot/reset password URL & flow |
| `Tests\Feature\SubjectApiTest` | 4 | Unauthenticated `401`, Subject CRUD, search, per-user unique `subject_code`, nested `tasks`, `403` cross-user isolation |
| `Tests\Feature\StudyTaskApiTest` | 4 | Unauthenticated `401`, Task CRUD, `PATCH /status`, multi-filter & search, summary counts, `due_date >= start_date`, `subject_id` ownership (`422`), `403` cross-user isolation |
| `Tests\Feature\StudySessionApiTest` | 4 | Unauthenticated `401`, Timetable CRUD, `week_start` & `/today`, invalid range (`422`), overlap rejection (`422`), back-to-back sessions (`201`), `403` cross-user isolation |
| `Tests\Feature\DashboardApiTest` | 3 | Unauthenticated `401`, zeroed new-student stats, real calculation of subject/task/weekly hour/productivity/deadline/timetable metrics, strict user isolation |
| `Tests\Feature\AiStudyPlanApiTest` | 6 | Unauthenticated `401`, `503` when `AI_API_KEY` missing, input validation (`422`), `Http::fake` Gemini generation without leaking keys, saving/listing/viewing/deleting plans, rejection of schedules extending past `exam_date` (`502`), upstream `429` failure handling (`502`), `403` cross-user isolation |
| `Tests\Feature\ProgressApiTest` | 3 | Unauthenticated `401`, zeroed new-student stats, separation of all-time vs weekly vs monthly study hours, per-subject completion %, `?subject_id=` history filter, strict user isolation |
| `Tests\Feature\NotificationApiTest` | 3 | Unauthenticated `401`, generation of all 5 reminder types via `study:generate-notifications`, zero duplicate creation on repeated runs, unread filtering, mark read / mark all read / delete, `403` cross-user isolation |

---

## 2. Backend Code Quality, Migrations & Scheduler

- **Laravel Pint (`php vendor/bin/pint --test`)**: **Passed** (`0` formatting issues).
- **Database Migrations (`php artisan migrate:status`)**: All **11 migrations** ran cleanly on MySQL (`studymate_ai`), verified with `SHOW TABLES`.
- **Laravel Scheduler (`php artisan schedule:list`)**: Verified `*/15 * * * * php artisan study:generate-notifications` registered cleanly.

---

## 3. Frontend Linting & Production Build

- **Oxlint (`npm --prefix frontend run lint`)**: **0 warnings, 0 errors** across `77` source files.
- **Vite Production Build (`npm --prefix frontend run build`)**: **Passed** (`2950` modules transformed in `1.02s`), generating code-split production chunks under `frontend/dist/` with zero chunk-size warnings.

---

## 4. Live Full-Stack Integration Tests (Vite Proxy → Laravel → MySQL)

Verified live HTTP calls through the Vite dev server (`http://127.0.0.1:5173`) proxied to Laravel (`http://127.0.0.1:8000`) connected to MySQL (`studymate_ai`):
- Frontend SPA HTML served with `HTTP 200`.
- Registration (`POST /api/v1/auth/register`), Subject creation (`POST /api/v1/subjects`), Task creation + status update (`Completed`), Study Session creation (`09:00–10:30`, `1.5h`), Dashboard check (`overall_progress_percentage=100`, `weekly_study_hours=1.5`), Progress check (`total_study_hours=1.5`), Notification sync (`2` notifications generated, `read-all`), and Logout (`success=true`).
- AI Study Plan without server key cleanly returned `503` (confirming no fake AI fallback), while saving/listing/deleting structured plans and `403` cross-user protection passed against MySQL.
- Temporary verification records were cleaned up from MySQL after testing.

---

## 5. Browser DevTools Inspection Note

- Automated Chrome DevTools browser driving (`browser` subagent) could not attach because Google Chrome remote debugging (`DevToolsActivePort`) was not enabled in the host environment. Interactive visual walkthrough in Chrome (`http://localhost:5173`) should be performed manually after configuring `AI_API_KEY` in `backend/.env` if live Gemini/OpenAI generation is being demonstrated.

