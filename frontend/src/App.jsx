import { Loader2 } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GuestRoute } from './components/auth/GuestRoute';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { AuthLayout } from './layouts/AuthLayout';
import { MainLayout } from './layouts/MainLayout';
import { NotFoundPage } from './pages/NotFoundPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const SubjectsPage = lazy(() =>
  import('./pages/SubjectsPage').then((m) => ({ default: m.SubjectsPage }))
);
const SubjectDetailsPage = lazy(() =>
  import('./pages/SubjectDetailsPage').then((m) => ({ default: m.SubjectDetailsPage }))
);
const TasksPage = lazy(() =>
  import('./pages/TasksPage').then((m) => ({ default: m.TasksPage }))
);
const TimetablePage = lazy(() =>
  import('./pages/TimetablePage').then((m) => ({ default: m.TimetablePage }))
);
const AiPlannerPage = lazy(() =>
  import('./pages/AiPlannerPage').then((m) => ({ default: m.AiPlannerPage }))
);
const AiAssistantPage = lazy(() =>
  import('./pages/AiAssistantPage').then((m) => ({ default: m.AiAssistantPage }))
);
const AiRecommendationsPage = lazy(() =>
  import('./pages/AiRecommendationsPage').then((m) => ({
    default: m.AiRecommendationsPage,
  }))
);
const AiQuizPage = lazy(() =>
  import('./pages/AiQuizPage').then((m) => ({ default: m.AiQuizPage }))
);
const AiSummarizerPage = lazy(() =>
  import('./pages/AiSummarizerPage').then((m) => ({ default: m.AiSummarizerPage }))
);
const ProgressPage = lazy(() =>
  import('./pages/ProgressPage').then((m) => ({ default: m.ProgressPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const SystemStatusPage = lazy(() =>
  import('./pages/SystemStatusPage').then((m) => ({ default: m.SystemStatusPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);

function RouteLoader() {
  return (
    <div className="flex items-center justify-center py-24">
      <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Loading page...</span>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <AppProvider>
            <Suspense fallback={<RouteLoader />}>
              <Routes>
                {/* Guest-only authentication routes */}
                <Route element={<GuestRoute />}>
                  <Route element={<AuthLayout />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                  </Route>
                </Route>

                {/* Authenticated application routes */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<MainLayout />}>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/subjects" element={<SubjectsPage />} />
                    <Route path="/subjects/:id" element={<SubjectDetailsPage />} />
                    <Route path="/tasks" element={<TasksPage />} />
                    <Route path="/timetable" element={<TimetablePage />} />
                    <Route path="/ai-planner" element={<AiPlannerPage />} />
                    <Route path="/ai-assistant" element={<AiAssistantPage />} />
                    <Route path="/ai-recommendations" element={<AiRecommendationsPage />} />
                    <Route path="/ai-quiz" element={<AiQuizPage />} />
                    <Route path="/ai-summarizer" element={<AiSummarizerPage />} />
                    <Route path="/progress" element={<ProgressPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/system" element={<SystemStatusPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/analytics" element={<Navigate to="/progress" replace />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Route>
              </Routes>
            </Suspense>
          </AppProvider>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
