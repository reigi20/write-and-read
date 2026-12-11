/** FILE: pages/ManageWork.tsx - Shows the work's title and all its chapters (wireframe W08). */
import { useState, useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { WorkDetail as WorkDetailData, Genre } from "../api/types";

export default function ManageWork() {
  const { workId } = useParams();
  const queryClient = useQueryClient();

  // 1. Fetch data
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["work", workId],
    queryFn: () => api.get<WorkDetailData>(`/works/${workId}`),
  });

  // 2. Form state
  const [title, setTitle] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [genreId, setGenreId] = useState("");
  const [status, setStatus] = useState("ongoing");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [coverUrl, setCoverUrl] = useState("");

  // 3. Populate form when data loads
  useEffect(() => {
    if (data?.work) {
      setTitle(data.work.title);
      setSynopsis(data.work.synopsis || "");
      setGenreId(data.work.genre?.id.toString() || "");
      setStatus(data.work.status);
      setTags(data.work.tags || []);
      setCoverUrl(data.work.coverUrl ?? "");
    }
  }, [data]);

  // 4. Mutations (Update Work, Publish, Delete)
  const updateWork = useMutation({
    mutationFn: (body: object) => api.patch(`/works/${workId}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work", workId] });
      queryClient.invalidateQueries({ queryKey: ["myWorks"] });
      queryClient.invalidateQueries({ queryKey: ["works"] });
    },
  });

  const publishChapter = useMutation({
    mutationFn: (number: number) =>
      api.post(`/works/${workId}/chapters/${number}/publish`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["work", workId] }),
  });

  const deleteChapter = useMutation({
    mutationFn: (number: number) =>
      api.delete(`/works/${workId}/chapters/${number}`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["work", workId] }),
  });

  const { data: genres } = useQuery({
    queryKey: ["genres"],
    queryFn: () => api.get<{ items: Genre[] }>("/genres"),
    staleTime: Infinity,
  });

  if (isPending) return <p className="text-slate-500">Loading work...</p>;
  if (isError)
    return (
      <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
        {error.message}
      </p>
    );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateWork.mutate({
      title: title.trim(),
      genreId: Number(genreId),
      synopsis: synopsis.trim() || null,
      coverUrl: coverUrl.trim() || null,
      status,
      tags,
    });
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      const tag = tagInput.trim().toLowerCase();
      if (!tags.includes(tag)) {
        setTags([...tags, tag]);
      }
      setTagInput("");
    }
  };

  return (
    <div className="space-y-6 mx-auto max-w-7xl">
      {/* Breadcrumbs */}
      <nav className="text-sm text-slate-500">
        <Link to="/dashboard" className="hover:underline">
          My works
        </Link>
        <span className="mx-2">›</span>
        <span className="text-slate-900">Edit work</span>
      </nav>

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 lg:grid-cols-[1fr_300px_350px] gap-8 items-start"
      >
        {/* ═══════════ COLUMN 1: FORM (LEFT) ═══════════ */}
        <div className="space-y-5">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-slate-900 mb-1">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              required
            />
          </div>

          {/* Synopsis */}
          <div>
            <label className="block text-sm font-medium text-slate-900 mb-1">
              Synopsis
            </label>
            <textarea
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              rows={5}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Genre */}
            <div>
              <label className="block text-sm font-medium text-slate-900 mb-1">
                Genre
              </label>
              <select
                value={genreId}
                onChange={(e) => setGenreId(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                {genres?.items.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-sm font-medium text-slate-900 mb-1">
                Tags
              </label>
              <input
                type="text"
                placeholder="Add a tag and press Enter..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
              <div className="flex flex-wrap gap-1 mt-2">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-2 py-0.5 text-xs text-slate-700"
                  >
                    {t}{" "}
                    <button
                      type="button"
                      onClick={() => setTags(tags.filter((x) => x !== t))}
                      className="text-slate-400 hover:text-red-500"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-slate-900 mb-1">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={updateWork.isPending}
              className="btn-primary"
            >
              {updateWork.isPending ? "Saving..." : "Save"}
            </button>

            <Link to="/dashboard" className="btn-secondary">
              Cancel
            </Link>
          </div>

          {updateWork.isSuccess && (
            <p className="text-sm text-green-700">Saved.</p>
          )}
          {updateWork.isError && (
            <p role="alert" className="text-sm text-red-600">
              {updateWork.error.message}
            </p>
          )}
        </div>

        {/* ═══════════ COLUMN 2: COVER (CENTER) ═══════════ */}
        <div className="space-y-4">
          <label className="block text-sm font-medium text-slate-900 mb-1">
            Cover
          </label>
          <div className="aspect-[2/3] w-full overflow-hidden rounded-md border border-slate-200 bg-slate-100 flex items-center justify-center">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt="Cover"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-sm text-slate-400">No cover</span>
            )}
          </div>
          <label
            htmlFor="cover"
            className="block text-sm font-medium text-slate-900 mb-1"
          >
            Cover link
          </label>
          <input
            id="cover"
            type="text"
            placeholder="https://..."
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        {/* ═══════════ COLUMN 3: CHAPTERS (RIGHT) ═══════════ */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-slate-900">
              Chapters
            </h2>
            <Link
              to={`/dashboard/works/${workId}/chapters/new`}
              className="btn-secondary text-xs"
            >
              + New chapter
            </Link>
          </div>

          <ul className="space-y-3">
            {data.chapters.map((c) => {
              const publishing =
                publishChapter.isPending &&
                publishChapter.variables === c.number;
              const deleting =
                deleteChapter.isPending && deleteChapter.variables === c.number;
              return (
                <li
                  key={c.number}
                  className="flex items-center justify-between rounded-md border border-slate-300 bg-white px-3 py-2"
                >
                  <Link
                    to={`/works/${workId}/chapters/${c.number}`}
                    className="flex-1 truncate text-sm font-medium hover:underline"
                  >
                    {c.number}. {c.title}
                  </Link>
                  <Link
                    to={`/dashboard/works/${workId}/chapters/${c.number}/edit`}
                    className="btn-secondary text-xs"
                  >
                    Edit
                  </Link>
                  <div className="ml-2 flex shrink-0 items-center gap-2">
                    <span className="rounded-full border px-2 py-0.5 text-[10px] font-medium">
                      {c.status === "draft" ? "Draft" : "Published"}
                    </span>
                    {c.status === "draft" && (
                      <button
                        type="button"
                        className="btn-secondary text-xs"
                        disabled={publishing}
                        onClick={() => publishChapter.mutate(c.number)}
                      >
                        {publishing ? "..." : "Publish"}
                      </button>
                    )}
                    {(publishChapter.isError || deleteChapter.isError) && (
                      <p role="alert" className="text-sm text-red-600">
                        {(publishChapter.error ?? deleteChapter.error)?.message}
                      </p>
                    )}
                    <button
                      type="button"
                      className="text-xs text-red-600 hover:underline"
                      disabled={deleting}
                      onClick={() => {
                        if (window.confirm(`Delete chapter ${c.number}?`))
                          deleteChapter.mutate(c.number);
                      }}
                    >
                      {deleting ? "..." : "Delete"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-slate-400 text-center mt-4">
            Click a chapter title to read it, or Edit to change it.
          </p>
        </div>
      </form>
    </div>
  );
}
