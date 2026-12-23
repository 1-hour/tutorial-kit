export function SelfTestCard({ id, question, children }: { id: string; question: string; children: React.ReactNode }) {
  return (
    <details id={id} className="not-prose my-3 rounded-lg border bg-muted/30 px-4 py-2">
      <summary className="flex min-h-11 cursor-pointer items-center rounded-md py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
        {question}
      </summary>
      <div className="border-t py-3 text-sm">{children}</div>
    </details>
  );
}
