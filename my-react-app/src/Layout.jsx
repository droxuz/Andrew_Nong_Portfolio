import { useEffect } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { contacts, pages, profile } from "./content";
import CopyText from "./CopyText";

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title}, ${profile.name}` : profile.name;
  }, [title]);
}

export default function Layout() {
  const isHome = useLocation().pathname === "/";
  const email = contacts.find((c) => c.label === "Email");

  return (
    <div className={isHome ? "site site--home" : "site"}>
      <a className="skip" href="#content">Skip to content</a>
      <aside className="rail">
        <header className="rail__id">
          <Link className="rail__name" to="/">{profile.name}</Link>
          <p className="rail__role">{profile.role}</p>
        </header>

        <nav className="menu" aria-label="Main">
          <ul>
            {pages.map((p) => (
              <li key={p.path}>
                <NavLink className="menu__link" to={p.path}>
                  <span className="menu__label">{p.label}</span>
                  {isHome && <span className="menu__hint">{p.hint}</span>}
                  <span className="menu__line" aria-hidden="true" />
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <footer className="rail__foot">
          <p>{profile.location}</p>
          <CopyText text={email.value} />
        </footer>
      </aside>

      <main id="content" className="page" tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  );
}
