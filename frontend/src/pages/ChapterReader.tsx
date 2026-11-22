/**
 * FILE: pages/ChapterReader.tsx - reads one chapter (wireframe W05).
 * The page has THREE outcomes for the same URL: loading, text (200), "locked" (403) or an error.
 * The server decides who may read; this page only shows what it was given.
 */
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { api, ApiError } from "../api/client";
import type { ChapterResponse, PayWallDetails } from "../api/types";
import { formatPrice } from "../utils/format";
import Breadcrumbs from "../components/Breadcrumbs";

export default function ChapterReader() {
  // Names come from the route path "/works/:workId/chapters/:number".
  const { workId, number } = useParams();

  const { data: workData } = useQuery({
    queryKey: ["work", workId],
    queryFn: () => api.get<{ work: { title: string } }>(`/works/${workId}`),
    enabled: !!workId,
    staleTime: 5 * 60 * 1000,
  });

  const { data, isPending, isError, error } = useQuery({
    queryKey: ["chapter", workId, number],
    queryFn: () =>
      api.get<ChapterResponse>(`/works/${workId}/chapters/${number}`),
    // A 403 will never succeed on retry, so don't repeat the request.
    retry: false,
  });

  if (isPending) return <p className="text-slate-500">Loading chapter...</p>;
  if (isError) {
    // 403 is not a failure: it means "buy this first". The server sent the price in error.details.
    if (error instanceof ApiError && error.status === 403) {
      // `details` is typed unknown (errors come in different shapes), so we tell TypeScript what this one contains.
      const details = error.details as PayWallDetails;
      return (
        <div className="flex justify-center px-6 pt-16">
          <div className="flex w-full max-w-md flex-col items-center gap-3 rounded-lg border border-slate-200 bg-white p-6 text-center">
            <h1 className="text-lg font-semibold">
              Chapter {details.chapterNumber} is locked
            </h1>
            <p className="text-slate-600">
              Price: {formatPrice(details.priceCents)}
            </p>

            {details.loginRequired ? (
              <Link to="/login" className="btn-secondary">
                Log in to continue
              </Link>
            ) : (
              <button disabled>Buy chapter (coming soon)</button>
            )}
          </div>
        </div>
      );
    }
    return (
      <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
        {error.message}
      </p>
    );
  }

  return (
    <article className="space-y-4">
      <Breadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: workData?.work.title ?? "Story", to: `/works/${workId}` },
          { label: `Chapter ${data.chapter.number}` },
        ]}
      />

      <h1 className="font-serif text-3xl font-bold">{data.chapter.title}</h1>
      <div className="whitespace-pre-line leading-relaxed">
        {data.chapter.content}
      </div>

      <nav className="flex items-center justify-between border-t border-slate-200 pt-4">
        {data.prevNumber !== null ? (
          <Link
            className="btn-secondary"
            to={`/works/${workId}/chapters/${data.prevNumber}`}
          >
            ← Previous
          </Link>
        ) : (
          <span />
        )}

        <Link className="btn-secondary" to={`/works/${workId}`}>
          All chapters
        </Link>

        {data.nextNumber !== null ? (
          <Link
            className="btn-secondary"
            to={`/works/${workId}/chapters/${data.nextNumber}`}
          >
            Next →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
