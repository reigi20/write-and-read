import { Link, useSearchParams } from 'react-router-dom';

export default function CheckoutCancel() {
  const [params] = useSearchParams();
  const workId = params.get('workId');
  const chapter = params.get('chapter');

  return (
    <section className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center">
      <h1 className="font-serif text-2xl font-bold">Payment cancelled</h1>
      <p className="mt-2 text-slate-600">You have not been charged.</p>
      
      <Link className='btn-secondary' to={`/works/${workId}/chapters/${chapter}`}>Back to chapter</Link>
      <Link className='btn-secondary' to={`/`}>Back to Home</Link>
    </section>
  );
}