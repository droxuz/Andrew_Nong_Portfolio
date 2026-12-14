import { projects } from "../content";
import { usePageTitle } from "../Layout";

export default function Projects() {
  usePageTitle("Projects");
  return (
    <div className="prose prose--wide">
      <h1>Projects</h1>
      <p className="lead">Six builds, from FPGA hardware to live web apps.</p>
      <ul className="projects">
        {projects.map((p) => (
          <li key={p.name} className="project">
            <img className="project__image" src={p.image} alt={p.alt} loading="lazy" />
            <div className="project__body">
              <h2>{p.name}</h2>
              <p className="project__kind">{p.kind}</p>
              <p>{p.desc}</p>
              <p className="project__stack">{p.stack}</p>
              <a href={p.href} target="_blank" rel="noreferrer">{p.link}</a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
