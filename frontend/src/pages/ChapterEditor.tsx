/** FILE: pages/ChapterEditor.tsx - New chapter form. (wireframe w09). */
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "../api/client";
import { Link, useNavigate, useParams } from "react-router-dom";
import Field from "../components/Field";
import type { FieldError } from "../api/types";

export default function ChapterEditor() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPaid, setIsPaid] = useState(false); // a checkbox gives a BOOLEAN
  const [priceText, setPriceText] = useState(""); // the writer types euros: 0.99
  // The writer types euros ("0,99"); the API wants whole cents (99).
  const priceCents = Math.round(parseFloat(priceText.replace(",", ".")) * 100);
  const priceInvalid = isPaid && Number.isNaN(priceCents);

  const { workId } = useParams();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    createChapter.mutate({
      title,
      content,
      isPaid,
      ...(isPaid ? { priceCents } : {}),
    });
  }

  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const createChapter = useMutation({
    mutationFn: (body: {
      title: string;
      content: string;
      isPaid: boolean;
      priceCents?: number;
    }) => api.post(`/works/${workId}/chapters`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work", workId] });
      queryClient.invalidateQueries({ queryKey: ["myWorks"] });
      navigate(`/dashboard/works/${workId}`);
    },
  });

  const fieldErrors =
    createChapter.error instanceof ApiError &&
    Array.isArray(createChapter.error.details)
      ? (createChapter.error.details as FieldError[])
      : [];
  const errorFor = (field: string) =>
    fieldErrors.find((e) => e.field === field)?.message;

  return (
    <section className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="font-serif text-2xl font-bold">Write chapter:</h1>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        <Field
          label="Title"
          id="title"
          type="text"
          placeholder="Write the chapter title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errorFor("title")}
        />

        <label
          htmlFor="content"
          className="block text-sm font-medium text-slate-700"
        >
          Content
        </label>
        <textarea
          id="content"
          className="input"
          placeholder="Chapter content"
          rows={14}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        {errorFor("content") && (
          <p className="text-sm text-red-700">{errorFor("content")}</p>
        )}

        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={isPaid}
            onChange={(e) => setIsPaid(e.target.checked)}
          />
          Paid chapter
        </label>

        {isPaid && (
          <Field
            label="Price in € (minimum 0.50)"
            id="price"
            type="text"
            inputMode="decimal"
            placeholder="0.99"
            value={priceText}
            onChange={(e) => setPriceText(e.target.value)}
            error={errorFor("priceCents")}
          />
        )}

        {createChapter.isError && fieldErrors.length === 0 && (
          <p
            role="alert"
            className="rounded-md bg-red-50 p-3 text-sm text-red-700"
          >
            {createChapter.error.message}
          </p>
        )}
        <div className="flex items-center gap-4">
          <button
            className="btn-primary"
            disabled={
              createChapter.isPending ||
              !title.trim() ||
              !content.trim() ||
              priceInvalid
            }
          >
            {createChapter.isPending ? "Saving..." : "Save as a draft"}
          </button>
          <Link
            to={`/dashboard/works/${workId}`}
            className="text-sm text-slate-600 hover:underline"
          >
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}
