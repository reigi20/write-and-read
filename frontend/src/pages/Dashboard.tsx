/**
 * FILE: pages/Dashboard.tsx - the writer's own works (wireframe W06).
 * It is only reachable through <ProtectedRoute>, so someone is always logged in here.
 * No :workId in the URL: the server knows who is asking from the token (GET /works/mine).
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { MyWork } from '../api/types';



export default function Dashboard() {
  
    const { data, isPending, isError, error } = useQuery({
        // 'myWorks' is its own cache label, different from ['work', id], so refreshing one never touches the other.
        queryKey: ['myWorks'],
        queryFn: () => api.get<{items: MyWork[] }>(`/works/mine`),
    });

    const queryClient=useQueryClient();

    const deleteWork= useMutation({
        mutationFn: (workId: number) => api.delete(`/works/${workId}`),
        onSuccess: () => {
            //The list on screen is now old: we have to fetch it again.
            queryClient.invalidateQueries({ queryKey: ['myWorks']});
        },
    });

    if (isPending) return <p className="text-slate-500">Loading works...</p>;
    if (isError) return <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error.message}</p>;

    return (
        <div className="space-y-6">
            <section>
                
                <h2 className="font-serif text-xl font-bold">My works</h2>
                 <Link to="/dashboard/works/new" className="btn-primary">New work</Link>
                {deleteWork.isError && (
                    <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                        {deleteWork.error.message}
                    </p>
                )}
                {data.items.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">No works yet.</p>
                ) : (
                    
                <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                    
                    {data.items.map((w) => (
                        <li key={w.id}>
                            <div className='flex items-center justify-between'>
                                <Link
                                to={`/dashboard/works/${w.id}`}
                                className="flex items-center justify-between px-4 py-3 hover:bg-slate-50">
                                    <span>{w.title}</span>
                                    <span className="ml-2 text-sm text-slate-500">
                                        {w.status} · {w.chapterCount} published · {w.draftChapterCount} draft
                                    </span>
                                </Link>
                                <button className="rounded-md border border-red-200 px-3 py-1 text-sm text-red-700 hover:bg-red-50 mr-4" onClick={() => {
                                    if (window.confirm(`Delete "${w.title}" and its ${w.chapterCount + w.draftChapterCount} chapters? This cannot be undone.`)) {
                                        deleteWork.mutate(w.id);
                                    }
                                }}
                                    disabled={deleteWork.isPending}
                                >
                                    Delete
                                </button>

                            </div>
                            
                        </li>
                    ))}
                </ul>
            )}</section>
        </div>
  );
}