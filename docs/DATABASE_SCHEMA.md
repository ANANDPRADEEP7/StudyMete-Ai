# StudyMate AI — Database Schema Documentation

**Database Engine:** MySQL / MariaDB (`studymate_ai`, `utf8mb4_unicode_ci`)

---

## Entity Relationship Summary

- `users` **1 : N** `subjects` (cascade on delete)
- `users` **1 : N** `tasks` (cascade on delete)
- `subjects` **1 : N** `tasks` (cascade on delete)
- `users` **1 : N** `study_sessions` (cascade on delete)
- `subjects` **1 : N** `study_sessions` (cascade on delete)
- `users` **1 : N** `study_plans` (cascade on delete)
- `subjects` **1 : N** `study_plans` (set null on delete, optional link)
- `users` **1 : N** `notifications` (cascade on delete)

---

## Application Tables

### 1. `users`
| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `bigint unsigned` | PK, Auto Increment | — |
| `name` | `varchar(255)` | Not Null | Student full name |
| `email` | `varchar(255)` | Unique, Not Null | Login identifier |
| `role` | `varchar(32)` | Default `'student'` | Enforced server-side |
| `institution` | `varchar(255)` | Nullable | School / University |
| `study_goal` | `varchar(255)` | Nullable | Academic focus |
| `email_verified_at` | `timestamp` | Nullable | — |
| `password` | `varchar(255)` | Not Null | Bcrypt hashed |
| `remember_token` | `varchar(100)` | Nullable | — |
| `created_at` / `updated_at` | `timestamp` | Nullable | Timestamps |

### 2. `subjects`
| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `bigint unsigned` | PK, Auto Increment | — |
| `user_id` | `bigint unsigned` | FK -> `users.id` (`CASCADE`) | Owner student |
| `subject_name` | `varchar(120)` | Not Null | Course title |
| `subject_code` | `varchar(30)` | Not Null, Unique per `user_id` | Normalized uppercase |
| `description` | `text` | Nullable | Syllabus / notes |
| `color` | `varchar(20)` | Default `'#4f46e5'` | Hex color tag |
| `created_at` / `updated_at` | `timestamp` | Nullable | Timestamps |

**Indexes:** `UNIQUE(user_id, subject_code)`, `INDEX(user_id, subject_name)`

### 3. `tasks`
| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `bigint unsigned` | PK, Auto Increment | — |
| `user_id` | `bigint unsigned` | FK -> `users.id` (`CASCADE`) | Owner student |
| `subject_id` | `bigint unsigned` | FK -> `subjects.id` (`CASCADE`) | Parent subject |
| `title` | `varchar(180)` | Not Null | Task title |
| `description` | `text` | Nullable | Task notes |
| `start_date` | `date` | Nullable | Optional start date |
| `due_date` | `datetime` | Nullable | Deadline date |
| `priority` | `varchar(20)` | Default `'Medium'` | `Low`, `Medium`, `High` |
| `status` | `varchar(30)` | Default `'Pending'` | `Pending`, `In Progress`, `Completed` |
| `created_at` / `updated_at` | `timestamp` | Nullable | Timestamps |

**Indexes:** `INDEX(user_id, subject_id)`, `INDEX(subject_id, status)`

### 4. `study_sessions`
| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `bigint unsigned` | PK, Auto Increment | — |
| `user_id` | `bigint unsigned` | FK -> `users.id` (`CASCADE`) | Owner student |
| `subject_id` | `bigint unsigned` | FK -> `subjects.id` (`CASCADE`) | Linked subject |
| `study_date` | `date` | Not Null | Session date (`YYYY-MM-DD`) |
| `start_time` | `time` | Not Null | Start time (`HH:MM:SS`) |
| `end_time` | `time` | Not Null | Must be `> start_time` |
| `topic` | `varchar(180)` | Not Null | Study topic |
| `notes` | `text` | Nullable | Session notes |
| `created_at` / `updated_at` | `timestamp` | Nullable | Timestamps |

**Indexes:** `INDEX(user_id, study_date, start_time)`, `INDEX(subject_id)`

### 5. `study_plans`
| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `bigint unsigned` | PK, Auto Increment | — |
| `user_id` | `bigint unsigned` | FK -> `users.id` (`CASCADE`) | Owner student |
| `subject_id` | `bigint unsigned` | Nullable FK -> `subjects.id` (`SET NULL`) | Optional subject link |
| `subject_name` | `varchar(120)` | Not Null | Planned subject |
| `start_date` | `date` | Not Null | Plan generation date |
| `exam_date` | `date` | Not Null | Target exam date |
| `available_hours_per_day` | `decimal(4,2)` | Not Null | `0.5` – `16.0` |
| `topics` | `json` | Not Null | Array of topic strings |
| `preparation_level` | `varchar(30)` | Not Null | `Beginner`, `Intermediate`, `Advanced` |
| `preferred_session_duration` | `smallint unsigned` | Not Null | Minutes (`15` – `240`) |
| `plan_title` | `varchar(180)` | Not Null | AI plan title |
| `summary` | `text` | Nullable | Plan overview |
| `break_strategy` | `text` | Nullable | Break recommendation |
| `plan_data` | `json` | Not Null | `topic_distribution`, `daily_schedules`, `final_revision_schedule`, `study_tips` |
| `ai_provider` | `varchar(40)` | Nullable | `gemini` or `openai` |
| `ai_model` | `varchar(80)` | Nullable | Model identifier |
| `created_at` / `updated_at` | `timestamp` | Nullable | Timestamps |

**Indexes:** `INDEX(user_id, exam_date)`

### 6. `notifications`
| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `bigint unsigned` | PK, Auto Increment | — |
| `user_id` | `bigint unsigned` | FK -> `users.id` (`CASCADE`) | Recipient student |
| `type` | `varchar(50)` | Not Null | 5 supported reminder types |
| `title` | `varchar(180)` | Not Null | Notification heading |
| `message` | `text` | Not Null | Descriptive message |
| `action_url` | `varchar(255)` | Nullable | Target frontend route |
| `reference_type` | `varchar(60)` | Nullable | `StudyTask`, `StudySession`, `StudyPlan`, `DailyReminder` |
| `reference_id` | `bigint unsigned` | Nullable | Source record ID |
| `reminder_date` | `date` | Not Null | Reminder calendar date |
| `dedup_key` | `varchar(140)` | Unique, Not Null | Prevents duplicate daily alerts |
| `is_read` | `tinyint(1)` | Default `0` | Read flag |
| `read_at` | `timestamp` | Nullable | Timestamp marked read |
| `created_at` / `updated_at` | `timestamp` | Nullable | Timestamps |

**Indexes:** `UNIQUE(dedup_key)`, `INDEX(user_id, is_read, created_at)`, `INDEX(user_id, type)`

---

## Laravel Support Tables
- `personal_access_tokens` (Sanctum API tokens)
- `password_reset_tokens` (Password reset flow)
- `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`

