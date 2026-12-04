export default function ThinkingDots({
  label,
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 ${className}`}
      role="status"
      aria-live="polite"
    >
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          className="h-1.5 w-1.5 animate-blink rounded-full bg-current"
          style={{ animationDelay: `${dot * 160}ms` }}
        />
      ))}
      {label && <span className="ml-1">{label}</span>}
    </span>
  );
}
