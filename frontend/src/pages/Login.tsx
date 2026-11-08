/** FILE: pages/Login.tsx - login form. Pattern: local state per field, `busy` to block double clicks, `error` to show the server's message. */
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    // e.preventDefault(): stop the browser from reloading the page on submit.
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      // `from` was set by ProtectedRoute: send the user back to the page they originally wanted.
      navigate((location.state as { from?: string } | null)?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      // finally runs on success AND failure, so the button never stays blocked.
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="font-serif text-2xl font-bold">Log in</h1>
      <form onSubmit={onSubmit} className="mt-4 space-y-4" noValidate>
        <Field label="Email" id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <button className="btn-primary w-full" disabled={busy || !email || !password}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        New here? <Link to="/register" className="text-brand-700 underline">Create an account</Link>
      </p>
    </section>
  );
}
