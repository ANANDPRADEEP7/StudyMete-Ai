import { KeyRound, LogOut, Save, Shield, User } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { FormField } from '../components/ui/FormField';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../hooks/useAuth';

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateProfile, updatePassword, logout } = useAuth();

  const [profileForm, setProfileForm] = useState(() => ({
    name: user?.name || '',
    email: user?.email || '',
    institution: user?.institution || '',
    study_goal: user?.study_goal || '',
  }));
  const [profileErrors, setProfileErrors] = useState({});
  const [profileStatus, setProfileStatus] = useState({ type: '', text: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordStatus, setPasswordStatus] = useState({ type: '', text: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const [loggingOut, setLoggingOut] = useState(false);

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileErrors({});
    setProfileStatus({ type: '', text: '' });

    setSavingProfile(true);
    try {
      const res = await updateProfile({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
        institution: profileForm.institution.trim() || null,
        study_goal: profileForm.study_goal.trim() || null,
      });
      setProfileStatus({
        type: 'success',
        text: res.message || 'Profile updated successfully.',
      });
    } catch (err) {
      if (err.errors) {
        setProfileErrors(err.errors);
      }
      setProfileStatus({
        type: 'error',
        text: err.message || 'Could not update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordErrors({});
    setPasswordStatus({ type: '', text: '' });

    if (passwordForm.password !== passwordForm.password_confirmation) {
      setPasswordErrors({
        password_confirmation: 'Password confirmation does not match.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await updatePassword(passwordForm);
      setPasswordForm({
        current_password: '',
        password: '',
        password_confirmation: '',
      });
      setPasswordStatus({
        type: 'success',
        text: res.message || 'Password updated successfully.',
      });
    } catch (err) {
      if (err.errors) {
        setPasswordErrors(err.errors);
      }
      setPasswordStatus({
        type: 'error',
        text: err.message || 'Could not update password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const initials = (user?.name || 'S')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="space-y-6">
      {/* Account summary banner */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-xs">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">{user?.name}</h2>
                <StatusBadge tone="indigo">
                  <Shield className="h-3 w-3" />
                  {user?.role || 'student'}
                </StatusBadge>
              </div>
              <p className="text-xs text-slate-500">{user?.email}</p>
              {user?.created_at && (
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Member since {new Date(user.created_at).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            loading={loggingOut}
            onClick={handleLogout}
          >
            {!loggingOut && <LogOut className="h-3.5 w-3.5" />}
            Sign Out
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile details form */}
        <Card>
          <CardHeader
            title="Profile Information"
            description="Update your personal details and academic focus."
            action={<User className="h-4 w-4 text-slate-400" />}
          />
          <CardContent>
            {profileStatus.text && (
              <div
                className={`mb-4 rounded-lg border px-3.5 py-2.5 text-xs ${
                  profileStatus.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {profileStatus.text}
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-4" noValidate>
              <FormField
                id="profile_name"
                name="name"
                label="Full name"
                value={profileForm.name}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, name: e.target.value }))
                }
                error={profileErrors.name}
              />

              <FormField
                id="profile_email"
                name="email"
                type="email"
                label="Email address"
                value={profileForm.email}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, email: e.target.value }))
                }
                error={profileErrors.email}
              />

              <FormField
                id="profile_institution"
                name="institution"
                label="School / University"
                placeholder="e.g., IIT Delhi"
                value={profileForm.institution}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, institution: e.target.value }))
                }
                error={profileErrors.institution}
              />

              <FormField
                id="profile_study_goal"
                name="study_goal"
                label="Study focus / Goal"
                placeholder="e.g., Algorithms & Machine Learning"
                value={profileForm.study_goal}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, study_goal: e.target.value }))
                }
                error={profileErrors.study_goal}
              />

              <Button type="submit" loading={savingProfile}>
                {!savingProfile && <Save className="h-4 w-4" />}
                {savingProfile ? 'Saving changes...' : 'Save Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Password update form */}
        <Card>
          <CardHeader
            title="Change Password"
            description="Keep your account secure with a strong password."
            action={<KeyRound className="h-4 w-4 text-slate-400" />}
          />
          <CardContent>
            {passwordStatus.text && (
              <div
                className={`mb-4 rounded-lg border px-3.5 py-2.5 text-xs ${
                  passwordStatus.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {passwordStatus.text}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
              <FormField
                id="current_password"
                name="current_password"
                type="password"
                label="Current password"
                autoComplete="current-password"
                value={passwordForm.current_password}
                onChange={(e) =>
                  setPasswordForm((prev) => ({
                    ...prev,
                    current_password: e.target.value,
                  }))
                }
                error={passwordErrors.current_password}
              />

              <FormField
                id="new_password"
                name="password"
                type="password"
                label="New password"
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
                value={passwordForm.password}
                onChange={(e) =>
                  setPasswordForm((prev) => ({ ...prev, password: e.target.value }))
                }
                error={passwordErrors.password}
              />

              <FormField
                id="new_password_confirmation"
                name="password_confirmation"
                type="password"
                label="Confirm new password"
                autoComplete="new-password"
                value={passwordForm.password_confirmation}
                onChange={(e) =>
                  setPasswordForm((prev) => ({
                    ...prev,
                    password_confirmation: e.target.value,
                  }))
                }
                error={passwordErrors.password_confirmation}
              />

              <Button type="submit" loading={savingPassword}>
                {!savingPassword && <KeyRound className="h-4 w-4" />}
                {savingPassword ? 'Updating password...' : 'Update Password'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
