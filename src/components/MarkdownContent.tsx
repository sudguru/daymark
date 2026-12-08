import { lazy, Suspense } from "react";

const MarkdownPreview = lazy(() => import("./MarkdownPreview"));

export function MarkdownContent({ source }: { source: string }) {
  if (!source.trim()) return null;

  return (
    <Suspense fallback={null}>
      <MarkdownPreview source={source} />
    </Suspense>
  );
}
