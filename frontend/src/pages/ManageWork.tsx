/** FILE: pages/ManageWork.tsx - Shows the work's title and all its chapters (wireframe W08). */
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { WorkDetail as WorkDetailData } from "../api/types";
import WorkHeader from "../components/WorkHeader";
import { formatPrice } from "../utils/format";

export default function ManageWork() {
  // useParams reads :workId from the URL (/works/1 -> '1'). It is always a string.
  const { workId } = useParams();

  const { data, isPending, isError, error } = useQuery({
    // The key includes workId: each work has its own cache entry.
    queryKey: ["work", workId],
    // Generic <WorkDetailData>: tells TypeScript what shape the answer has.
    queryFn: () => api.get<WorkDetailData>(`/works/${workId}`),
  });

  // Hooks always go BEFORE the early returns below.
  const queryClient = useQueryClient();

  const publishChapter = useMutation({
    mutationFn: (number: number) =>
      api.post(`/works/${workId}/chapters/${number}/publish`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work", workId] });
      queryClient.invalidateQueries({ queryKey: ["myWorks"] });
      queryClient.invalidateQueries({ queryKey: ["works"] });
    },
  });

  const deleteChapter = useMutation({
    mutationFn: (number: number) =>
      api.delete(`/works/${workId}/chapters/${number}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work", workId] });
      queryClient.invalidateQueries({ queryKey: ["myWorks"] });
      queryClient.invalidateQueries({ queryKey: ["works"] });
    },
  });

  // Early returns: after these two lines TypeScript knows `data` exists.
  if (isPending) return <p className="text-slate-500">Loading work...</p>;
  if (isError)
    return (
      <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
        {error.message}
      </p>
    );

  return (
    <div className="space-y-6">
      <WorkHeader work={data.work} />
      <div className="flex items-center justify-between">
        <Link to="/dashboard" className="btn-primary">
          Back to my works
        </Link>
        <Link
          to={`/dashboard/works/${workId}/chapters/new`}
          className="btn-primary"
        >
          New chapter
        </Link>
      </div>

      <section>
        <h2 className="font-serif text-xl font-bold">Chapters</h2>

        {publishChapter.isError && (
          <p
            role="alert"
            className="mt-2 rounded-md bg-red-50 p-3 text-sm text-red-700"
          >
            {publishChapter.error.message}
          </p>
        )}
        {deleteChapter.isError && (
          <p
            role="alert"
            className="mt-2 rounded-md bg-red-50 p-3 text-sm text-red-700"
          >
            {deleteChapter.error.message}
          </p>
        )}

        {data.chapters.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No chapters yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {data.chapters.map((c) => {
              // True only for THIS row's chapter while its request is in flight.
              const publishing =
                publishChapter.isPending &&
                publishChapter.variables === c.number;
              const deleting =
                deleteChapter.isPending && deleteChapter.variables === c.number;

              return (
                <li key={c.number}>
                  <div className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                    {/* Clickable area: number, title, status, price */}
                    <Link
                      to={`/works/${workId}/chapters/${c.number}`}
                      className="flex flex-1 items-center justify-between gap-3"
                    >
                      <span className="truncate">
                        {c.number}. {c.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          c.status === "draft"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-green-100 text-green-800"
                        }`}
                      >
                        {c.status}
                      </span>
                      <span className="shrink-0 text-sm text-slate-500">
                        {c.isPaid && c.priceCents !== null
                          ? formatPrice(c.priceCents)
                          : "Free"}
                      </span>
                    </Link>

                    {/* Action buttons */}
                    <div className="flex shrink-0 items-center gap-2">
                      {c.status === "draft" && (
                        <button
                          type="button"
                          onClick={() => publishChapter.mutate(c.number)}
                          disabled={publishing}
                          className="btn-secondary text-xs disabled:opacity-50"
                        >
                          {publishing ? "Publishing…" : "Publish"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          const ok = window.confirm(
                            `Delete chapter ${c.number} "${c.title}"? This cannot be undone.`,
                          );
                          if (ok) deleteChapter.mutate(c.number);
                        }}
                        disabled={deleting}
                        className="btn-secondary text-xs text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        {deleting ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
