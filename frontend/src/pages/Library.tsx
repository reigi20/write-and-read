/**
 * FILE: pages/Library.tsx - the reader's dashboard to check works purchased. (wireframe W06).
 * It is only reachable through <ProtectedRoute>, so someone is always logged in here.
 */
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { PurchaseItem, WorkCard as WorkCardData } from "../api/types";
import { formatPrice } from "../utils/format";
import WorkCard from "../components/WorkCard";

export default function Library() {
  const {
    data: purchases,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: ["purchases"],
    queryFn: () => api.get<{ items: PurchaseItem[] }>(`/payments/purchases`),
  });

  const { data: following } = useQuery({
    queryKey: ["works", "following"],
    queryFn: () => api.get<{ items: WorkCardData[] }>(`/works/following`),
  });

  if (isPending) return <p className="text-slate-500">Loading Library...</p>;
  if (isError)
    return (
      <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
        {error.message}
      </p>
    );

  return (
    <div className="space-y-12">
      {/* WORKS FROM FOLLOWED AUTHORS*/}
      <section>
        <h2 className="font-serif text-2xl font-bold text-slate-900">
          Works from authors you follow
        </h2>
        {!following?.items.length ? (
          <p className="mt-4 text-sm text-slate-500">
            No works from followed authors yet. Follow a writer to see their
            stories here.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {following.items.map((w) => (
              <WorkCard key={w.id} work={w} />
            ))}
          </div>
        )}
      </section>
      {/*  CHAPTERS YOU BOUGHT */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-2xl font-bold text-slate-900">
            Chapters you bought
          </h2>
        </div>

        {!purchases?.items.length ? (
          <p className="text-sm text-slate-500">
            You haven't bought any chapters yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-white text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-medium">Work / chapter</th>
                  <th className="px-6 py-4 font-medium">Date</th>
                  <th className="px-6 py-4 font-medium">Amount</th>
                  <th className="px-6 py-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {purchases.items.map((purchase) => (
                  <tr key={purchase.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {purchase.work.title} — Chapter {purchase.chapter.number}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {/* Formatting date */}
                      {new Date(purchase.purchasedAt).toLocaleDateString(
                        "en-GB",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        },
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-900">
                      {formatPrice(purchase.amountCents)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/works/${purchase.work.id}/chapters/${purchase.chapter.number}`}
                        className="rounded border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Read
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
