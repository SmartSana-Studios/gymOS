export default function InsightsLoading() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded bg-primary/10" />
      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="h-56 w-full animate-pulse rounded-md bg-primary/10" />
        ))}
      </div>
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 w-full animate-pulse rounded bg-primary/10" />
        ))}
      </div>
    </div>
  );
}
