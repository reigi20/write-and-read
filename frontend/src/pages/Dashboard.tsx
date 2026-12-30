/**
 * FILE: pages/Dashboard.tsx - the writer's own works (wireframe W06).
 * It is only reachable through <ProtectedRoute>, so someone is always logged in here.
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { MyWork } from "../api/types";

export default function Dashboard() {
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["myWorks"],
    queryFn: () => api.get<{ items: MyWork[] }>(`/works/mine`),
  });

  const queryClient = useQueryClient();

  const deleteWork = useMutation({
    mutationFn: (workId: number) => api.delete(`/works/${workId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myWorks"] });
    },
  });

  

  if (isPending) return <p className="text-slate-500">Loading works...</p>;
  if (isError)
    return (
      <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
        {error.message}
      </p>
    );

  const works = data.items;
  const totalLikes = works.reduce((sum, w) => sum + w.likeCount, 0);
  const followers = works[0]?.authorFollowerCount ?? 0;
  const publishedChapters = works.reduce((sum, w) => sum + w.chapterCount, 0);
  const draftChapters = works.reduce((sum, w) => sum + w.draftChapterCount, 0); 

  return (
    <div className="space-y-8">
      {/* HEADER*/}
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold text-slate-900">
          My works
        </h1>
        <Link to="/dashboard/works/new" className="btn-secondary">
          + New work
        </Link>
      </div>

      {/*  STATS CARDS  */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">Followers</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {followers}   
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">Total likes</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {totalLikes}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">Published chapters</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {publishedChapters}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">Draft chapters</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {draftChapters}
          </p>
        </div>
      </div>

      {/*  DELETE ERROR  */}
      {deleteWork.isError && (
        <p
          role="alert"
          className="rounded-md bg-red-50 p-3 text-sm text-red-700"
        >
          {deleteWork.error.message}
        </p>
      )}

      {/*  WORKS TABLE  */}
      {data.items.length === 0 ? (
        <p className="text-sm text-slate-500">No works yet.</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-6 py-3 font-medium">Work</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-center">Chapters</th>
                <th className="px-6 py-3 font-medium text-center">Likes</th>
                <th className="px-6 py-3 font-medium text-center">Comments</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.items.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50">
                  {/* Work Column (Cover + Title + Genre) */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      {/* Cover Thumbnail */}
                      <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-slate-200">
                        {w.coverUrl && (
                          <img
                            src={w.coverUrl}
                            alt={`Cover of ${w.title}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-110"
                          />
                        )}
                      </div>
                      {/* Title and Genre */}
                      <div>
                        <Link
                          to={`/dashboard/works/${w.id}`}
                          className="font-medium text-slate-900 hover:underline"
                        >
                          {w.title}
                        </Link>
                        <div className="mt-1">
                          <span className="inline-block rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-500">
                            {w.genre.name}
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Status Column */}
                  <td className="px-6 py-4">
                    <span className="inline-block rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700">
                      {w.status}
                    </span>
                  </td>

                  {/* Chapters Column (Using the sum of published + drafts for total) */}
                  <td className="px-6 py-4 text-center text-slate-700">
                    {w.chapterCount + w.draftChapterCount}
                  </td>

                  {/* Likes Column  */}
                  <td className="px-6 py-4 text-center text-slate-700">
                    ♥ {w.likeCount}
                  </td>

                  {/* Comments Column  */}
                  <td className="px-6 py-4 text-center text-slate-700">{w.commentCount}</td>

                  {/* Actions Column */}
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        to={`/dashboard/works/${w.id}`}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              `Delete "${w.title}" and its ${
                                w.chapterCount + w.draftChapterCount
                              } chapters? This cannot be undone.`,
                            )
                          ) {
                            deleteWork.mutate(w.id);
                          }
                        }}
                        disabled={deleteWork.isPending}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1 text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
