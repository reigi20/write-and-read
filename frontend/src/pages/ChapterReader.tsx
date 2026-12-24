/**
 * FILE: pages/ChapterReader.tsx - reads one chapter (wireframe W05).
 * The page has THREE outcomes for the same URL: loading, text (200), "locked" (403) or an error.
 * The server decides who may read; this page only shows what it was given.
 */
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { api, ApiError } from "../api/client";
import type { ChapterResponse, PayWallDetails, WorkDetail as WorkDetailData} from "../api/types";
import { formatPrice } from "../utils/format";
import Breadcrumbs from "../components/Breadcrumbs";
import ReactMarkdown from 'react-markdown';
import Comments from "../components/Comments";

function ChapterNav({
  workId,
  prevNumber,
  nextNumber,
}: {
  workId: string;
  prevNumber: number | null;
  nextNumber: number | null;
}) {
  return (
    <nav className="flex items-center justify-between border-t border-slate-200 pt-4 w-full">
      {prevNumber !== null ? (
        <Link
          className="btn-secondary"
          to={`/works/${workId}/chapters/${prevNumber}`}
        >
          ← Previous
        </Link>
      ) : (
        <span />
      )}

      <Link className="btn-secondary" to={`/works/${workId}`}>
        All chapters
      </Link>

      {nextNumber !== null ? (
        <Link
          className="btn-secondary"
          to={`/works/${workId}/chapters/${nextNumber}`}
        >
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export default function ChapterReader() {
  // Names come from the route path "/works/:workId/chapters/:number".
  const { workId, number } = useParams();

  const { data: workData } = useQuery({
    queryKey: ["work", workId],
    queryFn: () => api.get<WorkDetailData>(`/works/${workId}`),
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

  const checkout = useMutation({
  mutationFn: () =>
    api.post<{ url: string }>('/payments/checkout', {
      workId: Number(workId),
      chapterNumber: Number(number),
    }),
  onSuccess: ({ url }) => {
    window.location.href = url;
  },
});

  if (isPending) return <p className="text-slate-500">Loading chapter...</p>;
  if (isError) {
    // 403 is not a failure: it means "buy this first". The server sent the price in error.details.
    if (error instanceof ApiError && error.status === 403) {
      const details = error.details as PayWallDetails;
      const currentNumber = Number(number);
      const published =
        workData?.chapters.filter((c) => c.status === "published") ?? [];
      const currentIndex = published.findIndex(
        (c) => c.number === currentNumber,
      );
      const prevNumber =
        currentIndex > 0 ? published[currentIndex - 1].number : null;
      const nextNumber =
        currentIndex !== -1 && currentIndex < published.length - 1
          ? published[currentIndex + 1].number
          : null;

      return (
        <div className="flex flex-col items-center px-6 pt-16 space-y-8 w-full max-w-3xl mx-auto">
          <div className="flex w-full max-w-md flex-col items-center gap-3 rounded-lg border border-slate-200 bg-white p-6 text-center">
            <h1 className="text-lg font-semibold">
              Chapter {details.chapterNumber} is locked
            </h1>
            <p className="text-slate-600">
              Price: {formatPrice(details.priceCents)}
            </p>

            {details.loginRequired ? (
              <Link to="/login" className="btn-secondary w-full sm:w-auto">
                Log in to continue
              </Link>
            ) : (
              <button
                className="btn-primary"
                onClick={() => checkout.mutate()}
                disabled={checkout.isPending || checkout.isSuccess}
              >
                {checkout.isPending || checkout.isSuccess
                  ? 'Redirecting to Stripe...'
                  : `Unlock chapter · ${formatPrice(details.priceCents)}`}
              </button>
            )}
            {checkout.isError && (
              <p className="mt-2 text-sm text-red-600">{checkout.error.message}</p>
            )}
            <p className="mt-2 text-xs text-slate-500">Secure payment by Stripe (test mode)</p>
            
          </div>

          {/* Nav buttons integrated */}
          <ChapterNav
            workId={workId!}
            prevNumber={prevNumber}
            nextNumber={nextNumber}
          />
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
      <div className="prose prose-slate max-w-none">
        <ReactMarkdown components={{ h1: "h2" }}>{data.chapter.content}</ReactMarkdown>
      </div>

      <ChapterNav
        workId={workId!}
        prevNumber={data.prevNumber}
        nextNumber={data.nextNumber}
      />

      <Comments workId={workId!} number={number!} />
    </article>
  );
}
