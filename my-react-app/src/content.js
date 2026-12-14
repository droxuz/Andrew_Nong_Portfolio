import portrait from "./Elements/web/gym_photo.jpg";
import snowboard from "./Elements/web/mslm_snowboarding.jpg";
import porsche from "./Elements/web/porsche_rennsport.jpg";
import food from "./Elements/web/good_eats.jpg";
import chairlift from "./Elements/web/chairlift.jpg";
import rcCar from "./Elements/web/rc_car.jpg";
import waterWizard from "./Elements/web/WaterWizard.jpg";
import animeNer from "./Elements/web/anime_ner_pipeline.png";
import hideoutHelper from "./Elements/HideoutHelperImage.png";
import platePlan from "./Elements/PlatePlan.png";
import powderPredictor from "./Elements/PowderPredictorImage.png";

export const profile = {
  name: "Andrew Nong",
  role: "Software engineering student at York University, building across hardware and the web.",
  location: "Toronto, Ontario",
  portrait: { src: portrait, alt: "Andrew Nong at the gym" },
};

// The menu and its order. `hint` is the one line shown under each label on the home page.
export const pages = [
  { path: "/about", label: "About", hint: "Background, skills and life outside code" },
  { path: "/projects", label: "Projects", hint: "Six builds, from FPGA hardware to live web apps" },
  { path: "/contact", label: "Contact", hint: "Email, GitHub and LinkedIn" },
];

export const about = [
  "I’m Andrew, a fourth-year Software Engineering student at York University. I’m looking for an opportunity to apply my skills and ship real impact with a strong team.",
  "I build across hardware and software: Arduino and FPGA work in Verilog, SystemVerilog, MATLAB and Java, and full-stack apps with React, Node.js, Firebase, Python and PostgreSQL.",
  "Outside of engineering I’m into fitness, gaming (Deadlock, Dark Souls, Escape From Tarkov), music, snowboarding, anime and motorsport (F1, GT3).",
];

export const skills = [
  { group: "Full-stack", items: ["React", "Next.js", "Node.js", "Firebase", "PostgreSQL", "Docker"] },
  { group: "Embedded", items: ["FPGA (DE10-Lite)", "SystemVerilog", "Verilog", "ESP32", "Arduino", "SPI and PWM"] },
  { group: "Languages", items: ["Java", "Python", "JavaScript", "TypeScript", "C", "SQL"] },
];

export const photos = [
  { src: snowboard, alt: "Snowboard and boots on a night slope", caption: "Night riding" },
  { src: chairlift, alt: "Andrew in a helmet and goggles on a chairlift", caption: "On the chairlift" },
  { src: porsche, alt: "A Porsche race car on display at Rennsport", caption: "Rennsport" },
  { src: food, alt: "A tray of tacos and sides", caption: "Good eats" },
];

export const projects = [
  {
    name: "FPGA Bluetooth Controlled Car",
    kind: "FPGA, hardware design",
    image: rcCar,
    alt: "The FPGA-controlled car on a lab bench",
    desc: "A DE10-Lite FPGA in SystemVerilog reads sensors over SPI and drives the motors with PWM. An ESP32 adds wireless control, and an ultrasonic sensor stops the car before obstacles.",
    stack: "SystemVerilog, DE10-Lite, ESP32, SPI, PWM",
    href: "https://github.com/droxuz/fpga-rc-car",
    link: "View the repository",
  },
  {
    name: "Powder Predictor",
    kind: "Full-stack web",
    image: powderPredictor,
    alt: "Powder Predictor web app",
    desc: "Rates ski conditions from real-time weather with a powder score from 0 to 100 that weighs snowfall, temperature and wind.",
    stack: "Next.js, TypeScript, PostgreSQL, Open-Meteo API",
    href: "https://powder-predictor.vercel.app/",
    link: "Open the live site",
  },
  {
    name: "HideoutHelper",
    kind: "Full-stack web",
    image: hideoutHelper,
    alt: "HideoutHelper web app",
    desc: "Tracks Escape From Tarkov hideout upgrades, with dynamic UI rendering over a NoSQL data model, real-time storage in Firestore and deployment on Firebase Hosting.",
    stack: "JavaScript, React, Firestore, Firebase Hosting",
    href: "https://hideouthelper-7c1a6.web.app/",
    link: "Open the live site",
  },
  {
    name: "Anime NER",
    kind: "NLP, in progress",
    image: animeNer,
    alt: "Anime NER pipeline diagram",
    desc: "Named-entity recognition with BIO tagging pulls title, genre and theme tags from prompts, to feed a content-based recommendation system.",
    stack: "Python, PyTorch, Hugging Face, pandas",
    href: "https://github.com/droxuz/anime-ner-transformer",
    link: "View the repository",
  },
  {
    name: "PlatePlan",
    kind: "Desktop app, database",
    image: platePlan,
    alt: "PlatePlan desktop app",
    desc: "Restaurant management for reservations, tables, sign-in and reports, with a Java Swing interface over a structured PostgreSQL schema.",
    stack: "Java, PostgreSQL, Swing",
    href: "https://github.com/droxuz/Plate_Plan",
    link: "View the repository",
  },
  {
    name: "Automatic Plant Watering System",
    kind: "Embedded, IoT",
    image: waterWizard,
    alt: "The plant watering system hardware",
    desc: "Arduino Grove sensors and a pump water plants by soil moisture. Decision logic runs in Java over Firmata, with live StdDraw charts of soil conditions.",
    stack: "Java, Arduino, Firmata, sensors",
    href: "https://github.com/droxuz/PlantWateringSystem",
    link: "View the repository",
  },
];

export const contacts = [
  { label: "Email", value: "andrewnong54@gmail.com", href: "mailto:andrewnong54@gmail.com?subject=Portfolio%20inquiry" },
  { label: "GitHub", value: "github.com/droxuz", href: "https://github.com/droxuz" },
  { label: "LinkedIn", value: "in/andrew-nong-yorku", href: "https://www.linkedin.com/in/andrew-nong-yorku" },
];
