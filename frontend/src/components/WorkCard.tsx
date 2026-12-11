/** FILE: components/WorkCard.tsx - one story in the catalogue grid. Receives the data as a prop and only draws it. */
import { Link } from "react-router-dom";
import type { WorkCard as WorkCardData } from "../api/types";

export default function WorkCard({ work }: { work: WorkCardData }) {
  return (
    <article className="flex flex-col rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      {work.coverUrl ? (
        <Link to={`/works/${work.id}`} className="shadow-md hover:shadow-xl">
          <img
            src={work.coverUrl}
            alt={`Cover of ${work.title}`}
            loading="lazy"
            className="aspect-[3/4] w-full rounded-md object-cover"
          />
        </Link>
      ) : (
        <div className="aspect-[3/4] w-full rounded-md bg-slate-200" />
      )}
      <span className="text-xs font-medium uppercase tracking-wide text-brand-600">
        {work.genre.name}
      </span>
      <h3 className="mt-1 font-serif text-lg font-bold">
        <Link to={`/works/${work.id}`} className="hover:underline">
          {work.title}
        </Link>
      </h3>
      <p className="text-sm text-slate-500">
        by{" "}
        <Link to={`/u/${work.author.username}`} className="hover:underline">
          {work.author.displayName}
        </Link>
      </p>
      {work.synopsis && (
        <p className="mt-2 line-clamp-3 text-sm text-slate-600">
          {work.synopsis}
        </p>
      )}
      <div className="mt-auto flex gap-4 pt-3 text-xs text-slate-500">
        <span>♥ {work.likeCount}</span>
        <span>
          {work.chapterCount} {work.chapterCount === 1 ? "chapter" : "chapters"}
        </span>
        <span>
          {work.authorFollowerCount}{" "}
          {work.authorFollowerCount === 1 ? "follower" : "followers"}
        </span>
      </div>
    </article>
  );
}
