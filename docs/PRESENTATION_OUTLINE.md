# StudyMate AI — Final-Year Project Presentation Outline

## Slide 1: Title Slide
- **Title:** StudyMate AI — Personalized Academic Planning & Progress Tracking Platform
- **Tech Stack:** Laravel 13, React 19, Vite, Tailwind CSS, MySQL, Laravel Sanctum, Recharts, Gemini/OpenAI API

## Slide 2: Problem Statement
- Students manage courses, assignments, study schedules, and exam prep across disconnected tools.
- Lack of real-time visibility into weekly study hours, subject completion, and overdue work.
- Generic study timetables fail to account for exam dates, daily hour limits, and preparation levels.

## Slide 3: Project Objectives
- Centralize subject, task, and weekly study timetable management in one SaaS workspace.
- Automate deadline, session, and exam reminders without duplicate spam.
- Provide server-side AI-generated personalized study plans strictly bounded by the student's exam date.
- Deliver real-time analytics and progress tracking backed strictly by MySQL records.

## Slide 4: System Architecture
- **Decoupled SPA + REST API:**
  - Frontend: React 19 + Vite + Tailwind CSS + Axios + React Router + Recharts
  - Backend: Laravel 13 REST API (`Controllers/API`, `Services`, `FormRequests`, `Policies`, `Resources`)
  - Auth & Security: Laravel Sanctum Bearer tokens, Bcrypt hashing, policy-based ownership isolation, rate limiting, CORS
  - Database: MySQL (`studymate_ai`)

## Slide 5: Database Schema & Relationships
- Core tables: `users`, `subjects`, `tasks`, `study_sessions`, `study_plans`, `notifications`, `personal_access_tokens`
- Key integrity constraints: foreign key cascades, per-user unique `subject_code`, unique `dedup_key` on notifications, JSON storage for structured AI plans.

## Slide 6: Core Modules (1/2) — Authentication, Subjects & Tasks
- Sanctum auth flow (Register, Login, Forgot/Reset Password, Profile, Token-revoking Logout).
- Subject management with custom color tags, course codes, search, and subject-wise tasks.
- Task management with priorities (`Low`/`Medium`/`High`), statuses (`Pending`/`In Progress`/`Completed`), start/due dates, overdue detection, and multi-filter search.

## Slide 7: Core Modules (2/2) — Timetable, Dashboard & Progress
- Monday–Sunday interactive weekly study timetable with conflict/overlap detection.
- Student Dashboard & Progress Tracking with Recharts visualizations (Weekly Study Hours, Task Completion, Subject Progress, Monthly & Weekly Productivity) and study history.

## Slide 8: Advanced Feature — AI Study Plan Generator
- Inputs: Subject, Exam Date, Daily Hours, Topics, Preparation Level, Preferred Session Duration.
- Server-side AI call (key protected in `.env`), strict JSON schema & date-bound validation (`<= exam_date`), graceful failure handling.
- Outputs: Topic distribution, daily study/practice/revision sessions, break strategies, learning objectives, and final revision checklist saved to MySQL.

## Slide 9: Notification System & Laravel Scheduler
- 5 reminder types: Upcoming Deadlines, Overdue Tasks, Upcoming Sessions, Daily Reminder, Exam Reminder.
- Automated via `study:generate-notifications` scheduled every 15 minutes + database `dedup_key` deduplication.

## Slide 10: Security & Testing Summary
- **45 PHPUnit tests (`310` assertions)** passing across Auth, Subjects, Tasks, Timetable, Dashboard, AI Planner, Progress, and Notifications.
- Laravel Pint (`passed`), Oxlint (`0 errors, 0 warnings`), Vite production build (`passed`).
- Live Vite Proxy -> Laravel -> MySQL end-to-end verification.

## Slide 11: Conclusion & Future Scope
- Delivers a production-ready, secure academic productivity system for students.
- Future enhancements: PDF/notes upload & RAG Q&A, AI flashcard/quiz generation, and Google Calendar sync.

