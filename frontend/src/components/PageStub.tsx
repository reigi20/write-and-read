// FILE: components/PageStub.tsx - placeholder for screens that are designed (wireframe id shown) but not built yet.
// Each time we build a real page, its PageStub line in App.tsx is replaced.
interface PageStubProps {
  title: string;
  /** Id of the wireframe this screen follows, e.g. "W04". */
  wireframe?: string;
  phase?: string;
}

export default function PageStub({ title, wireframe, phase = 'Phase 3' }: PageStubProps) {
  return (
    <section className="mx-auto max-w-2xl rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
      <h1 className="font-serif text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-slate-500">Not built yet. Planned for {phase}.</p>
      {wireframe && <p className="mt-1 text-xs text-slate-400">Design reference: {wireframe}</p>}
    </section>
  );
}
