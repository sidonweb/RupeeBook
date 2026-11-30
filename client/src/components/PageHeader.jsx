export default function PageHeader({ title, subtitle }) {
  return (
    <div>
      <h1 className="text-title font-bold">{title}</h1>
      {subtitle && <p className="text-label text-ink-muted">{subtitle}</p>}
    </div>
  );
}
