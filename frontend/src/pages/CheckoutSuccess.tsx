import { Link, useSearchParams } from 'react-router-dom';

export default function CheckoutSuccess() {
  const [params] = useSearchParams();
  const workId = params.get('workId');
  const chapter = params.get('chapter');

  return (
    <section className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center">
      <h1 className="font-serif text-2xl font-bold">Payment received</h1>
      <p className="mt-2 text-slate-600">Thank you! The chapter is now yours.</p>
      <p className="mt-1 text-xs text-slate-500">
        If it still looks locked, wait a few seconds and reload: your purchase is being confirmed.
      </p>
      {workId && chapter && (
        <Link className="btn-primary mt-6" to={`/works/${workId}/chapters/${chapter}`}>
          Read the chapter
        </Link>
      )}
    </section>
  );
}