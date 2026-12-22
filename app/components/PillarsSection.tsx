"use client";
import { useEffect, useRef } from "react";

const PILLARS = [
  {
    num: "01",
    title: "Empowered People",
    desc: "KRCS staff and volunteers are supported in developing relevant data and digital skills, allowing them to work effectively with the tools and processes introduced in the digital transformation process.",
  },
  {
    num: "02",
    title: "Inclusive Digital Systems Fit for Purpose",
    desc: "KRCS has adopted unified, suitable and user-friendly systems that improve operational efficiencies at HQ, region and branches, with processes to ensure ownership and inclusivity throughout the organisation.",
  },
  {
    num: "03",
    title: "Enhanced Data and Digital Partnerships",
    desc: "KRCS applies its partnership model to attract key partners in data and digital: private sector, academia, civil society.",
  },
  {
    num: "04",
    title: "Responsible Use of Data",
    desc: "KRCS has developed and implemented a body of policy that informs its digital transformation journey, ensuring all actions are grounded in humanitarian principles.",
  },
  {
    num: "05",
    title: "Data and Digital Innovation for Humanitarian Action",
    desc: "KRCS drives data and digital innovation at HQ, regional and branch level. Flagship projects are developed, piloted and adopted organisation-wide.",
  },
  {
    num: "06",
    title: "Community-Centered Digital Transformation",
    desc: "KRCS transforms into a digitally enabled national society, accountable to communities, centering community needs in the design of all digital interventions.",
  },
];

export default function PillarsSection() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    const io = new IntersectionObserver((es) => {
      es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.1 });
    section.querySelectorAll(".tmpl-roof, .tmpl-col, .tmpl-base").forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  return (
    <section className="pl-wrap" id="journey" ref={ref}>
      <div className="pl-head">
        <div className="eb">Strategic pillars · Digital Transformation</div>
        <h2>Our six pillars of digital transformation</h2>
        <p>The framework guiding Kenya Red Cross Society&apos;s journey from reactive relief to anticipatory, data-driven humanitarian action.</p>
      </div>

      {/* temple: roof (goal), six pillars, foundation */}
      <div className="tmpl" role="group" aria-label="Six pillars supporting a digitally transformed Kenya Red Cross Society">
        <div className="tmpl-roof">
          <span className="tmpl-pediment" aria-hidden="true" />
          <div className="tmpl-beam">
            <b>A digitally transformed Kenya Red Cross Society</b>
          </div>
        </div>

        <ol className="tmpl-cols">
          {PILLARS.map((p, i) => (
            <li key={p.num} className="tmpl-col" style={{ "--i": i } as React.CSSProperties}>
              <div className="tmpl-cap">
                <span className="tmpl-num">Pillar {p.num}</span>
                <h3>{p.title}</h3>
              </div>
              <p className="tmpl-shaft">{p.desc}</p>
            </li>
          ))}
        </ol>

        <div className="tmpl-base">
          <b>Grounded in humanitarian principles and accountability to communities</b>
        </div>
      </div>
    </section>
  );
}
