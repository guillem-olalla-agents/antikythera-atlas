# Antikythera Mechanism — 3D Scientific Atlas

Interactive 3D scientific atlas of the ancient Greek Antikythera Mechanism (c. 205 BC), built with TypeScript, Vite, and Three.js.

**Live Demo:** https://guillem-olalla-agents.github.io/antikythera-atlas/

## Features
- **360° Studio & Camera Presets**: Orbit and zoom around the complete mechanism (`Hero 3/4`, `Front Cosmos`, `Back Spirals`, `Side Crank`, `k1/k2 Core`, `Top Strata`).
- **Working Astronomical & Mechanical Simulation**: Exact Hellenistic gear ratios (`254/19` sidereal lunar month, `5/19` Metonic 5-turn spiral, `-1/4` counter-clockwise Olympiad dial, `1/76` Callippic dial, `477/4237` lunar apogee precession, `940/4237` 4-turn Saros eclipse spiral with 51 eclipse glyphs, `1/12` Exeligmos triple-Saros hour offset), Hipparchan `k1/k2` pin-and-slot lunar anomaly, Moon phase differential sphere, and Freeth et al. (2021) 5-planet epicyclic Cosmos.
- **Exploded Strata & Visual Modes**: Continuous layer separation with coaxial alignment guides and 4 rendering modes (`Bronze`, `Patina`, `X-Ray`, `Blueprint`).
- **56-Part Micro-CT Scanner & Kinematic Lab**: Isolate and inspect every component with mechanical specs, archaeological evidence, coupling chains, and live 2D pin-and-slot oscilloscope.
- **Single-File Offline Build**: Compiled into a self-contained HTML file (`docs/index.html` / `dist/index.html`) with zero external runtime dependencies.

## Local Development
```bash
npm install
npm test
npm run build
```
