/** FILE: pages/Profile.tsx - public profile of a user: info, follow button and their published works. */
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { PublicProfile } from "../api/types";
import WorkCard from "../components/WorkCard";
import { Link } from "react-router-dom";

export default function ProfilePage() {
  const { username } = useParams();
  const queryClient = useQueryClient();
  const { user: me } = useAuth();
  const navigate = useNavigate();

  const profile = useQuery({
    queryKey: ["profile", username],
    queryFn: () => api.get<PublicProfile>(`/users/${username}`),
  });

  const toggleFollow = useMutation({
    mutationFn: (following: boolean) =>
      following
        ? api.delete(`/users/${username}/follow`)
        : api.put(`/users/${username}/follow`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["profile", username] }),
  });

  if (profile.isPending) {
    return <p className="p-6 text-slate-500">Loading profile…</p>;
  }

  if (profile.isError) {
    return (
      <p
        role="alert"
        className="m-6 rounded-md bg-red-50 p-3 text-sm text-red-700"
      >
        {profile.error.message}
      </p>
    );
  }

  const { user, works, following } = profile.data;
  const isOwnProfile = me?.username === user.username;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      {/* Profile header card */}
      <section className="rounded-lg border border-slate-400 bg-white p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          {/* Left: avatar + info */}
          <div className="flex flex-1 items-start gap-5">
            {/* Avatar: the picture if there is one, otherwise the initial */}
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-400 bg-slate-200 text-2xl font-semibold text-slate-600">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{user.displayName[0]?.toUpperCase()}</span>
              )}
            </div>

            {/* Details */}
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-slate-900">
                {user.displayName}
              </h1>
              <p className="text-sm text-slate-500">@{user.username}</p>

              {user.bio ? (
                <p className="mt-3 text-sm text-slate-700">{user.bio}</p>
              ) : (
                <p className="mt-3 text-sm text-slate-400">No bio yet.</p>
              )}

              {/* Stats */}
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-slate-600">
                <span>
                  <strong className="font-semibold text-slate-800">
                    {user.followerCount}
                  </strong>{" "}
                  {user.followerCount === 1 ? "follower" : "followers"}
                </span>
                <span>
                  <strong className="font-semibold text-slate-800">
                    {works.length}
                  </strong>{" "}
                  {works.length === 1 ? "work" : "works"}
                </span>
                {isOwnProfile &&(
                  <span>
                    <Link to="/settings/profile" className="btn-secondary">Edit profile</Link>
                  </span>
                )}         
                <span>
                  Member since{" "}
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          {/* Right: follow button (never on your own profile) */}
          {!isOwnProfile && (
            <div className="flex shrink-0 flex-col items-end gap-2">
              <button
                type="button"
                disabled={toggleFollow.isPending}
                onClick={() => {
                  if (!me) return navigate("/login");
                  toggleFollow.mutate(following);
                }}
                className="rounded-md bg-slate-200 px-5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-300 disabled:opacity-50"
              >
                {following ? "Following" : "Follow"}
              </button>
              {toggleFollow.isError && (
                <p role="alert" className="text-sm text-red-600">
                  {toggleFollow.error.message}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Works section */}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900">
          Works by {user.displayName}
        </h2>

        {works.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No works published yet.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {works.map((work) => (
              <WorkCard key={work.id} work={work} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}