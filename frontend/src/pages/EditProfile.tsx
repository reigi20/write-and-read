/**
 * FILE: pages/EditProfile.tsx - the logged-in user edits name, bio and avatar.
 * Only reachable through <ProtectedRoute>, so someone is always logged in here.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { User } from "../api/types";
import { useAuth } from "../context/AuthContext";

const BIO_MAX = 500;

export default function EditProfile() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");

  const save = useMutation({
    mutationFn: () =>
      api.patch<{ user: User }>("/users/me", { displayName, bio, avatarUrl }),
    onSuccess: ({ user: updated }) => {
      setUser(updated); // the navbar and the rest of the app see the new data
      queryClient.invalidateQueries({
        queryKey: ["profile", updated.username],
      });
      navigate(`/u/${updated.username}`);
    },
  });

  // Hooks are above; early returns go below them.
  if (!user) return null;

  const avatarValid =
    avatarUrl.trim() === "" || /^https?:\/\/\S+$/i.test(avatarUrl.trim());
  const canSave =
    displayName.trim() !== "" &&
    avatarValid &&
    bio.length <= BIO_MAX &&
    !save.isPending;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (canSave) save.mutate();
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="font-serif text-3xl font-bold text-slate-900">
        Edit profile
      </h1>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label
            htmlFor="displayName"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Display name
          </label>
          <input
            id="displayName"
            className="input"
            value={displayName}
            maxLength={60}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
        </div>

        <div>
          <label
            htmlFor="bio"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Bio
          </label>
          <textarea
            id="bio"
            className="input min-h-32"
            value={bio}
            maxLength={BIO_MAX}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell readers about yourself"
          />
          <p className="mt-1 text-right text-xs text-slate-500">
            {bio.length}/{BIO_MAX}
          </p>
        </div>

        <div>
          <label
            htmlFor="avatarUrl"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Avatar link (optional)
          </label>
          <input
            id="avatarUrl"
            className="input"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://..."
          />
          {!avatarValid && (
            <p role="alert" className="mt-1 text-sm text-red-700">
              The link must start with http:// or https://
            </p>
          )}
        </div>

        {save.isError && (
          <p
            role="alert"
            className="rounded-md bg-red-50 p-3 text-sm text-red-700"
          >
            {save.error.message}
          </p>
        )}

        <div className="flex gap-3">
          <button type="submit" className="btn-primary" disabled={!canSave}>
            {save.isPending ? "Saving..." : "Save changes"}
          </button>
          <Link to={`/u/${user.username}`} className="btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
