import { Link } from 'react-router-dom';
import type {  WorkCard } from '../api/types';

export default function WorkHeader({ work }: { work: WorkCard }) {
  return (
    <article className="flex flex-col rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <span className="text-xs font-medium uppercase tracking-wide text-brand-600">{work.genre.name}</span>
        <h1 className="mt-1 font-serif text-3xl font-bold">
            {work.title}
        </h1>
        <p className="text-sm text-slate-500">by <Link to={`/u/${work.author.username}`} className="hover:underline">{work.author.displayName}</Link></p>
        {work.synopsis && <p className="mt-2 text-sm text-slate-600">{work.synopsis}</p>}
        <div className="mt-auto flex gap-4 pt-3 text-xs text-slate-500">
            <span>{work.status}</span>
            <span>{new Date(work.createdAt).toLocaleDateString()}</span>
            {work.tags.map((tag) => (
                <span key={tag}>#{tag}</span>
            ))}
            <span>♥ {work.likeCount}</span>
            <span>{work.chapterCount} {work.chapterCount === 1 ? 'chapter' : 'chapters'}</span>
            <span>{work.authorFollowerCount} {work.authorFollowerCount === 1 ? 'follower' : 'followers'}</span>
        </div>
    </article>

  );
}