import { content, loggedIn } from "@/lib/server";
import Portfolio from "@/components/Portfolio";
import { notFound, redirect } from "next/navigation";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ page?: string[] }> };
export async function generateMetadata({ params }: Props) {
  const { page } = await params;
  if (page?.[0] === "preview")
    return {
      title: "Private preview",
      robots: { index: false, follow: false },
    };
  const { seo } = await content();
  return {
    title: seo.title,
    description: seo.description,
    openGraph: {
      title: seo.title,
      description: seo.description,
      images: seo.image ? [seo.image] : [],
    },
  };
}
export default async function Page({ params }: Props) {
  const { page = [] } = await params;
  const preview = page[0] === "preview";
  if (preview && !(await loggedIn())) redirect("/admin");
  const [view = "home", extra] = page.slice(preview ? 1 : 0);
  if (!["home", "projects", "contact"].includes(view) || extra) notFound();
  const data = structuredClone(await content(preview));
  data.navigation.links = data.navigation.links.filter((row) => !row.hidden);
  for (const section of Object.values(data.sections)) {
    section.items = section.items.filter((row) => !row.hidden);
  }
  if (view === "projects" && !data.sections.projects.items.length)
    redirect(preview ? "/preview" : "/");
  return <Portfolio data={data} preview={preview} view={view} />;
}
