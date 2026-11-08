/**
 * FILE: components/ProtectedRoute.tsx - guards the pages that need a login.
 * It renders <Outlet />, the place where the child route's page goes, only if someone is logged in.
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  // While the stored token is still being checked at page load, don't redirect yet: it would kick out logged-in users on refresh.
  if (loading) return <p className="p-8 text-center text-slate-500">Loading…</p>;
  // `replace` removes this URL from the history so "Back" doesn't bounce the user back here.
  // `state.from` remembers where they wanted to go, so Login can send them there afterwards.
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
