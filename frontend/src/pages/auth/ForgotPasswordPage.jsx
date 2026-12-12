import { ArrowLeft, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import authService from '../../services/authService';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    setServerError('');
    setSuccessMessage('');

    if (!email.trim()) {
      setErrors({ email: 'Email address is required.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setSuccessMessage(
        res.message || 'If an account matches that email, a reset link has been sent.'
      );
    } catch (err) {
      if (err.errors) {
        setErrors(err.errors);
      }
      setServerError(err.message || 'Failed to request password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Forgot password
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Enter your email address and we will send you a password reset link.
        </p>
      </div>

      {successMessage && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
          <p className="font-medium">{successMessage}</p>
          <p className="mt-1 text-emerald-600">
            In local development (<code>MAIL_MAILER=log</code>), check{' '}
            <code>backend/storage/logs/laravel.log</code> for the reset link.
          </p>
        </div>
      )}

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
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors({});
          }}
          error={errors.email}
        />

        <Button type="submit" className="w-full" loading={submitting}>
          {!submitting && <Mail className="h-4 w-4" />}
          {submitting ? 'Sending reset link...' : 'Send Reset Link'}
        </Button>
      </form>

      <div className="mt-6 flex items-center justify-between text-xs">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>

        <Link to="/reset-password" className="font-medium text-indigo-600 hover:text-indigo-700">
          Have a reset token?
        </Link>
      </div>
    </div>
  );
}

