/** FILE: pages/NewWork.tsx - New work form. */
import { useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "../api/client";
import { Link, useNavigate } from "react-router-dom";
import Field from "../components/Field";
import type { Genre, FieldError } from "../api/types";

export default function NewWork() {
  const [title, setTitle] = useState("");
  const [genreId, setGenreId] = useState(""); // a <select> always gives a STRING
  const [synopsis, setSynopsis] = useState("");
  const [tagsText, setTagsText] = useState(""); // the writer types: dragons, magic
  const [coverUrl, setCoverUrl] = useState("");
  const genres = useQuery({
    queryKey: ["genres"],
    queryFn: () => api.get<{ items: Genre[] }>("/genres"),
    // Genres never change, so keep them forever (staleTime: Infinity) instead of refetching.
    staleTime: Infinity,
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    createWork.mutate({
      title,
      genreId: Number(genreId),
      ...(synopsis.trim() ? { synopsis } : {}),
      ...(coverUrl.trim() ? { coverUrl } : {}),
      tags: tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
  }

  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const createWork = useMutation({
    mutationFn: (body: {
      title: string;
      genreId: number;
      synopsis?: string;
      coverUrl?: string;
      tags: string[];
    }) => api.post<{ work: { id: number } }>("/works", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myWorks"] });
      navigate("/dashboard");
    },
  });

  const fieldErrors =
    createWork.error instanceof ApiError &&
    Array.isArray(createWork.error.details)
      ? (createWork.error.details as FieldError[])
      : [];
  const errorFor = (field: string) =>
    fieldErrors.find((e) => e.field === field)?.message;

  return (
    <section className="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="font-serif text-2xl font-bold">New Work:</h1>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        <Field
          label="Title"
          id="title"
          type="text"
          placeholder="Write the work title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errorFor("title")}
        />

        <label
          htmlFor="genre"
          className="block text-sm font-medium text-slate-700"
        >
          Genre
        </label>
        <select
          id="genre"
          className="input max-w-[12rem]"
          value={genreId}
          onChange={(e) => setGenreId(e.target.value)}
        >
          <option value="">Select genre</option>
          {genres.data?.items.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        {errorFor("genreId") && (
          <p className="text-sm text-red-700">{errorFor("genreId")}</p>
        )}

        <label htmlFor="synopsis" className="block text-sm font-medium text-slate-700">
          Synopsis
        </label>
        <textarea
          id="synopsis"
          className="input"
          placeholder="Write a synopsis"
          rows={4}
          value={synopsis}
          onChange={(e) => setSynopsis(e.target.value)}
        />
        {errorFor("synopsis") && (
          <p className="text-sm text-red-700">{errorFor("synopsis")}</p>
        )}

        <Field
          label="Tags (separated by commas)"
          id="tags"
          type="text"
          placeholder="dragons, magic"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
          error={errorFor("tags")}
        />

        <Field
          label="Cover image link (optional)"
          id="coverUrl"
          type="text"
          placeholder="https://..."
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
          error={errorFor("coverUrl")}
        />

        {createWork.isError && fieldErrors.length === 0 && (
          <p
            role="alert"
            className="rounded-md bg-red-50 p-3 text-sm text-red-700"
          >
            {createWork.error.message}
          </p>
        )}

        <div className="flex items-center gap-4">
          <button
            className="btn-primary"
            disabled={createWork.isPending || !title.trim() || !genreId}
          >
            {createWork.isPending ? "Creating..." : "Create work"}
          </button>
          <Link
            to="/dashboard"
            className="text-sm text-slate-600 hover:underline"
          >
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}
