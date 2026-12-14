import portrait from "./Elements/web/portrait_cutout.webp";
import snowboard from "./Elements/web/mslm_snowboarding.jpg";
import porsche from "./Elements/web/porsche_rennsport.jpg";
import food from "./Elements/web/good_eats.jpg";
import chairlift from "./Elements/web/chairlift.jpg";
import rcCar from "./Elements/web/rc_car.jpg";
import waterWizard from "./Elements/web/WaterWizard.jpg";
import animeNer from "./Elements/web/anime_ner_pipeline.png";
import songStadium from "./Elements/web/song_stadium.png";
import hideoutHelper from "./Elements/HideoutHelperImage.png";
import powderPredictor from "./Elements/PowderPredictorImage.png";

export const profile = {
  name: "Andrew Nong",
  role: "Software engineering student at York University - Student Research Team Software Lead for Social Robots",
  location: "Toronto, Ontario",
  portrait: { src: portrait, alt: "Andrew Nong in suit" },
};

// The menu and its order. `hint` is the one line shown under each label on the home page.
export const pages = [
  { path: "/about", label: "About", hint: "Research, skills and life outside code" },
  { path: "/projects", label: "Projects", hint: "From LLM agents and ML models to FPGA hardware" },
  { path: "/contact", label: "Contact", hint: "Email, GitHub and LinkedIn" },
];

export const about = [
  "I’m Andrew, Software Engineering student at York University. I’m looking for an opportunity to apply my skills and ship real impact with a strong team.",
  "Right now I’m a student researcher on Biskee, a companion robot for a study at a senior care home, where I work on how it listens and talks. On my own time I’m building Song Stadium, a real-time ranked song guessing game, and a tracker that runs my job search, application status tracking for me",
  "Lately most of my work is with LLMs and machine learning: fine-tuning DeBERTa for named-entity recognition, pretraining a small transformer from scratch, and building an agent that writes unit tests. I started out in hardware, with FPGAs in SystemVerilog, a RISC-V processor in Verilog and Arduino projects.",
  "Outside of engineering I enjoy going to the gym, snowboarding, playing guitar, and gaming.",
];

export const experience = [
  {
    role: "Student Researcher",
    org: "Biskee Robot Research Team, York University",
    dates: "2026 – now",
    points: [
      "Biskee is a stationary social robot for a study at a senior care home. The study asks whether a robot that steps back on purpose can get seniors talking to each other.",
      "I integrated an LLM hosted by Queen’s University with speech input and voice activity detection, so Biskee knows when a resident has finished speaking and can hold a natural back-and-forth conversation.",
    ],
    stack: ["Python", "Raspberry Pi", "ESP32", "pygame"],
  },
];

export const skills = [
  { group: "AI and ML", items: ["PyTorch", "Hugging Face Transformers", "LoRA (PEFT)", "scikit-learn", "pandas", "NumPy"] },
  { group: "Full-stack", items: ["React", "Next.js", "Express", "Socket.IO", "Flask", "PostgreSQL", "Redis", "SQLite", "Firestore"] },
  { group: "Embedded", items: ["FPGA (DE10-Lite)", "SystemVerilog", "Verilog", "ESP32", "Arduino", "Raspberry Pi", "SPI, I²C and PWM"] },
  { group: "Languages", items: ["Python", "TypeScript", "JavaScript", "Java", "C", "SQL"] },
  { group: "Tools", items: ["Docker", "GitHub Actions", "Playwright", "Grafana", "Linux", "Git"] },
];

export const photos = [
  { src: snowboard, alt: "Snowboard and boots on a night slope", caption: "Night riding" },
  { src: chairlift, alt: "Andrew in a helmet and goggles on a chairlift", caption: "On the chairlift" },
  { src: porsche, alt: "A Porsche race car on display at Rennsport", caption: "Cool Rennsport" },
  { src: food, alt: "A tray of tacos and sides", caption: "Good eats" },
];

const github = (repo) => `https://github.com/droxuz/${repo}`;

// Newest first. `image` is optional: a project without a screenshot shows its stack on a plain card.
export const projects = [
  {
    name: "Song Stadium",
    kind: "Real-time web game",
    dates: "Sep 2026 – now",
    image: songStadium,
    alt: "Song Stadium's home screen, a pixel-art Toronto skyline at night",
    desc: "A two-player ranked song guessing game set in Toronto. A Next.js client talks to an Express and Socket.IO server that owns all game state. Redis Lua scripts make queue joins, leaves and matchmaking atomic, and FFmpeg cuts five audio clues per song from a single decode, with scores that reward fewer clues and faster answers.",
    stack: ["Next.js", "TypeScript", "Express", "Socket.IO", "Redis", "Docker"],
    links: [{ label: "View the repository", href: github("song-stadium") }],
  },
  {
    name: "Job Application Tracker",
    kind: "Automation, data pipeline",
    dates: "Dec 2026 – now",
    desc: "A daily Playwright scraper saves new LinkedIn postings with title, company, pay, applicant count and hiring manager. A read-only Gmail sync classifies emails from Workday, Greenhouse, iCIMS and other applicant-tracking systems, and moves each application from applied to assessment, interview, offer or rejection. A Flask app and a Grafana dashboard read the same SQLite file. Self hosted",
    stack: ["Python", "Playwright", "Flask", "SQLite", "Gmail API", "Grafana"],
    links: [{ label: "View the repository", href: github("job-app-tracker") }],
  },
  {
    name: "Test Generation Agent",
    kind: "LLM agents, course project",
    dates: "Oct 2026 – Nov 2026",
    desc: "An agent on mini-swe-agent that writes pytest unit tests with Qwen 3.5 9B through a phased prompt covering coverage, boundary cases and oracle fixes. I wrote the command-line tools it calls from its shell: boundary_values and mcdc_targets share a condition-discovery pass over the code under test, and mutation_probe checks whether the tests catch injected faults.",
    stack: ["Python", "mini-swe-agent", "Qwen 3.5 9B", "pytest"],
    links: [{ label: "View the repository", href: github("testing-agents-starter-kit") }],
  },
  {
    name: "Anime Request NER",
    kind: "NLP, machine learning",
    dates: "Jul 2026 – Aug 2026",
    image: animeNer,
    alt: "Anime NER pipeline diagram",
    desc: "Pulls titles, attributes, formats and constraints out of free-text anime requests, as the extraction stage of a recommender. I first pretrained a 26M-parameter transformer from scratch as a masked language model on MyAnimeList synopses. It overfit, so I moved to fine-tuning DeBERTa-v3, where LoRA cut peak GPU memory from 2.77 GiB to 0.77 GiB on an RTX 3060.",
    stack: ["PyTorch", "Hugging Face Transformers", "LoRA", "CUDA", "pandas"],
    links: [
      { label: "DeBERTa model repository", href: github("anime-recommender-v2") },
      { label: "From-scratch model repository", href: github("anime-mlm") },
    ],
  },
  {
    name: "Powder Predictor",
    kind: "Full-stack web",
    dates: "Mar 2026 – Apr 2026",
    image: powderPredictor,
    alt: "Powder Predictor web app",
    desc: "Tracks conditions at 15 Ontario ski hills from Open-Meteo hourly forecasts and gives every hour a powder score from 0 to 100 that weighs snowfall, temperature, rain and wind. A daily GitHub Actions run keeps the scores current through protected API routes.",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Tailwind", "Vercel"],
    links: [
      { label: "Open the live site", href: "https://powder-predictor.vercel.app/" },
      { label: "View the repository", href: github("powder-predictor") },
    ],
  },
  {
    name: "FPGA RC Car",
    kind: "FPGA, hardware design",
    dates: "Nov 2025",
    image: rcCar,
    alt: "The FPGA-controlled car on a lab bench",
    desc: "Control logic for a four-motor RC car on a DE10-Lite FPGA. A direction state machine drives two H-bridges with PWM, tilt from the onboard accelerometer, read over SPI, sets the speed, and an ultrasonic sensor cuts power when an obstacle is within 5 cm. Can be controlled via wireless ESP-32.",
    stack: ["SystemVerilog", "DE10-Lite", "Quartus", "SPI", "PWM"],
    links: [{ label: "View the repository", href: github("fpga-rc-car") }],
  },
  {
    name: "RISC-V Processor and OS Internals",
    kind: "Computer systems",
    dates: "Nov 2025",
    desc: "A 32-bit single-cycle RISC-V processor in structural Verilog, built up from gate-level multiplexers and adders. Alongside it, in C: a virtual memory manager with a TLB, demand paging and LRU replacement, and a CPU scheduler simulator covering FCFS, SJF, priority and round-robin.",
    stack: ["Verilog", "C", "Make"],
    links: [
      { label: "Processor repository", href: github("Simple-CPU") },
      { label: "Memory manager repository", href: github("Memory-Management-Unit") },
      { label: "Scheduler repository", href: github("CPU-Scheduler") },
    ],
  },
  {
    name: "HideoutHelper",
    kind: "Full-stack web",
    dates: "Oct 2024 – Jan 2025",
    image: hideoutHelper,
    alt: "HideoutHelper web app",
    desc: "Tracks Escape From Tarkov hideout upgrades. A Firestore schema covers 100+ items across every hideout module, the app fetches only what each module’s next level needs, and it merges pending upgrades into one checklist of what to keep from raids.",
    stack: ["React", "TypeScript", "Firebase", "Firestore"],
    links: [
      { label: "Open the live site", href: "https://hideouthelper-7c1a6.web.app/" },
      { label: "View the repository", href: github("HideoutHelper") },
    ],
  },
  {
    name: "Automatic Plant Watering System",
    kind: "Embedded, IoT",
    dates: "Jan 2025",
    image: waterWizard,
    alt: "The plant watering system hardware",
    desc: "Java over Firmata switches a water pump through a MOSFET whenever a soil moisture sensor reads dry, shows pump state and moisture on an OLED, and plots readings live.",
    stack: ["Java", "Arduino", "Firmata", "I²C"],
    links: [{ label: "View the repository", href: github("PlantWateringSystem") }],
  },
];

export const contacts = [
  // No href: the address is copied to the clipboard when clicked.
  { label: "Email", value: "andrewnong54@gmail.com" },
  { label: "GitHub", value: "github.com/droxuz", href: "https://github.com/droxuz" },
  { label: "LinkedIn", value: "in/andrew-nong", href: "https://www.linkedin.com/in/andrew-nong/" },
];
