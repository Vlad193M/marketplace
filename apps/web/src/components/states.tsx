// Small presentational helpers so every data view renders loading / error /
// empty states consistently.

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <p className="state state--loading">{label}</p>;
}

export function ErrorState({ message }: { message: string }) {
  return (
    <p className="state state--error" role="alert">
      {message}
    </p>
  );
}

export function EmptyState({ message, children }: { message: string; children?: React.ReactNode }) {
  return (
    <div className="state state--empty">
      <span>{message}</span>
      {children}
    </div>
  );
}
