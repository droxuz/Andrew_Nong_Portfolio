import { projects } from "../content";
import { usePageTitle } from "../Layout";

export default function Projects() {
  usePageTitle("Projects");
  return (
    <div className="prose prose--wide">
      <h1>Projects</h1>
      <p className="lead">What I’m building now, then earlier work in machine learning, hardware and the web.</p>
      <ul className="projects">
        {projects.map((p) => (
          <li key={p.name} className="project">
            {p.image ? (
              <img className="project__image" src={p.image} alt={p.alt} loading="lazy" />
            ) : (
              <ul className="project__image project__card" aria-hidden="true">
                {p.stack.map((s) => <li key={s}>{s}</li>)}
              </ul>
            )}
            <div className="project__body">
              <h2>{p.name}</h2>
              <p className="project__kind">{p.kind} · {p.dates}</p>
              <p>{p.desc}</p>
              <p className="project__stack">{p.stack.join(", ")}</p>
              <ul className="project__links">
                {p.links.map((l) => (
                  <li key={l.href}><a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
