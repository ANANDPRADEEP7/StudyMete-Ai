import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import authService from '../../services/authService';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    token: searchParams.get('token') || '',
    email: searchParams.get('email') || '',
    password: '',
    password_confirmation: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    setServerError('');

    const clientErrors = {};
    if (!form.token.trim()) clientErrors.token = 'Reset token is required.';
    if (!form.email.trim()) clientErrors.email = 'Email address is required.';
    if (form.password.length < 8) {
      clientErrors.password = 'New password must be at least 8 characters.';
    }
    if (form.password !== form.password_confirmation) {
      clientErrors.password_confirmation = 'Password confirmation does not match.';
    }

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.resetPassword({
        token: form.token.trim(),
        email: form.email.trim(),
        password: form.password,
        password_confirmation: form.password_confirmation,
      });

      navigate('/login', {
        replace: true,
        state: { message: res.message || 'Your password has been reset. Please sign in.' },
      });
    } catch (err) {
      if (err.errors) {
        setErrors(err.errors);
      }
      setServerError(err.message || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Reset password
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Enter your reset token and choose a new password.
        </p>
      </div>

      {serverError && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormField
          id="email"
          name="email"
          type="email"
          label="Email address"
          placeholder="you@university.edu"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />

        <FormField
          id="token"
          name="token"
          label="Reset token"
          placeholder="Paste token from reset email"
          value={form.token}
          onChange={handleChange}
          error={errors.token}
        />

        <FormField
          id="password"
          name="password"
          type="password"
          label="New password"
          placeholder="Minimum 8 characters"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />

        <FormField
          id="password_confirmation"
          name="password_confirmation"
          type="password"
          label="Confirm new password"
          placeholder="Re-enter your new password"
          autoComplete="new-password"
          value={form.password_confirmation}
          onChange={handleChange}
          error={errors.password_confirmation}
        />

        <Button type="submit" className="w-full" loading={submitting}>
          {!submitting && <KeyRound className="h-4 w-4" />}
          {submitting ? 'Resetting password...' : 'Reset Password'}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

