/** FILE: components/Comments.tsx - list of comments and the form to write one, under a chapter. */
import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Comment } from "../api/types";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";

export default function Comments({
  workId,
  number,
}: {
  workId: string;
  number: string;
}) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [content, setContent] = useState("");

  const path = `/works/${workId}/chapters/${number}/comments`;
  const queryKey = ["comments", workId, number];

  // Read the comments
  const comments = useQuery({
    queryKey,
    queryFn: () => api.get<{ items: Comment[] }>(path),
  });

  // Write a comment
  const addComment = useMutation({
    mutationFn: (text: string) =>
      api.post<{ comment: Comment }>(path, { content: text }),
    onSuccess: () => {
      setContent(""); // vacía el cuadro
      queryClient.invalidateQueries({ queryKey }); // asks for the list back again
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault(); // sin esto el navegador recarga la página
    addComment.mutate(content.trim());
  }

  return (
    <section className="mt-10 space-y-6">
      <h2 className="font-serif text-xl font-bold">Comments</h2>

      {/* PARTE A: formulario, o aviso de login */}
      {user ? (
        <form onSubmit={handleSubmit} className="space-y-2">
          <textarea
            className="w-full rounded-md border border-slate-300 p-3"
            rows={3}
            maxLength={2000}
            placeholder="Write a comment..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {content.length} / 2000
            </span>
            <button
              type="submit"
              className="btn-primary"
              disabled={content.trim() === "" || addComment.isPending}
            >
              {addComment.isPending ? "Sending..." : "Post comment"}
            </button>
          </div>
          {addComment.isError && (
            <p role="alert" className="text-sm text-red-600">
              {addComment.error.message}
            </p>
          )}
        </form>
      ) : (
        <p className="text-sm text-slate-600">
          <Link
            to="/login"
            className="font-medium text-brand-700 hover:underline"
          >
            Log in
          </Link>{" "}
          to comment.
        </p>
      )}

      {/* PARTE B: la lista */}
      {comments.isPending && (
        <p className="text-slate-500">Loading comments...</p>
      )}
      {comments.isError && (
        <p role="alert" className="text-sm text-red-600">
          {comments.error.message}
        </p>
      )}
      {comments.isSuccess && comments.data.items.length === 0 && (
        <p className="text-slate-500">No comments yet. Be the first!</p>
      )}
      {comments.isSuccess && (
        <ul className="space-y-4">
          {comments.data.items.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Avatar name={c.author.displayName} url={c.author.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <Link
                    to={`/u/${c.author.username}`}
                    className="font-semibold text-slate-900 hover:underline"
                  >
                    {c.author.displayName}
                  </Link>
                  <span className="ml-2 text-xs text-slate-500">
                    {new Date(c.createdAt).toLocaleString()}
                  </span>
                </p>
                <p className="whitespace-pre-wrap break-words text-slate-700">
                  {c.content}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
