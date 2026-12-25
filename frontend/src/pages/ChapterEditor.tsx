/** FILE: pages/ChapterEditor.tsx - Create or Edit a chapter (wireframe W09). */
import { useState, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { api, ApiError } from "../api/client";
import type {
  FieldError,
  ChapterResponse,
  WorkDetail as WorkDetailData,
} from "../api/types";

type ChapterBody = {
  title: string;
  content: string;
  isPaid: boolean;
  priceCents?: number;
};

/* The form. It receives the loaded chapter (edit mode) or nothing (create mode),
   so useState starts with the right values and nothing overwrites the text later. */
function ChapterForm({ chapter }: { chapter?: ChapterResponse["chapter"] }) {
  const { workId, number } = useParams();
  const isEditing = chapter !== undefined;
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [title, setTitle] = useState(chapter?.title ?? "");
  const [content, setContent] = useState(chapter?.content ?? "");
  const [isPaid, setIsPaid] = useState(chapter?.isPaid ?? false);
  const [priceText, setPriceText] = useState(
    chapter?.priceCents != null ? (chapter.priceCents / 100).toFixed(2) : "",
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Only to show the real work title in the breadcrumb
  const { data: workData } = useQuery({
    queryKey: ["work", workId],
    queryFn: () => api.get<WorkDetailData>(`/works/${workId}`),
  });

  function refreshAndGoBack() {
    queryClient.invalidateQueries({ queryKey: ["work", workId] });
    queryClient.invalidateQueries({ queryKey: ["myWorks"] });
    queryClient.invalidateQueries({ queryKey: ["works"] });
    queryClient.invalidateQueries({ queryKey: ["chapter", workId, number] });
    navigate(`/dashboard/works/${workId}`);
  }

  const saveChapter = useMutation({
    mutationFn: (body: ChapterBody) =>
      isEditing
        ? api.patch(`/works/${workId}/chapters/${number}`, body)
        : api.post(`/works/${workId}/chapters`, body),
    onSuccess: refreshAndGoBack,
  });

  const deleteChapter = useMutation({
    mutationFn: () => api.delete(`/works/${workId}/chapters/${number}`),
    onSuccess: refreshAndGoBack,
  });

  // --- VALIDATION (minimum price is 0.99 EUR) ---
  const priceCents = Math.round(parseFloat(priceText.replace(",", ".")) * 100);
  const priceInvalid = isPaid && (Number.isNaN(priceCents) || priceCents < 99);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveChapter.mutate({
      title: title.trim(),
      content,
      isPaid,
      ...(isPaid ? { priceCents } : {}),
    });
  }

  function wrapSelection(before: string, after: string, placeholder: string) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;

    setContent(
      content.slice(0, start) + before + selected + after + content.slice(end),
    );

    // After React redraws, put the cursor back and select the inserted text.
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length,
      );
    });
  }

  function prefixLine(prefix: string) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    // The line starts after the previous line break (or at 0 for the first line).
    const lineStart = content.lastIndexOf("\n", start - 1) + 1;

    setContent(content.slice(0, lineStart) + prefix + content.slice(lineStart));

    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  }

  const fieldErrors =
    saveChapter.error instanceof ApiError &&
    Array.isArray(saveChapter.error.details)
      ? (saveChapter.error.details as FieldError[])
      : [];
  const errorFor = (field: string) =>
    fieldErrors.find((e) => e.field === field)?.message;

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-7xl space-y-6">
      {/* BREADCRUMBS */}
      <nav className="text-sm text-slate-500">
        <Link to="/dashboard" className="hover:underline">
          My works
        </Link>
        <span className="mx-2">›</span>
        <Link to={`/dashboard/works/${workId}`} className="hover:underline">
          {workData?.work.title ?? "Work"}
        </Link>
        <span className="mx-2">›</span>
        <span className="text-slate-900">
          {isEditing ? `Edit chapter ${number}` : "New chapter"}
        </span>
      </nav>

      {/* TITLE */}
      <div>
        <input
          type="text"
          placeholder="Chapter title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-4 py-3 font-serif text-xl font-bold text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none"
          required
        />
        {errorFor("title") && (
          <p className="mt-1 text-sm text-red-700">{errorFor("title")}</p>
        )}
      </div>

      {/* TOOLBAR: inserts Markdown around the selected text */}
      <div className="flex gap-2">
        {[
          {
            label: "B",
            title: "Bold",
            className: "font-bold",
            run: () => wrapSelection("**", "**", "bold text"),
          },
          {
            label: "I",
            title: "Italic",
            className: "italic",
            run: () => wrapSelection("*", "*", "italic text"),
          },
          {
            label: "H1",
            title: "Heading",
            className: "",
            run: () => prefixLine("# "),
          },
          {
            label: "”",
            title: "Quote",
            className: "",
            run: () => prefixLine("> "),
          },
          {
            label: "link",
            title: "Link",
            className: "underline",
            run: () => wrapSelection("[", "](https://)", "link text"),
          },
        ].map((b) => (
          <button
            key={b.title}
            type="button"
            title={b.title}
            aria-label={b.title}
            onClick={b.run}
            className={`rounded border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 hover:bg-slate-50 ${b.className}`}
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_1fr_300px]">
        {/* LEFT: Markdown editor */}
        <div className="flex flex-col gap-2">
          <label className="ml-2 text-xs font-medium text-slate-500">
            Markdown
          </label>
          <textarea
            value={content}
            ref={textareaRef}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your chapter here..."
            className="h-[600px] w-full resize-none rounded-lg border border-slate-300 p-4 font-mono text-sm focus:border-brand-500 focus:outline-none"
            required
          />
        </div>

        {/* CENTER: Preview (same rendering as the reader) */}
        <div className="flex flex-col gap-2">
          <label className="ml-2 text-xs font-medium text-slate-500">
            Preview
          </label>
          <div className="h-[600px] w-full overflow-y-auto rounded-lg border border-slate-300 bg-white p-4">
            <h2 className="mb-4 font-serif text-2xl font-bold">
              {title || "Chapter title"}
            </h2>
            <div className="prose prose-slate max-w-none">
              <ReactMarkdown components={{ h1: "h2" }}>
                {content || "Your text will appear here..."}
              </ReactMarkdown>
            </div>
          </div>
        </div>

        {/* RIGHT: Publishing panel */}
        <div className="space-y-6 rounded-lg border border-slate-300 bg-white p-5 shadow-sm">
          <h2 className="font-serif text-lg font-bold">Publishing</h2>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Status:</span>
            <span className="rounded-full border border-slate-300 px-2 py-0.5 text-xs font-medium text-slate-700">
              {chapter?.status === "published" ? "Published" : "Draft"}
            </span>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-700">Access</span>
            <div className="flex flex-col gap-2 text-sm text-slate-700">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  checked={!isPaid}
                  onChange={() => setIsPaid(false)}
                  className="h-4 w-4 text-brand-600 focus:ring-brand-500"
                />
                Free
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  checked={isPaid}
                  onChange={() => setIsPaid(true)}
                  className="h-4 w-4 text-brand-600 focus:ring-brand-500"
                />
                Paid
              </label>
            </div>
          </div>

          {isPaid && (
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">
                Price
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-500">
                  €
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={priceText}
                  onChange={(e) => setPriceText(e.target.value)}
                  placeholder="0.99"
                  className="w-full rounded-md border border-slate-300 py-2 pl-8 pr-3 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <p className="text-xs text-slate-500">Minimum price: 0.99 €.</p>
              {isEditing && (
                <p className="text-xs text-slate-500">
                  Readers who already bought this chapter keep it. A new price
                  only applies to new purchases.
                </p>
              )}
              {priceInvalid && (
                <p className="text-xs text-red-600">
                  Please enter a price of at least 0.99.
                </p>
              )}
              {errorFor("priceCents") && (
                <p className="text-xs text-red-600">{errorFor("priceCents")}</p>
              )}
            </div>
          )}

          {saveChapter.isError && fieldErrors.length === 0 && (
            <p
              role="alert"
              className="rounded-md bg-red-50 p-2 text-xs text-red-700"
            >
              {saveChapter.error.message}
            </p>
          )}
          {deleteChapter.isError && (
            <p
              role="alert"
              className="rounded-md bg-red-50 p-2 text-xs text-red-700"
            >
              {deleteChapter.error.message}
            </p>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="submit"
              disabled={
                saveChapter.isPending ||
                !title.trim() ||
                !content.trim() ||
                priceInvalid
              }
              className="btn-primary w-full"
            >
              {saveChapter.isPending
                ? "Saving..."
                : isEditing
                  ? "Save changes"
                  : "Save as a draft"}
            </button>
            <Link
              to={`/dashboard/works/${workId}`}
              className="btn-secondary w-full text-center"
            >
              Cancel
            </Link>
          </div>

          {isEditing && (
            <div className="pt-2 text-center">
              <button
                type="button"
                disabled={deleteChapter.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      "Are you sure you want to delete this chapter?",
                    )
                  ) {
                    deleteChapter.mutate();
                  }
                }}
                className="text-sm text-slate-500 underline hover:text-red-600"
              >
                {deleteChapter.isPending ? "Deleting..." : "Delete chapter"}
              </button>
            </div>
          )}

          <p className="text-xs text-slate-400">
            Publishing is done from the work page.
          </p>
        </div>
      </div>
    </form>
  );
}

/* The page: if the URL has :number we load that chapter first, then show the form. */
export default function ChapterEditor() {
  const { workId, number } = useParams();
  const isEditing = number !== undefined;

  const { data, isPending, isError, error } = useQuery({
    queryKey: ["chapter", workId, number],
    queryFn: () =>
      api.get<ChapterResponse>(`/works/${workId}/chapters/${number}`),
    enabled: isEditing,
    retry: false,
  });

  if (!isEditing) return <ChapterForm />;
  if (isPending) return <p className="text-slate-500">Loading chapter...</p>;
  if (isError)
    return (
      <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
        {error.message}
      </p>
    );
  return <ChapterForm chapter={data.chapter} />;
}
