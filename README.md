<<<<<<< HEAD
# BE CSE Academic Dashboard

A browser-based dashboard for BE CSE students to track semester SGPA, view overall performance, and plan for a **9.0+** graduation target.

## How to run

1. Open `index.html` in any modern browser (Chrome, Edge, Firefox).
2. Or use the VS Code **Live Server** extension for auto-reload during development.

No build step or npm install required. Chart.js loads from a CDN (internet needed on first load).

## Features

- Enter **name**, **UIN**, **current year** (1–4), and **current semester** (1–8)
- Enter **SGPA** (0–10) for each completed semester
- **Current overall SGPA** — simple average of SGPA from Sem 1 through your current semester
- **Pie chart** — visual breakdown of SGPA per completed semester
- **Graduation target** — uniform SGPA needed in each remaining semester to reach **9.0** overall across all 8 semesters
- Data is saved in **localStorage** so it persists on refresh

## Formulas

**Current overall SGPA** (simple average):

```
Overall = (SGPA₁ + SGPA₂ + … + SGPAₙ) / n
```

where `n` = number of completed semesters with valid SGPA entered.

**Required SGPA per remaining semester** (to reach 9.0 at graduation):

```
Required = (9.0 × 8 − sum of completed SGPAs) / remaining semesters
```

If the result exceeds 10, the target is not achievable with perfect scores—the dashboard will explain this.

## Files

| File        | Description              |
|-------------|--------------------------|
| `index.html`| Page structure           |
| `styles.css`| Layout and theme         |
| `app.js`    | Logic, chart, storage    |

## Tech

- Vanilla HTML, CSS, JavaScript
- [Chart.js](https://www.chartjs.org/) (CDN) for the pie chart
=======
# student_dashboard
This is a dashboard created for the students to calculate their overall SGPA.
>>>>>>> feca2f350cceba6914639608c6970b92c88ac3c3
