/** FILE: pages/WorkDetail.tsx - one story: cover + author left, info + chapters right. */
import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { WorkDetail as WorkDetailData } from "../api/types";
import { formatPrice } from "../utils/format";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";

export default function WorkDetail() {
  const { workId } = useParams();

  const { data, isPending, isError, error } = useQuery({
    queryKey: ["work", workId],
    queryFn: () => api.get<WorkDetailData>(`/works/${workId}`),
  });

  const publishedChapters = useMemo(
    () => data?.chapters.filter((c) => c.status === "published") ?? [],
    [data?.chapters],
  );

  const queryClient = useQueryClient();
  const { user } = useAuth();
  const navigate = useNavigate();

  const toggleLike = useMutation({
    mutationFn: (liked: boolean) =>
      liked
        ? api.delete(`/works/${workId}/like`) // already liked -> remove
        : api.put(`/works/${workId}/like`), // not liked -> add
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work", workId] });
    },
  });

  const toggleFollow = useMutation({
    mutationFn: ({
      username,
      following,
    }: {
      username: string;
      following: boolean;
    }) =>
      following
        ? api.delete(`/users/${username}/follow`)
        : api.put(`/users/${username}/follow`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["work", workId] }),
  });

  if (isPending) return <p className="text-slate-500">Loading story…</p>;
  if (isError)
    return (
      <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
        {error.message}
      </p>
    );

  const { work } = data;

  return (
    <div className="mx-auto max-w-6xl grid gap-10 lg:grid-cols-[260px_1fr]">
      {/* LEFT COLUMN */}
      <aside className="flex flex-col gap-6">
        {/* Cover */}
        <div className="aspect-[2/3] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
          {work.coverUrl ? (
            <img
              src={work.coverUrl}
              alt={`Cover of ${work.title}`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-slate-400">
              Cover
            </div>
          )}
        </div>

        {/* AUTHOR CARD */}
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-4">
          <Avatar
            name={work.author.displayName}
            url={work.author.avatarUrl}
            size="md"
          />
          <div className="min-w-0">
            <Link
              to={`/u/${work.author.username}`}
              className="block truncate font-medium text-slate-900 hover:underline"
            >
              {work.author.displayName}
            </Link>
            <p className="text-sm text-slate-500">
              {work.authorFollowerCount}{" "}
              {work.authorFollowerCount === 1 ? "follower" : "followers"}
            </p>
          </div>
        </div>
      </aside>

      {/* RIGHT COLUMN */}
      <main className="space-y-8">
        {/*  Header Info  */}
        <section className="space-y-4">
          <h1 className="font-serif text-3xl font-bold">{work.title}</h1>

          <p className="text-sm text-slate-500">
            by{" "}
            <Link
              to={`/u/${work.author.username}`}
              className="font-medium text-brand-700 hover:underline"
            >
              {work.author.displayName}
            </Link>
          </p>

          {/* Tags / Genres */}
          <ul className="flex flex-wrap gap-2">
            <li>
              <Link
                to={`/?genre=${work.genre.id}`}
                className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 hover:bg-slate-200"
              >
                {work.genre.name}
              </Link>
            </li>
            {work.tags.map((t) => (
              <li
                key={t}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-500"
              >
                {t}
              </li>
            ))}
          </ul>
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <span>♥ {work.likeCount} likes</span>
            <span className="text-slate-300">|</span>
            <span>{work.chapterCount} chapters</span>
            <span className="text-slate-300">|</span>
            <span>{work.status}</span> {/* Ongoing or Published */}
          </p>

          {/*  (Like / Follow) */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              className="btn-secondary flex items-center gap-2"
              disabled={toggleLike.isPending}
              onClick={() => {
                if (!user) return navigate("/login");
                toggleLike.mutate(data.likedByMe);
              }}
            >
              {data.likedByMe ? "♥ Liked" : "♡ Like"}
            </button>
            {user?.id !== work.author.id && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  if (!user) return navigate("/login");
                  toggleFollow.mutate({
                    username: work.author.username,
                    following: data.followingAuthor,
                  });
                }}
              >
                {data.followingAuthor ? "Following" : "Follow author"}
              </button>
            )}
          </div>
        </section>

        {/* Synopsis */}
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold">Synopsis</h2>
          {work.synopsis ? (
            <p className="text-slate-700 leading-relaxed">{work.synopsis}</p>
          ) : (
            <p className="text-slate-400">No synopsis yet.</p>
          )}
        </section>

        {/* Chapters list */}
        <section>
          <h2 className="font-serif text-xl font-bold">Chapters</h2>

          {publishedChapters.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No chapters yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {publishedChapters.map((c) => {
                const isFree = !c.isPaid || c.priceCents === null;

                return (
                  <li key={c.id}>
                    <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-5 py-4 transition-colors hover:bg-slate-50">
                      <Link
                        to={`/works/${work.id}/chapters/${c.number}`}
                        className="flex min-w-0 flex-1 items-center gap-3"
                      >
                        <span className="truncate font-medium text-slate-800">
                          {c.number}. {c.title}
                        </span>
                      </Link>

                      <div className="shrink-0">
                        {isFree ? (
                          <span className="inline-block rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600">
                            Free
                          </span>
                        ) : (
                          <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                            Locked {formatPrice(c.priceCents!)}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
