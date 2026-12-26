"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="py-24 text-center">
      <h1 className="text-xl font-semibold">وقع مشكل</h1>
      <p className="mt-2 text-sm text-muted">المعطيات ديالك باقية. عاود جرب.</p>
      <button className="btn mt-4" onClick={reset}>عاود</button>
    </div>
  );
}
