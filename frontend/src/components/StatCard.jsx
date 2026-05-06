export default function StatCard({ label, value, delta, testid, accent }) {
  const deltaColor = delta == null ? "text-zinc-500" : delta >= 0 ? "text-growth" : "text-decline";
  return (
    <div className="card-flat p-6 flex flex-col gap-3" data-testid={testid}>
      <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">{label}</div>
      <div
        className={`text-3xl font-semibold tabular ${accent ? "text-growth" : "text-white"}`}
        data-testid={`${testid}-value`}
      >
        {value}
      </div>
      {delta !== undefined && (
        <div className={`text-xs tabular ${deltaColor}`}>
          {delta >= 0 ? "▲" : "▼"} {Math.abs(Number(delta) || 0).toFixed(2)}%
        </div>
      )}
    </div>
  );
}
