<div align="center">

# 🛰️ Kabir Roy — Deep Space Mission-Control Portfolio

**An interactive, zero-build WebGL & Vanilla JS personal portfolio engineered for GitHub Pages — launching from a procedural 3D night pad into Earth orbit and deep space.**

[![Live Site](https://img.shields.io/badge/Live_Deployment-GitHub_Pages-3b86ff?style=for-the-badge&logo=githubpages&logoColor=white)](https://kabirroy12345.github.io/Portfolio_Kabir_Roy/)
[![Three.js](https://img.shields.io/badge/Three.js-0.160.0_WebGL-05070f?style=for-the-badge&logo=threedotjs&logoColor=8fcaff)](https://threejs.org/)
[![HTML5](https://img.shields.io/badge/HTML5-Semantic_A11y-E34F26?style=for-the-badge&logo=html5&logoColor=white)](#accessibility--graceful-degradation)
[![CSS3](https://img.shields.io/badge/CSS3-Editorial_Design_System-1572B6?style=for-the-badge&logo=css3&logoColor=white)](#design-system--typography)
[![Vanilla JS](https://img.shields.io/badge/JavaScript-ES_Modules_%7C_Zero_Build-F7DF1E?style=for-the-badge&logo=javascript&logoColor=05070f)](#architecture--render-pipeline)

[Explore Live Portfolio](https://kabirroy12345.github.io/Portfolio_Kabir_Roy/) · [GitHub Profile](https://github.com/Kabirroy12345) · [LinkedIn](https://www.linkedin.com/in/kabir-roy-01474527a/) · [Email](mailto:rakeshkabir@gmail.com)

</div>

---

## 🧭 Mission Overview

This repository hosts the personal portfolio of **Kabir Roy** — B.Tech Computer Science and Engineering undergraduate at **VIT Bhopal University** (`CGPA 9.40`, Class of 2027), **Ex-DRDO Software Engineering Intern**, and **AWS Certified Cloud Practitioner** focusing on **Data Science & Data Analytics**.

Built with **plain HTML, CSS, and ES-module JavaScript** (no bundler, no framework lock-in, no `node_modules`), the site fuses an editorial typographic layout with a real-time **Three.js WebGL** deep-space scene, procedural planetary shaders, interactive astronomical constellations, and a draggable 3D Fibonacci skill sphere.

---

## 🏗️ Architecture & Render Pipeline

The site runs on a single unified `requestAnimationFrame` loop (`script.js` → `window.__skyUpdate` in `sky.js`), synchronizing DOM layout, scroll physics, and multi-pass WebGL post-processing at 60 FPS.

```mermaid
flowchart LR
    A["Unified rAF Loop (script.js)"] --> B["Scroll Progress (--p) & Hero Zoom (--hero-out)"]
    A --> C["DOM Interactions\n• Targeting Reticle\n• Orbiting Satellite\n• 5-Star Constellation Morph\n• 3D Fibonacci Skill Sphere"]
    A --> D["Three.js Engine (sky.js)"]
    D --> E["Pass 1: bgScene\nNight Ridge GLSL Shader"]
    E --> F["Pass 2: Main 3D Scene\nRocket, Earth, Moon, Satellites,\n7k Stars, Dust, Nebulae, Meteors"]
    F --> G["Pass 3: projScene (Ortho)\n6 Rotating 3D Project Planets\nsynced 1:1 to .planet-slot"]
    G --> H["Post-Processing Composer\nUnrealBloomPass -> Film-Grain\nGradeShader -> OutputPass"]
```

### Why Zero-Build ES Modules?
- **Instant GitHub Pages hosting**: Served directly from `/ (root)` with `.nojekyll` — zero CI/CD build time.
- **Native Import Maps**: Loads `three@0.160.0` and post-processing addons on demand via ES import maps.
- **Clean Separation of Concerns**:
  - `index.html` — Semantic landmarks, structured data, accessible controls, and SVG graphics.
  - `styles.css` — Modular typographic scale, optical porthole, planetary readout transitions, Deep Space Network telemetry panel, constellation stage, and responsive breakpoints.
  - `script.js` — Inertia scrolling, targeting reticle cursor, hero letter assembly, seeded SVG waveform generator, 5-formation constellation physics + greedy collision-free label placement, 3D Fibonacci sphere projection, and launch countdown controller.
  - `sky.js` — Procedural WebGL world generator (`earthTextures`, `hullTexture`, `worldTexture`, `ringTexture`), 3D rocket liftoff physics, camera parallax/shake, and bloom/grain post-processing.

---

## ✨ Key Systems & Interactions

| System | Technical Implementation |
| :--- | :--- |
| **🚀 Launch Sequence Preloader** | Transparent countdown HUD (`Systems check 00` → `Ignition` → `Liftoff`) over a live 3D lathed rocket with swept fins, flared bell nozzle, flickering multi-cone flame plume, additive exhaust puffs, and camera shake. |
| **🌍 Procedural Orbit & Deep Space** | Value-noise fBM procedural Earth with feathered coastlines, polar ice caps, drifting cloud sphere, orbiting Moon, 3 solar-panel satellites, 7,000-star 3D fly-through field, nebulae sprites, wireframe outer planets, and shooting meteors. |
| **🪐 3D WebGL Project Worlds** | 6 real lit 3D spheres rendered in an orthographic WebGL scene (`1 unit = 1 CSS pixel`) and synced every frame to DOM `.planet-slot` bounding boxes — featuring procedural crater/band/storm textures, Cassini-division rings, and orbiting moons. Hover unfolds a glowing drop-line, rule, and telemetry readout. |
| **📡 Deep Space Network (Reports)** | Glassmorphic telemetry table (`Signal lock · 04 packets`, `TX-001`–`TX-004`) with seeded seamlessly-scrolling SVG noise waveforms, segmented tick signal meters, `0fr → 1fr` CSS Grid abstract reveal, and `Downlink →` actions. |
| **✨ Swipeable Constellation Experience** | 5 glowing stars representing key career milestones that smoothly lerp across 5 astronomical formations (**Orion → Vega → Lyra → Sirius → Andromeda**) with dashed leader ties and a greedy non-overlapping label placement algorithm. Supports arrows, dots, horizontal touch/mouse swipe, and `←` / `→` keys. |
| **🌐 Draggable 3D Fibonacci Skill Sphere** | Uniformly distributed Fibonacci sphere of weighted skill tags with pointer-capture drag inertia, perspective depth scaling/opacity, and live category filtering (`All`, `Languages`, `Data & AI`, `Cloud & Blockchain`, `Web & Tools`). |
| **🎯 Targeting Reticle & Inertia Scroll** | Four-corner targeting bracket cursor that tracks the pointer and smoothly locks onto interactive links/buttons, paired with wheel inertia scrolling that preserves native `position: sticky` and anchor navigation. |

---

## 🎨 Design System & Typography

| Token | Value | Role |
| :--- | :--- | :--- |
| `--void` / `--deep` | `#05070f` / `#080d1c` | Deep-space ground gradient |
| `--ink-00` / `--ink-10` | `#ffffff` / `#eef1f6` | High-contrast display & primary copy |
| `--ink-40` / `--ink-60` | `#a7afbd` / `#848e9f` | Secondary body & telemetry metadata |
| `--accent` / `--accent-deep` | `#8fcaff` / `#3b86ff` | Sky-blue telemetry highlights & active states |
| `--font-display` | `Instrument Serif` | Expressive display titles & hero nameplate |
| `--font-body` | `Inter Tight` | Neutral grotesque body & crew record copy |
| `--font-mono` | `JetBrains Mono` | Uppercase wide-tracked telemetry labels (`0.26em`) |

---

## 📂 Repository Structure

```text
Portfolio_Kabir_Roy/
├── .nojekyll               # Disables Jekyll processing on GitHub Pages
├── index.html              # Semantic page structure, sections & Three.js import map
├── styles.css              # Design tokens, layout grid, telemetry UI & responsive rules
├── script.js               # Interaction engine, constellations, 3D skill sphere & preloader
├── sky.js                  # Three.js WebGL launchpad, Earth, starfield & 3D project planets
├── README.md               # Project documentation & architecture reference
├── img/
│   ├── profile.jpg         # Portrait photo displayed inside the optical porthole
│   └── README.txt          # Image sizing & replacement notes
└── reports/
    └── README.txt          # Drop-in folder for TX-001..TX-004 downloadable reports
```

---

## 🛰️ Showcased Projects & Milestones

### Featured Planetary Projects
1. **[ProjectFlow Pro](https://github.com/Kabirroy12345/Project-Management-Tool)** — MERN-stack project management tool (Ethnus final project).
2. **[BuildMath](https://github.com/Kabirroy12345/BuildMath)** — Astro-based construction calculator and cost-guide application.
3. **[HopStop](https://github.com/Kabirroy12345/hopstop-ibmz)** — Real-time pre-settlement money-mule fraud interdiction on IBM Z & LinuxONE (Snap ML / GBDT).
4. **[AsthmAI / HridyaVayu](https://github.com/Kabirroy12345/ML_model_aasthma)** — 6-model clinical stacking ensemble with SHAP explainability & GINA guardrails (`96.45%` accuracy).
5. **[Manufacturing OEE BI](https://github.com/Kabirroy12345/Power_BI_Project)** — Python/Pandas ETL into a Kimball Star Schema & Power BI DAX dashboard over `145,728` hourly logs.
6. **[PulseSieve ECG](https://github.com/Kabirroy12345/PulseSieve_AI_for_Medicine)** — Uncertainty-aware single-lead ECG arrhythmia triage evaluated on `49,317` unseen MIT-BIH beats.

### Constellation Experience Timeline
- **Orion** — Software Engineering Intern, **DRDO** *(May 2025 – Jun 2025)*: Multi-host Hyperledger Fabric network on Google Cloud VMs & Docker Swarm.
- **Vega** — Data Analytics Intern, **MP Police Cybercrime Division** *(Sep 2025 – Dec 2025)*: Fraud pattern analysis across 1,000+ records in Pandas & SQL.
- **Lyra** — **National CyberShield Hackathon 2025**: Top 10 of 750+ teams.
- **Sirius** — **MP Police Cybersecurity Hackathon 2025**: Finalist.
- **Andromeda** — **IEEE OTCON 5.0**: Research Presenter.

---

## 🛠️ Local Development & Customization

Because there is no build step, any static HTTP server works immediately (ES modules require HTTP rather than `file://`):

```bash
# Python 3
python -m http.server 8080

# or Node.js
npx serve .
```

Open `http://localhost:8080` in your browser.

### Quick Customization Checklist
Search for `TODO` across the repo to locate editable placeholders:
- **Reports (`reports/`)**: Place your actual PDF / DOCX / PNG files in `reports/` and update the links, titles, abstracts, and packet count in `index.html` (`#reports`).
- **IEEE OTCON 5.0 Details**: Update the paper title and exact date in `script.js` (`JOBS` array, entry #5) and `index.html` (`TX-001`).
- **Portrait**: Replace `img/profile.jpg` with any square (`512×512+`) portrait image.

---

## ♿ Accessibility & Graceful Degradation

- **Skip Navigation**: Keyboard-accessible `"Skip to content"` jump link as the first focusable element.
- **Focus Visibility**: High-contrast `:focus-visible` outlines across all links, carousel controls, constellation stars, and skill filters.
- **Keyboard Control**: Experience constellation supports `ArrowLeft` / `ArrowRight`; reports and project readouts reveal on keyboard focus as well as hover.
- **Reduced Motion (`prefers-reduced-motion: reduce`)**: Disables rocket launch animation, camera fly-through, Bloom post-processing, inertia scrolling, and waveform scrolling automatically.
- **WebGL & Narrow-Screen Fallbacks**: If WebGL is unavailable, `.no-webgl` activates layered CSS radial space gradients and glowing CSS planet discs; on screens `< 560px`, the 3D skill sphere gracefully flattens into a wrapped tag cloud.

---

## 🚀 Deploying on GitHub Pages

1. Go to **Repository Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose branch **`main`** and folder **`/ (root)`**, then click **Save**.
4. Your site will be live at **`https://kabirroy12345.github.io/Portfolio_Kabir_Roy/`** within ~60 seconds.

---

<div align="center">

Engineered by **Kabir Roy** · VIT Bhopal University · © 2026

</div>
