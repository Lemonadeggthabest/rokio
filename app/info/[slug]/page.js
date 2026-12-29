import Link from "next/link";
import { notFound } from "next/navigation";
import { INFO_PAGES, INFO_SLUGS } from "../content";

export function generateStaticParams() {
  return INFO_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = INFO_PAGES[slug];
  return { title: page ? page.title : "Info" };
}

const SIDEBAR_LINKS = [
  { slug: "help", label: "Help Center" },
  { slug: "about-us", label: "About Us" },
  { slug: "parents", label: "For Parents" },
  { slug: "terms", label: "Terms of Use" },
  { slug: "privacy", label: "Privacy Policy" },
  { slug: "cookies", label: "Cookie Options" },
  { slug: "accessibility", label: "Accessibility" },
  { slug: "jobs", label: "Jobs" },
];

export default async function InfoPage({ params }) {
  const { slug } = await params;
  const page = INFO_PAGES[slug];
  if (!page) notFound();

  return (
    <div className="max-w-5xl mx-auto w-full px-6 mt-5 pb-8">
      <h1 className="text-[32px] font-extrabold leading-none">{page.title}</h1>
      <p className="text-gray-300 mt-2 max-w-3xl">{page.intro}</p>

      <div className="grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] gap-5 mt-5">
        <div className="section rounded-lg p-2 h-fit">
          {SIDEBAR_LINKS.map((entry) => (
            <Link
              key={entry.slug}
              href={`/info/${entry.slug}`}
              className={`block px-3 py-2 rounded-md text-sm font-medium hover:no-underline ${
                entry.slug === slug ? "bg-white text-black" : "text-gray-200 hover:bg-black/20"
              }`}
            >
              {entry.label}
            </Link>
          ))}
        </div>

        <div className="section rounded-lg p-6">
          {page.topics && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {page.topics.map((topic) => (
                <div key={topic.title} className="bg-black/20 rounded-lg p-4">
                  <div className="font-bold">{topic.title}</div>
                  <p className="text-sm text-gray-300 mt-1">{topic.description}</p>
                </div>
              ))}
            </div>
          )}
          {page.sections.map((section) => (
            <div key={section.heading} className="mb-5 last:mb-0">
              <h2 className="text-xl font-bold mb-1.5">{section.heading}</h2>
              {section.paragraphs.map((paragraph, index) => (
                <p key={index} className="text-gray-300 mb-2 last:mb-0">
                  {paragraph}
                </p>
              ))}
            </div>
          ))}
          {slug === "help" && (
            <div className="mt-4 pt-4 border-t border-neutral-600 text-sm text-gray-400">
              Still need help? Visit the{" "}
              <Link href="/report-abuse" className="text-emerald-400 hover:underline">
                Report Abuse
              </Link>{" "}
              page.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
