import { contacts } from "../content";
import { usePageTitle } from "../Layout";

export default function Contact() {
  usePageTitle("Contact");
  return (
    <div className="prose">
      <h1>Contact</h1>
      <p className="lead">I’m looking for software and hardware engineering roles. Email is the quickest way to reach me.</p>
      <ul className="contacts">
        {contacts.map((c) => (
          <li key={c.label}>
            <span className="contacts__label">{c.label}</span>
            <a href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">{c.value}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
