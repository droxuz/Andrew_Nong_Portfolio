import { profile } from "../content";
import { usePageTitle } from "../Layout";

export default function Home() {
  usePageTitle();
  return (
    <figure className="portrait">
      <img src={profile.portrait.src} alt={profile.portrait.alt} />
    </figure>
  );
}
