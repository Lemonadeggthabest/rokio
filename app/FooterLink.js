import Link from 'next/link';

export default function FooterLink({ children, href }) {
  return (
    <Link href={href} className="ml-4 mr-4 font-medium text-gray-400">
      {children}
    </Link>
  );
}
