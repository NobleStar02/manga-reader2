export function ReaderFallback({ title }: { title: string }) {
  return (
    <div className="flex flex-1 flex-col bg-neutral-950 text-neutral-200">
      <div className="h-14 border-b border-neutral-800 px-4 py-4 text-sm font-semibold">{title}</div>
      <div className="flex flex-1 items-center justify-center text-sm text-neutral-400" role="status">
        Yükleniyor…
      </div>
    </div>
  );
}
