/** FILE: pages/NotFound.tsx - shown when the URL matches no route. */
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <h1 className="font-serif text-4xl font-bold text-slate-900">Page not found</h1>
      <p className="text-slate-600">The page you are looking for does not exist or has been moved.</p>
      <Link to="/" className="btn-primary inline-block">Back to Browse</Link>
    </div>
  );
}