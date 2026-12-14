import { Link } from "react-router-dom";
import { usePageTitle } from "../Layout";

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <div className="prose">
      <h1>Page not found</h1>
      <p className="lead">This address doesn’t match a page on the site. Pick one from the menu, or <Link to="/">go to the home page</Link>.</p>
    </div>
  );
}
