import Link from 'next/link';

export default function Container({
  children, title, href = null, titlehref = false, noSeeAll = false,
}) {
  const titleNode = titlehref && href
    ? <Link href={href}>{title}</Link>
    : title;

  return (
    <div className="mb-10">
      <div className="flex">
        <div className="font-bold text-xl flex-1">{titleNode}</div>
        {!noSeeAll && href && (
          <Link href={href} className="font-medium flex items-center">
            See All
            <span className="icon-spritesheet-2 icon-arrow-right ml-2 opacity-90" />
          </Link>
        )}
      </div>
      <div className="px-1 py-2">
        {children}
      </div>
    </div>
  );
}
