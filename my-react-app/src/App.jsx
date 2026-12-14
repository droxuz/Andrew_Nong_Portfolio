import { useCallback, useEffect, useState } from "react";
import "./App.css";
import { useWorld } from "./world/useWorld";
import { BIOMES, BIOME_IDS, LAYERS } from "./world/model";
import { PX, T } from "./world/pixel";
import { buildOverworld, frameOverworld, SPAWN_ROWS } from "./world/overworld";
import { buildUnderground, buildCaverns, frameCaverns, buildUnderworld, frameUnderworld } from "./world/depths";
import Scene from "./world/Scene";
import PixelArt, { SPRITES, oreSprite } from "./ui/PixelArt";
import { about, photos, skills, projects, contacts } from "./content";

const GROUND_PX = SPAWN_ROWS * T * PX; // ground height under the player, in CSS px
const FEET_PER_PX = 2 / (T * PX); // one tile is two feet deep

function weatherIcon(world) {
  const k = world.weather.kind;
  if (k === "snow") return SPRITES.snow;
  if (k === "rain" || k === "storm") return SPRITES.rain;
  if (k === "cloudy") return SPRITES.cloud;
  return world.sky.isDay ? SPRITES.sun : SPRITES.moon;
}

function Choice({ options, value, onChange, label }) {
  return (
    <div className="hud__row" role="group" aria-label={label}>
      <span className="hud__label">{label}</span>
      <div className="hud__choices">
        {options.map((o) => (
          <button key={o.label} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Hud({ world, biomeOverride, setBiomeOverride, timeOverride, setTimeOverride }) {
  const temp = world.weather.tempC == null ? "" : `, ${Math.round(world.weather.tempC)}°C`;
  return (
    <details className="hud slab">
      <summary>
        <PixelArt sprite={weatherIcon(world)} scale={2} />
        <span>Toronto, {world.timeLabel}{temp}, {world.weather.label.toLowerCase()}</span>
      </summary>
      <Choice
        label="Surface"
        value={biomeOverride}
        onChange={setBiomeOverride}
        options={[{ label: "Live", value: null }, ...BIOME_IDS.map((id) => ({ label: BIOMES[id].label, value: id }))]}
      />
      <Choice
        label="Time"
        value={timeOverride}
        onChange={setTimeOverride}
        options={[{ label: "Live", value: null }, { label: "Day", value: "day" }, { label: "Night", value: "night" }]}
      />
      <p className="hud__note">
        {world.live ? "Live weather from Open-Meteo, wind " + Math.round(world.weather.windKmh) + " km/h." : "Weather is offline, so the season picks the biome."}
      </p>
    </details>
  );
}

function useDepth() {
  const [state, setState] = useState({ layer: "sky", readout: "" });
  const measure = useCallback(() => {
    const probe = window.scrollY + window.innerHeight * 0.45;
    let layer = LAYERS[0].id;
    LAYERS.forEach((l) => {
      const el = document.getElementById(l.id);
      if (el && el.getBoundingClientRect().top + window.scrollY <= probe) layer = l.id;
    });
    const ground = document.getElementById("ground");
    let readout = "";
    if (ground) {
      const ft = Math.round((probe - (ground.getBoundingClientRect().top + window.scrollY)) * FEET_PER_PX);
      readout = Math.abs(ft) < 12 ? "Surface level" : ft < 0 ? `${-ft} ft up` : `${ft} ft down`;
    }
    setState((s) => (s.layer === layer && s.readout === readout ? s : { layer, readout }));
  }, []);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, [measure]);
  return state;
}

function DepthMeter() {
  const { layer, readout } = useDepth();
  return (
    <nav className="depth slab" aria-label="Layers">
      <p className="depth__readout" aria-live="off">{readout}</p>
      <ol>
        {LAYERS.map((l) => (
          <li key={l.id}>
            <a href={`#${l.id}`} aria-current={layer === l.id ? "location" : undefined}>
              <span className="depth__tick" aria-hidden="true" />
              {l.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default function App() {
  const controls = useWorld();
  const { world } = controls;
  const biome = world.biome;

  // The browser tries to jump to a #layer link before React has rendered it.
  useEffect(() => {
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView();
  }, []);

  return (
    <div className={`world world--${biome}`}>
      <a className="skip" href="#surface">Skip to content</a>
      <DepthMeter />

      <main>
        <section className="overworld" aria-label="Sky and surface">
          <Scene
            buildKey={`over-${biome}`}
            build={(w, h) => buildOverworld(w, h, biome, Math.min(h, Math.round(window.innerHeight / PX)))}
            frame={(ctx, s, t) => frameOverworld(ctx, s, t, world)}
          />
          <Hud {...controls} />
          <header id="sky" className="hero">
            <h1>Andrew Nong</h1>
            <p className="hero__lead">Software engineering student at York University. I build across hardware and the web.</p>
            <p className="hero__note">
              {controls.biomeOverride
                ? `You picked the ${BIOMES[biome].label.toLowerCase()}. Choose Live in the corner menu to follow Toronto again.`
                : `${world.reason}, so the surface below is ${BIOMES[biome].label.toLowerCase()}. The sky follows Toronto’s weather and time.`}
            </p>
            <a className="button" href="#surface">
              <PixelArt sprite={SPRITES.pickaxe} scale={3} />
              Dig down
            </a>
          </header>

          <div id="surface" className="layer layer--surface">
            <article className="slab sign">
              <h2>About</h2>
              {about.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
            </article>
            <ul className="frames">
              {photos.map((ph) => (
                <li key={ph.caption}>
                  <figure className="frame">
                    <img src={ph.src} alt={ph.alt} loading="lazy" />
                    <figcaption>{ph.caption}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>
          <div id="ground" className="ground" style={{ height: GROUND_PX }}>
            <PixelArt sprite={SPRITES.player} scale={PX} className="player" label="Andrew’s character" />
          </div>
        </section>

        <section id="underground" className="layer layer--underground">
          <Scene buildKey={`under-${biome}`} build={(w, h) => buildUnderground(w, h, biome)} frame={(ctx, s) => ctx.drawImage(s.base, 0, 0)} animate={false} />
          <div className="slab content">
            <h2>Skills</h2>
            <div className="ores">
              {skills.map((s) => (
                <section key={s.group} className="ore-group">
                  <h3><PixelArt sprite={oreSprite(s.ore)} scale={3} />{s.group}</h3>
                  <ul>
                    {s.items.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </section>

        <section id="caverns" className="layer layer--caverns">
          <Scene buildKey={`cave-${biome}`} build={(w, h) => buildCaverns(w, h, biome)} frame={frameCaverns} />
          <div className="content content--wide">
            <div className="slab heading-slab">
              <h2>Projects</h2>
              <p>Six builds, from FPGA hardware to live web apps.</p>
            </div>
            <ul className="chests">
              {projects.map((p) => (
                <li key={p.name} className="slab chest">
                  <img src={p.image} alt={p.alt} loading="lazy" />
                  <h3><PixelArt sprite={SPRITES.chest} scale={2} />{p.name}</h3>
                  <p className="chest__kind">{p.kind}</p>
                  <p>{p.desc}</p>
                  <p className="chest__stack">{p.stack}</p>
                  <a href={p.href} target="_blank" rel="noopener noreferrer">{p.link}</a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="underworld" className="layer layer--underworld">
          <Scene buildKey={`hell-${biome}`} build={(w, h) => buildUnderworld(w, h, biome)} frame={frameUnderworld} />
          <div className="slab content">
            <h2>Contact</h2>
            <p>You’ve reached the bottom of the world. Say hello.</p>
            <ul className="contacts">
              {contacts.map((c) => (
                <li key={c.label}>
                  <a href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel={c.href.startsWith("http") ? "noopener noreferrer" : undefined}>
                    <span className="contacts__label">{c.label}</span>
                    <span>{c.value}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <footer className="footer">Andrew Nong, 2026. Every pixel here is drawn in code.</footer>
        </section>
      </main>
    </div>
  );
}
