# StudyMate AI

**StudyMate AI** is a full-stack, AI-assisted academic planning and productivity web application built with **Laravel 13**, **React 19**, **Vite**, **Tailwind CSS v4**, **MySQL**, **Laravel Sanctum**, **Axios**, and **Recharts**.

---

## Project Abstract

Students frequently juggle multiple courses, overlapping assignment deadlines, inconsistent study routines, and last-minute exam preparation without unified visibility into their workload or time allocation. **StudyMate AI** addresses these challenges through an integrated, data-driven learning workspace that combines structured subject organization, task and deadline tracking, conflict-free weekly study scheduling, real-time academic analytics, automated reminder notifications, and a server-side AI Study Plan Generator.

Built on a decoupled RESTful architecture, the backend (`Laravel 13.46` + `PHP 8.5` + `MySQL`) enforces strict authentication via Laravel Sanctum Bearer tokens, server-side request validation, policy-based user data isolation, and secure server-side AI integration (supporting Google Gemini and OpenAI JSON generation without exposing API keys). The frontend (`React 19` + `Vite 8` + `Tailwind CSS 4`) delivers a responsive SaaS interface with route-level code splitting, centralized Axios error handling, interactive Recharts visualizations, and real-time database-backed statistics.

---

## Technology Stack

| Layer | Technology | Version / Notes |
| --- | --- | --- |
| **Backend Framework** | Laravel | `13.46.0` (REST API + Sanctum + Scheduler) |
| **Language** | PHP | `8.5.13` |
| **Database** | MySQL / MariaDB | `10.11.19-MariaDB` (`studymate_ai`) |
| **Authentication** | Laravel Sanctum | `4.5.0` (Bearer Personal Access Tokens) |
| **Frontend Framework** | React.js + Vite | `19.3.1` + `8.4.2` |
| **Styling** | Tailwind CSS | `^4.3.5` (`@tailwindcss/vite`) |
| **Routing & HTTP** | React Router DOM + Axios | `7.18.7` + `1.22.0` |
| **Charts & Icons** | Recharts + Lucide React | Interactive analytics & SaaS icons |

---

## Module Descriptions

1. **Authentication & Student Profile (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/profile`)**
   - Student registration (enforcing `student` role server-side), secure Bcrypt password hashing, login with Sanctum token issuance, token-revoking logout, forgot/reset password flow, and self-service profile & password management.
2. **Subject Management (`/subjects`, `/subjects/:id`)**
   - Full CRUD for student courses with unique per-user subject codes (`CS201`, `MATH101`), custom color tags, descriptions, server-side search, task counts, and subject detail views displaying subject-wise tasks.
3. **Study Task Management (`/tasks`)**
   - Complete CRUD and inline status updates (`Pending`, `In Progress`, `Completed`) with `Low` / `Medium` / `High` priorities, start and due dates, overdue detection, multi-criteria filtering (search, subject, status, priority, due state), and live KPI summary counts.
4. **Weekly Study Timetable (`/timetable`)**
   - Responsive Monday–Sunday hourly calendar grid (desktop) and stacked daily agenda (mobile), previous/next week and Today navigation, subject filtering, Today's Schedule panel, invalid time-range prevention, and strict server-side overlap detection.
5. **Student Dashboard (`/`)**
   - Real-time overview displaying 8 live KPI cards (subjects, total/completed/pending/in-progress tasks, weekly study hours, overall progress %, upcoming deadlines), 4 Recharts visualizations (Weekly Study Hours, Task Completion, Subject Progress, Productivity), Upcoming Deadlines, Today's Timetable, and Recent Activity.
6. **AI Study Plan Generator (`/ai-planner`)**
   - Server-side AI integration (`Gemini` / `OpenAI`) generating structured JSON study plans from student inputs (subject, exam date, daily hours, topics, preparation level, session length) including topic distribution, daily schedules with learning objectives, study/practice/revision blocks, break recommendations, and a final revision schedule—strictly bounded on or before `exam_date` and persisted in MySQL.
7. **Academic Progress Tracking (`/progress`)**
   - Cumulative and period-based analytics tracking actual study hours, weekly and monthly productivity charts, monthly summary metrics, subject-wise completion cards, and filterable study history.
8. **Notifications & Scheduled Reminders (`/notifications` + Header Bell)**
   - Automated reminder generation across 5 types (`upcoming_task_deadline`, `overdue_task`, `upcoming_study_session`, `daily_study_reminder`, `exam_reminder`) with unique database deduplication keys, Laravel Scheduler command (`study:generate-notifications` every 15 minutes), live unread bell badge, mark-as-read, mark-all-read, and delete actions.
9. **System Diagnostics (`/system`)**
   - Live `/api/hello` and `/api/v1/health` verification displaying Laravel/PHP versions, MySQL connectivity, and measured API response latency chart.

---

## Documentation Index

- [Database Schema Documentation](docs/DATABASE_SCHEMA.md)
- [API Endpoint Documentation](docs/API_DOCUMENTATION.md)
- [Installation & Deployment Guide](docs/INSTALLATION_AND_DEPLOYMENT.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [Final-Year Project Presentation Outline](docs/PRESENTATION_OUTLINE.md)

