import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { useAuth } from '../../hooks/useAuth';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    institution: '',
    study_goal: '',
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
    if (form.name.trim().length < 2) clientErrors.name = 'Full name must be at least 2 characters.';
    if (!form.email.trim()) clientErrors.email = 'Email address is required.';
    if (form.password.length < 8) {
      clientErrors.password = 'Password must be at least 8 characters.';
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
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        institution: form.institution.trim() || null,
        study_goal: form.study_goal.trim() || null,
        password: form.password,
        password_confirmation: form.password_confirmation,
      });
      navigate('/', { replace: true });
    } catch (err) {
      if (err.errors) {
        setErrors(err.errors);
      }
      setServerError(err.message || 'Unable to register account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Create student account
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Get started with StudyMate AI in seconds.
        </p>
      </div>

      {serverError && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormField
          id="name"
          name="name"
          label="Full name"
          placeholder="Aarav Sharma"
          autoComplete="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
        />

        <FormField
          id="email"
          name="email"
          type="email"
          label="Email address"
          placeholder="you@university.edu"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="institution"
            name="institution"
            label="School / University (optional)"
            placeholder="e.g., IIT Delhi"
            value={form.institution}
            onChange={handleChange}
            error={errors.institution}
          />
          <FormField
            id="study_goal"
            name="study_goal"
            label="Study focus (optional)"
            placeholder="e.g., Computer Science"
            value={form.study_goal}
            onChange={handleChange}
            error={errors.study_goal}
          />
        </div>

        <FormField
          id="password"
          name="password"
          type="password"
          label="Password"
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
          label="Confirm password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          value={form.password_confirmation}
          onChange={handleChange}
          error={errors.password_confirmation}
        />

        <Button type="submit" className="w-full" loading={submitting}>
          {!submitting && <UserPlus className="h-4 w-4" />}
          {submitting ? 'Creating account...' : 'Create Account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}

