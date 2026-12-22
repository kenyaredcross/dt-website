import Link from "next/link";
import { type Project, CL } from "../data/content";
import { absolutizeFileLinks, fileUrl } from "../lib/files";
import Arrow from "./Arrow";
import ProjectChapterNav, { type ChapterLink } from "./ProjectChapterNav";

export interface NextProject {
  s: string;
  n: string;
  sum: string;
  img: string;
}

type Block = { type: "p"; text: string } | { type: "ul"; items: string[] };

/**
 * Turn a plain-text case section into paragraphs and lists. Each line is a
 * paragraph; a line ending in ":" introduces a list, and the short lines that
 * follow it are its items (a long line or a blank line ends the list).
 */
function parseBody(body: string): Block[] {
  const lines = body.split(/\n/).map((l) => l.trim());
  const blocks: Block[] = [];
  let list: string[] | null = null;
  for (const line of lines) {
    if (!line) { list = null; continue; }
    if (list && line.length <= 160) { list.push(line); continue; }
    list = null;
    blocks.push({ type: "p", text: line });
    if (line.endsWith(":")) {
      list = [];
      blocks.push({ type: "ul", items: list });
    }
  }
  return blocks.filter((b) => b.type === "p" || b.items.length);
}

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

function hostOf(url: string): string {
  try { return new URL(url).host.replace(/^www\./, ""); } catch { return url; }
}

const isImpact = (s: { eyebrow: string; heading: string }) => /impact|result|outcome/i.test(`${s.eyebrow} ${s.heading}`);
const AV_BG = ["#fde2e0", "#ececec", "var(--red)", "#0a0a0a"];
const AV_FG = ["#0a0a0a", "#0a0a0a", "#fff", "#fff"];

export default function ProjectDetail({ project: p, next }: { project: Project; next?: NextProject | null }) {
  const sections = p.sections ?? [];
  const tech = p.tech ?? [];
  const partners = p.partners ?? [];
  const posts = p.posts ?? [];
  const cover = fileUrl(p.img);
  // The rich-text editor saves "<p><br></p>" for an empty field, so check for real text.
  const hasDescription = !!(p.description ?? "").replace(/<[^>]*>|&nbsp;/g, "").trim();

  const chapters: ChapterLink[] = [];
  if (hasDescription) chapters.push({ id: "overview", num: "00", label: "Overview" });
  sections.forEach((s, i) => chapters.push({ id: `ch-${i + 1}`, num: String(i + 1).padStart(2, "0"), label: s.eyebrow || s.heading }));
  if (p.members.length) chapters.push({ id: "team", num: "", label: "The team" });
  if (posts.length) chapters.push({ id: "writing", num: "", label: "Related writing" });

  const facts: { k: string; v: React.ReactNode }[] = [];
  if (p.status) facts.push({ k: "Status", v: <span className={`pj-status s-${p.status.toLowerCase()}`}>{p.status}</span> });
  if (p.members.length) facts.push({ k: "Team", v: `${p.members.length} ${p.members.length === 1 ? "person" : "people"}` });
  if (tech.length) facts.push({ k: "Built with", v: tech.join(", ") });
  if (p.live) facts.push({ k: "Live at", v: <a href={p.live} target="_blank" rel="noopener">{hostOf(p.live)}</a> });
  if (p.repo) facts.push({ k: "Code", v: <a href={p.repo} target="_blank" rel="noopener">{hostOf(p.repo)}</a> });

  return (
    <article className="pj">
      {/* ── hero ── */}
      <header className={`pj-hero${cover ? " has-img" : ""}`}>
        {cover && <img className="pj-hero-img" src={cover} alt="" aria-hidden="true" />}
        {!cover && (
          <div className="pj-hero-shapes" aria-hidden="true">
            <span className="prj-shape prj-shape-1" />
            <span className="prj-shape prj-shape-2" />
            <span className="prj-shape prj-shape-3" />
            <span className="prj-shape prj-shape-dot" />
          </div>
        )}
        <nav className="pj-crumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link><Arrow /><Link href="/projects">Projects</Link><Arrow /><span>{p.n}</span>
        </nav>
        <div className="pj-hero-in">
          <span className="prj-eyebrow">Project</span>
          <h1 className="pj-title">{p.n}</h1>
          {p.sum && <p className="pj-sum">{p.sum}</p>}
          {(p.live || p.repo) && (
            <div className="pj-actions">
              {p.live && (
                <a className="cb" href={p.live} target="_blank" rel="noopener">
                  Visit live site <span className="ar"><Arrow /></span>
                </a>
              )}
              {p.repo && <a className="pj-ghost" href={p.repo} target="_blank" rel="noopener">View repository</a>}
            </div>
          )}
        </div>
      </header>

      <div className="pj-in">
        {/* ── at a glance ── */}
        {facts.length > 0 && (
          <dl className="pj-facts">
            {facts.map((f) => (
              <div key={f.k}><dt>{f.k}</dt><dd>{f.v}</dd></div>
            ))}
          </dl>
        )}

        {/* ── story ── */}
        <div className="pj-body">
          {chapters.length > 1 && <ProjectChapterNav items={chapters} />}

          <div className="pj-main">
            {hasDescription && (
              <section className="pj-ch rv" id="overview">
                <div className="pj-ch-head"><span className="pj-ch-num">00</span><span className="pj-ch-tag">Overview</span></div>
                <div className="pj-prose rte" dangerouslySetInnerHTML={{ __html: absolutizeFileLinks(p.description) }} />
              </section>
            )}

            {sections.map((s, i) => {
              const showTag = s.eyebrow && s.eyebrow.trim().toLowerCase() !== s.heading.trim().toLowerCase();
              return (
                <section className={`pj-ch rv${isImpact(s) ? " pj-ch-dark" : ""}`} id={`ch-${i + 1}`} key={i}>
                  <div className="pj-ch-head">
                    <span className="pj-ch-num">{String(i + 1).padStart(2, "0")}</span>
                    {showTag && <span className="pj-ch-tag">{s.eyebrow}</span>}
                  </div>
                  <h2>{s.heading}</h2>
                  <div className="pj-prose">
                    {parseBody(s.body).map((b, j, all) =>
                      b.type === "p"
                        // The first paragraph is a lead only when more text follows it.
                        ? <p key={j} className={j === 0 && all.length > 1 ? "lead" : undefined}>{b.text}</p>
                        : <ul key={j}>{b.items.map((it, k) => <li key={k}>{it}</li>)}</ul>,
                    )}
                  </div>
                </section>
              );
            })}

            {!hasDescription && sections.length === 0 && (
              <section className="pj-ch"><div className="pj-prose"><p className="lead">{p.sum}</p></div></section>
            )}
          </div>
        </div>

        {/* ── team ── */}
        {p.members.length > 0 && (
          <section className="pj-team rv" id="team">
            <div className="pj-sec-head">
              <span className="prj-eyebrow">The team</span>
              <h2>The people behind it.</h2>
            </div>
            <div className="pj-team-grid">
              {p.members.map((m, i) => {
                const photo = fileUrl(m.photo);
                return (
                  <Link className="pj-person" href={`/team/${m.s}`} key={m.s}>
                    <span className="pj-person-img" style={photo ? undefined : { background: AV_BG[i % 4], color: AV_FG[i % 4] }}>
                      {photo ? <img src={photo} alt={m.n} loading="lazy" /> : <b>{m.i || initials(m.n)}</b>}
                    </span>
                    <span className="pj-person-meta">
                      <b>{m.n}</b>
                      {m.role && <em>{m.role}</em>}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* ── partners ── */}
        {partners.length > 0 && (
          <section className="pj-partners rv">
            <span className="pj-partners-lbl">Partners and collaborators</span>
            <ul>
              {partners.map((pt, i) => (
                <li key={i}>
                  {pt.url ? <a href={pt.url} target="_blank" rel="noopener">{pt.n}</a> : <span>{pt.n}</span>}
                  {pt.type && <em>{pt.type}</em>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── related writing ── */}
        {posts.length > 0 && (
          <section className="pj-writing rv" id="writing">
            <div className="pj-sec-head">
              <span className="prj-eyebrow">Related writing</span>
              <h2>Stories from this work.</h2>
            </div>
            <div className="pj-writing-grid">
              {posts.map((post) => (
                <Link className="pj-post" href={`/blog/${post.s}`} key={post.s}>
                  <span className={`pj-post-cat ${post.c}`}>{CL[post.c]}</span>
                  <h3>{post.n}</h3>
                  {post.d && <p>{post.d}</p>}
                  <span className="pj-post-read">Read the story <Arrow /></span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ── next project ── */}
        {next && (
          <Link className="pj-next rv" href={`/projects/${next.s}`}>
            <span className="pj-next-text">
              <span className="prj-eyebrow">Next project</span>
              <b>{next.n}</b>
              {next.sum && <span className="pj-next-sum">{next.sum}</span>}
              <span className="pj-next-go">View project <Arrow /></span>
            </span>
            <span className="pj-next-img">
              {next.img ? <img src={fileUrl(next.img)} alt="" loading="lazy" /> : <span className="pj-next-ini">{initials(next.n)}</span>}
            </span>
          </Link>
        )}
      </div>

      {/* ── call to action (same treatment as the home page) ── */}
      <section className="cs">
        <div className="ci rv">
          <h2>Have an idea we could build together?</h2>
          <div className="cr">
            <p>We partner with organisations to bring faster, smarter help to the communities Kenya Red Cross serves.</p>
            <Link className="cb" href="/partner">
              Partner with us <span className="ar"><Arrow /></span>
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}
