import { contacts } from "../content";
import CopyText from "../CopyText";
import { usePageTitle } from "../Layout";

export default function Contact() {
  usePageTitle("Contact");
  return (
    <div className="prose">
      <h1>Contact</h1>
      <p className="lead">I’m looking for software engineering roles. Email is the quickest way to reach me.</p>
      <ul className="contacts">
        {contacts.map((c) => (
          <li key={c.label}>
            <span className="contacts__label">{c.label}</span>
            {c.href ? <a href={c.href} target="_blank" rel="noreferrer">{c.value}</a> : <CopyText text={c.value} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
