/** FILE: pages/WorkDetail.tsx - one story: header card + chapter list (wireframe W04). */
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { WorkDetail as WorkDetailData } from '../api/types';
import WorkHeader from '../components/WorkHeader';
import {formatPrice} from '../utils/format';


export default function WorkDetail() {
  // useParams reads :workId from the URL (/works/1 -> '1'). It is always a string.
  const { workId } = useParams();
  const { data, isPending, isError, error } = useQuery({
    // The key includes workId: each work has its own cache entry.
    queryKey: ['work', workId],
    // Generic <WorkDetailData>: tells TypeScript what shape the answer has.
    queryFn: () => api.get<WorkDetailData>(`/works/${workId}`),
  });
    // Early returns: after these two lines TypeScript knows `data` exists.
    if (isPending) return <p className="text-slate-500">Loading story…</p>;
    if (isError) return <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error.message}</p>;

    return (
    <div className="space-y-6">
      <WorkHeader work={data.work} />

      <section>
        <h2 className="font-serif text-xl font-bold">Chapters</h2>
        {data.chapters.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No chapters yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {data.chapters.map((c) => (
              <li key={c.number}>
                <Link
                  to={`/works/${workId}/chapters/${c.number}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-slate-50"
                >
                  <span>{c.number}. {c.title}</span>
                  <span className="text-sm text-slate-500">
                    {c.isPaid && c.priceCents !== null ? formatPrice(c.priceCents) : 'Free'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}