# StudyMate AI — REST API Documentation

**Base URL:** `/api` (Versioned endpoints under `/api/v1`)  
**Authentication:** `Authorization: Bearer <sanctum_token>`  
**Headers:** `Accept: application/json`, `Content-Type: application/json`

---

## Standard JSON Response Envelope

**Success:**
```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": {},
  "meta": {}
}
```

**Error (`401`, `403`, `404`, `405`, `422`, `429`, `500`, `502`, `503`):**
```json
{
  "success": false,
  "message": "Error summary",
  "errors": {
    "field": ["Validation message"]
  }
}
```

---

## 1. System & Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/hello` | Public | API smoke check returning project & Laravel version |
| `GET` | `/api/health` | Public | Application, PHP, Laravel & live MySQL connectivity status |
| `GET` | `/api/v1/health` | Public | Versioned health check endpoint |

---

## 2. Authentication & Profile
| Method | Endpoint | Auth | Rate Limit | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | `throttle:auth` (10/min) | Register student (`role` forced to `student`) & issue Bearer token |
| `POST` | `/api/v1/auth/login` | Public | `throttle:auth` (10/min) | Authenticate student & issue Bearer token |
| `POST` | `/api/v1/auth/forgot-password` | Public | `throttle:auth` (10/min) | Send password reset email pointing to `FRONTEND_URL/reset-password` |
| `POST` | `/api/v1/auth/reset-password` | Public | `throttle:auth` (10/min) | Reset password using token & revoke existing API tokens |
| `GET` | `/api/v1/auth/me` | Sanctum | `throttle:api` (60/min) | Get authenticated student (`UserResource`) |
| `GET` | `/api/v1/user` | Sanctum | `throttle:api` (60/min) | Alias of `/api/v1/auth/me` |
| `POST` | `/api/v1/auth/logout` | Sanctum | `throttle:api` (60/min) | Revoke current Sanctum personal access token |
| `GET` | `/api/v1/profile` | Sanctum | `throttle:api` (60/min) | Get authenticated student's profile |
| `PUT/PATCH` | `/api/v1/profile` | Sanctum | `throttle:api` (60/min) | Update `name`, `email`, `institution`, `study_goal` |
| `PUT` | `/api/v1/profile/password` | Sanctum | `throttle:api` (60/min) | Verify `current_password`, update password, revoke other tokens |

---

## 3. Subject Management
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/subjects?search=` | Sanctum | List owned subjects with `tasks_count` (searchable by name/code/description) |
| `POST` | `/api/v1/subjects` | Sanctum | Create subject (`subject_code` normalized uppercase & unique per user) |
| `GET` | `/api/v1/subjects/{subject}` | Sanctum | View owned subject with nested `tasks` (`403` if not owner) |
| `PUT/PATCH` | `/api/v1/subjects/{subject}` | Sanctum | Update owned subject (`403` if not owner) |
| `DELETE` | `/api/v1/subjects/{subject}` | Sanctum | Delete owned subject (`403` if not owner) |

---

## 4. Study Task Management
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/tasks` | Sanctum | List owned tasks (`?search=`, `?subject_id=`, `?status=`, `?priority=`, `?due=overdue\|today\|upcoming`) + `meta.summary` |
| `POST` | `/api/v1/tasks` | Sanctum | Create task (validates `subject_id` ownership, `due_date >= start_date`, priority & status enums) |
| `GET` | `/api/v1/tasks/{task}` | Sanctum | View owned task (`403` if not owner) |
| `PUT/PATCH` | `/api/v1/tasks/{task}` | Sanctum | Update owned task (`403` if not owner) |
| `PATCH` | `/api/v1/tasks/{task}/status` | Sanctum | Quick status update (`Pending`, `In Progress`, `Completed`) |
| `DELETE` | `/api/v1/tasks/{task}` | Sanctum | Delete owned task (`403` if not owner) |

---

## 5. Study Timetable
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/study-sessions` | Sanctum | List owned sessions (`?week_start=YYYY-MM-DD`, `?start_date=&end_date=`, `?study_date=`, `?subject_id=`) |
| `GET` | `/api/v1/study-sessions/today` | Sanctum | List today's scheduled sessions for authenticated student |
| `POST` | `/api/v1/study-sessions` | Sanctum | Create session (rejects `end_time <= start_time` and overlapping windows with `422`) |
| `GET` | `/api/v1/study-sessions/{study_session}` | Sanctum | View owned session (`403` if not owner) |
| `PUT/PATCH` | `/api/v1/study-sessions/{study_session}` | Sanctum | Update owned session with overlap check |
| `DELETE` | `/api/v1/study-sessions/{study_session}` | Sanctum | Delete owned session (`403` if not owner) |

---

## 6. Dashboard & Progress Analytics
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/dashboard` | Sanctum | Real summary metrics, 4 chart datasets, `upcoming_deadlines`, `todays_timetable`, and `recent_activities` |
| `GET` | `/api/v1/progress?subject_id=` | Sanctum | Overview counts, `monthly_summary`, `subject_progress`, `weekly_productivity`, `monthly_productivity`, `study_history` |

---

## 7. AI Study Plan Generator
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/study-plans` | Sanctum | List saved study plans for authenticated student |
| `POST` | `/api/v1/study-plans/generate` | Sanctum | Call server-side AI (`Gemini`/`OpenAI`), validate JSON & dates `<= exam_date` (`503` if key missing, `502` on invalid AI output) |
| `POST` | `/api/v1/study-plans` | Sanctum | Validate and persist generated study plan into MySQL |
| `GET` | `/api/v1/study-plans/{study_plan}` | Sanctum | View saved plan (`403` if not owner) |
| `DELETE` | `/api/v1/study-plans/{study_plan}` | Sanctum | Delete saved plan (`403` if not owner) |

---

## 8. Notifications
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/notifications` | Sanctum | Sync due reminders & list notifications (`?unread_only=1`, `?type=`) + `meta.unread_count` |
| `GET` | `/api/v1/notifications/unread-count` | Sanctum | Sync & return `{ unread_count }` |
| `POST` | `/api/v1/notifications/sync` | Sanctum | Generate deduplicated reminders on demand |
| `PATCH` | `/api/v1/notifications/read-all` | Sanctum | Mark all unread notifications for user as read |
| `PATCH` | `/api/v1/notifications/{notification}/read` | Sanctum | Mark single notification as read (`403` if not owner) |
| `DELETE` | `/api/v1/notifications/{notification}` | Sanctum | Delete notification (`403` if not owner) |

