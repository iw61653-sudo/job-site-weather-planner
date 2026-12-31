import Link from 'next/link';

export function AppHeader({
  title,
  lede,
  actionHref,
  actionLabel,
}: {
  title: string;
  lede: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <header className="topbar">
      <div>
        <p className="site-meta">
          <Link href="/">Job Site Weather Planner</Link>
        </p>
        <h1 className="brand">{title}</h1>
        <p className="lede">{lede}</p>
      </div>
      {actionHref && actionLabel ? (
        <Link className="button" href={actionHref}>
          {actionLabel}
        </Link>
      ) : null}
    </header>
  );
}
