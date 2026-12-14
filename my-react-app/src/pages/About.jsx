import { about, experience, photos, skills } from "../content";
import { usePageTitle } from "../Layout";

export default function About() {
  usePageTitle("About");
  return (
    <article className="prose">
      <h1>About</h1>
      {about.map((p) => <p key={p.slice(0, 24)} className="lead">{p}</p>)}

      <section aria-labelledby="experience">
        <h2 id="experience">Experience</h2>
        {experience.map((x) => (
          <div key={x.org} className="job">
            <h3>{x.role}</h3>
            <p className="job__meta">{x.org} · {x.dates}</p>
            <ul>
              {x.points.map((pt) => <li key={pt.slice(0, 24)}>{pt}</li>)}
            </ul>
            <p className="job__meta">{x.stack.join(", ")}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="skills">
        <h2 id="skills">Skills</h2>
        <dl className="skills">
          {skills.map((s) => (
            <div key={s.group} className="skills__row">
              <dt>{s.group}</dt>
              <dd>{s.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="outside">
        <h2 id="outside">Outside of engineering</h2>
        <ul className="photos">
          {photos.map((ph) => (
            <li key={ph.caption}>
              <figure>
                <img src={ph.src} alt={ph.alt} loading="lazy" />
                <figcaption>{ph.caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
