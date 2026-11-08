/**
 * FILE: pages/Home.tsx - catalogue: search box, genre filter, sort and pages (wireframe W01).
 * The filters live in state (useState); the query key includes them, so TanStack refetches
 * automatically whenever one changes.
 */
import { useQuery } from '@tanstack/react-query';
import { useState, type ChangeEvent } from 'react';
import { api } from '../api/client';
import type { Genre, Paginated, WorkCard as WorkCardData, WorkSort } from '../api/types';
import WorkCard from '../components/WorkCard';

export default function Home() {
  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const [sort, setSort] = useState<WorkSort>('likes');
  const [page, setPage] = useState(1);

  const genres = useQuery({
    queryKey: ['genres'],
    queryFn: () => api.get<{ items: Genre[] }>('/genres'),
    // Genres never change, so keep them forever (staleTime: Infinity) instead of refetching.
    staleTime: Infinity,
  });
  const works = useQuery({
    // The filter values are inside the key: a different search = a different cache entry.
    queryKey: ['works', { q, genre, sort, page }],
    queryFn: () => api.get<Paginated<WorkCardData>>('/works', { q, genre, sort, page, limit: 12 }),
    // Keep showing the previous results while the new ones load, so the grid doesn't flash empty.
    placeholderData: (prev) => prev,
  });

  // Any filter change goes back to page 1 (page 5 of the old search may not exist in the new one).
  const reset =
    (setter: (value: string) => void) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setter(e.target.value);
      setPage(1);
    };

  return (
    <div>
      <h1 className="font-serif text-3xl font-bold">Discover stories</h1>
      <p className="mt-1 text-slate-500">Read free chapters, follow writers and unlock the rest chapter by chapter.</p>

      <form className="mt-6 flex flex-wrap gap-3" role="search" onSubmit={(e) => e.preventDefault()}>
        <input className="input max-w-xs" type="search" placeholder="Search title or synopsis" aria-label="Search" value={q} onChange={reset(setQ)} />
        <select className="input max-w-[12rem]" aria-label="Genre" value={genre} onChange={reset(setGenre)}>
          <option value="">All genres</option>
          {genres.data?.items.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select className="input max-w-[12rem]" aria-label="Sort by" value={sort} onChange={reset((v) => setSort(v as WorkSort))}>
          <option value="likes">Most liked</option>
          <option value="followers">Most followed authors</option>
          <option value="recent">Newest</option>
        </select>
      </form>
      
      <div className="mt-6" aria-live="polite">
        {works.isPending && <p className="text-slate-500">Loading stories…</p>}
        {works.isError && (
          <p className="rounded-md bg-red-50 p-3 text-sm text-red-700" role="alert">
            {works.error.message} <button className="underline" onClick={() => works.refetch()}>Retry</button>
          </p>
        )}
        {works.data?.items.length === 0 && <p className="text-slate-500">No stories match your search yet.</p>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {works.data?.items.map((w) => <WorkCard key={w.id} work={w} />)}
        </div>
        {works.data && works.data.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3 text-sm">
            <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {works.data.page} of {works.data.totalPages}</span>
            <button className="btn-secondary" disabled={page >= works.data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
