export const dynamic = "force-dynamic";

import Nav from "../../components/Nav";
import { frappeFetch } from "../../lib/frappe";
import { type Project } from "../../data/content";
import ProjectDetail, { type NextProject } from "../../components/ProjectDetail";
import { notFound } from "next/navigation";
import { buildMeta } from "../../lib/seo";
import { fileUrl } from "../../lib/files";

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [project, all] = await Promise.all([
    frappeFetch<Project>("krcs_dt_cms.dt_cms.api.get_project", { slug }).catch(() => null),
    frappeFetch<Project[]>("krcs_dt_cms.dt_cms.api.get_projects").catch(() => [] as Project[]),
  ]);
  if (!project) notFound();

  // The project after this one in display order, wrapping round to the first.
  let next: NextProject | null = null;
  if (all.length > 1) {
    const i = all.findIndex((p) => p.s === slug);
    const n = all[(i + 1) % all.length];
    if (n && n.s !== slug) next = { s: n.s, n: n.n, sum: n.sum, img: n.img };
  }

  return (
    <>
      <Nav />
      <ProjectDetail project={project} next={next} />
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await frappeFetch<Project>("krcs_dt_cms.dt_cms.api.get_project", { slug }).catch(() => null);
  if (!project) return buildMeta({ title: "Projects | Kenya Red Cross", path: "/projects" });
  return buildMeta({
    title: `${project.n} | Kenya Red Cross Digital Transformation`,
    description: project.sum,
    path: `/projects/${slug}`,
    image: project.img ? fileUrl(project.img) : undefined,
  });
}
