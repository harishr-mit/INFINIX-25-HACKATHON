# Architecture
<!-- How components connect and where things live. Read when a change crosses components; update when structure changes. -->
Updated: YYYY-MM-DD HH:MM
## Overview
```
<ASCII diagram: components and arrows (who calls/depends on whom)>
```
## Components
| Component | Where | Responsibility | Depends on | When you change it, also… |
|-|-|-|-|-|
## Data flow
- <input → processing → storage → output>
## External services / interfaces
- <name: purpose, auth, limits>
## Principles (defaults; edit per project)
- Dependencies point one way (core never imports UI/infra).
- Extend, don't change, anything persisted or published (formats, APIs, saved data): add a new version.
- Tunable numbers live in config, not code.
- One source of truth per fact.
