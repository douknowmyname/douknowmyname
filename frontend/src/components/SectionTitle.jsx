export default function SectionTitle({ eyebrow, title, subtitle, right }) {
  return (
    <div className="flex items-end justify-between mb-6">
      <div>
        {eyebrow && (
          <div className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 mb-2">
            {eyebrow}
          </div>
        )}
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-zinc-400 mt-2 max-w-xl">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
