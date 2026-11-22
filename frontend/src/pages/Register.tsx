/** FILE: pages/Register.tsx - sign-up form. Same pattern as Login.tsx; register() also logs the new user in. */
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import type { FieldError } from '../api/types';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setBusy(true);
    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (err) {
      if (!(err instanceof ApiError)) {
        setError('Something went wrong');
      } else if (Array.isArray(err.details)) {
        setFieldErrors(Object.fromEntries((err.details as FieldError[]).map((d) => [d.field, d.message])));
      } else if ((err.details as { field?: string } | undefined)?.field) {
        setFieldErrors({ [(err.details as { field: string }).field]: err.message });
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="font-serif text-2xl font-bold">Create your account</h1>
      <form onSubmit={onSubmit} className="mt-4 space-y-4" noValidate>
        <Field label="Username" id="username" autoComplete="username" value={form.username} onChange={set('username')} error={fieldErrors.username} />
        <Field label="Email" id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={fieldErrors.email} />
        <Field label="Password (min. 8 characters)" id="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={fieldErrors.password} />
        {error && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Register'}</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        Already registered? <Link to="/login" className="text-brand-700 underline">Log in</Link>
      </p>
    </section>
  );
}
