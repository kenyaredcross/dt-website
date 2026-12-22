"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CL, IC, type Post, type PostPerson } from "../data/content";
import Arrow from "./Arrow";
import { absolutizeFileLinks, fileUrl } from "../lib/files";

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "DT";
}

// "FEATURED WORK" / "key note" -> "Featured Work" / "Key Note"
function titleCase(text: string): string {
  return text.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function Avatar({ person, name, size = "md" }: { person?: PostPerson; name: string; size?: "sm" | "md" | "lg" }) {
  const photo = fileUrl(person?.photo);
  return (
    <span className={`bp-av ${size}`} title={name}>
      {photo ? <img src={photo} alt="" /> : (person?.i || initials(name))}
    </span>
  );
}

export default function BlogPostPageView({ post, allPosts }: { post: Post; allPosts: Post[] }) {
  const router = useRouter();
  const progRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    const prog = progRef.current;
    if (!prog) return;
    const onScroll = () => {
      const d = document.documentElement;
      prog.style.width = (d.scrollTop / Math.max(1, d.scrollHeight - d.clientHeight) * 100) + "%";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const wordCount = post.b.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  const readTime = Math.max(1, Math.round(wordCount / 200));
  const recent = allPosts.filter((p) => p.s !== post.s).slice(0, 5);
  const cover = fileUrl(post.img);
  const people = post.people ?? [];
  const authorPerson = post.author ? people.find((pp) => pp.s === post.author!.s) : undefined;
  const contributors = post.contributors ?? [];
  // author first, then contributors (people without a profile have no slug)
  const involved = [
    ...(post.author ? [{ key: `a-${post.author.s}`, slug: post.author.s, name: post.author.n, role: "Author", person: authorPerson }] : []),
    ...contributors
      .filter((c) => !post.author || !c.s || c.s !== post.author.s)
      .map((c) => ({ key: c.s || c.n, slug: c.s, name: c.n, role: c.role, person: people.find((x) => (c.s ? x.s === c.s : x.n === c.n)) })),
  ];

  function copyLink() {
    try { navigator.clipboard.writeText(location.href); }
    catch { /* noop */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/blog?q=${encodeURIComponent(term)}` : "/blog");
  }

  return (
    <div className="bp">
      <div className="vpr" ref={progRef} />
      <div className="bp-in">
        <nav className="bp-crumb" aria-label="Breadcrumb">
          <Link href="/blog">Blog</Link><Arrow /><Link href={`/blog?c=${post.c}`}>{titleCase(CL[post.c])}</Link><Arrow /><span>{post.n}</span>
        </nav>

        <div className="bp-grid">
          {/* ── main column ── */}
          <div className="bp-main">
            <article className="bp-card bp-article">
              <figure className={`bp-cover ${post.c}`}>
                {cover
                  ? <img src={cover} alt={post.n} />
                  : <span className="bp-cover-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC[post.c] }} />}
              </figure>

              <div className="bp-body">
                <div className="bp-tags">
                  <span className="bp-cat">{CL[post.c]}</span>
                  {post.k && <span className="bp-label">{post.k}</span>}
                  {post.f && <span className="bp-label bp-feat">Featured</span>}
                </div>
                <h1 className="bp-title">{post.n}</h1>
                {post.d && <p className="bp-sum" title={post.d}>{post.d}</p>}

                <div className="bp-meta">
                  <div className="bp-by">
                    <Avatar person={authorPerson} name={post.author?.n ?? "Digital Transformation"} />
                    <div>
                      {post.author
                        ? <Link href={`/team/${post.author.s}`}><b>{post.author.n}</b></Link>
                        : <b>Digital Transformation Department</b>}
                      <span>
                        {[formatDate(post.dt), `${readTime} min read`].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                  </div>
                  <button className="bp-copy" onClick={copyLink} aria-live="polite">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                    </svg>
                    {copied ? "Link copied" : "Copy link"}
                  </button>
                </div>

                <div className="vc rte" dangerouslySetInnerHTML={{ __html: absolutizeFileLinks(post.b) }} />

                {post.projects && post.projects.length > 0 && (
                  <div className="bp-projects">
                    <span>Related projects</span>
                    {post.projects.map((p) => (
                      <Link href={`/projects/${p.s}`} key={p.s}>{p.n} <Arrow /></Link>
                    ))}
                  </div>
                )}
              </div>
            </article>

          </div>

          {/* ── sidebar ── */}
          <aside className="bp-side">
            <form className="bp-card bp-search" onSubmit={search} role="search">
              <button type="submit" aria-label="Search stories">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16.6" y2="16.6" />
                </svg>
              </button>
              <input type="search" placeholder="Search stories..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search stories" />
            </form>

            {involved.length > 0 && (
              <div className="bp-card">
                <h3>People involved</h3>
                <ul className="bp-ppl">
                  {involved.map(({ key, slug, name, role, person }) => {
                    const row = (
                      <>
                        <Avatar person={person} name={name} />
                        <span className="bp-ppl-text">
                          <b>{name}{!slug && <em className="bp-guest">Guest</em>}</b>
                          {role && <span>{role}</span>}
                        </span>
                      </>
                    );
                    return (
                      <li key={key}>
                        {slug ? <Link href={`/team/${slug}`}>{row}<Arrow /></Link> : <div>{row}</div>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {recent.length > 0 && (
              <div className="bp-card">
                <h3>Recent stories</h3>
                <ul className="bp-recent">
                  {recent.map((p) => (
                    <li key={p.s}>
                      <Link href={`/blog/${p.s}`}>
                        <span className={`bp-thumb ${p.c}`}>
                          {p.img
                            ? <img src={fileUrl(p.img)} alt="" loading="lazy" />
                            : <span dangerouslySetInnerHTML={{ __html: IC[p.c] }} />}
                        </span>
                        <span className="bp-recent-text">
                          <b>{p.n}</b>
                          <em>{[formatDate(p.dt), titleCase(CL[p.c])].filter(Boolean).join(" · ")}</em>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link className="bp-all" href="/blog">All stories <Arrow /></Link>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
