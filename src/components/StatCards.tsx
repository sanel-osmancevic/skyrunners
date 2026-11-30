// Kartice sa zbirovima – koriste ih početna člana i grupni pregled tabele uspeha.

export const statCardCls = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm";

export function Stat({ label, value, className = "" }: { label: string; value: number | string; className?: string }) {
  return (
    <div className={`${statCardCls} flex flex-col ${className}`}>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-auto pt-1 text-3xl font-bold text-brand">{value}</p>
    </div>
  );
}
