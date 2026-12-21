# TLNE / Your timelines

A standalone, browser-based Gantt planner with a terminal-inspired theme.

## Run locally

Keep the `assets/` directory beside `index.html`. Open `index.html` in Chrome, Edge, Firefox, or Safari. There is no build step, dependency installation, or server requirement.

You can also serve the folder locally (optional):

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Features

- Expandable workstreams and reorderable subtasks
- Editable task names, descriptions, dates, durations, completion, and colors
- Project milestones with editable dates, titles, descriptions, line styles, and title placement
- Draggable and resizable Gantt bars
- Graphical task dependencies with movable connector routing
- Zoom from days to years and fit-to-project view
- JSON import/export, including project name, task order, dependencies, and milestones
- Browser-local autosave

## Data

The application stores the current project in your browser's local storage. **Browser local storage is not synchronized across devices or repositories.** Use **Export JSON** to back up project data and **Import JSON** to restore it.

Milestones are included in browser-local autosave and JSON exports. Older project JSON files without milestones continue to import normally.

This repository contains the application only, not your browser's saved project data.

## Deploy with GitHub Pages

1. Create a GitHub repository and push the contents of this folder.
2. In your repository, go to **Settings → Pages**.
3. Select **Deploy from a branch**, choose `main` and `/ (root)`, then save.

GitHub Pages can serve `index.html` directly. No build configuration is needed.

## Git quick start

```bash
git init
git add .
git commit -m "Initial TLNE Gantt planner"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

Replace the example GitHub URL with your own repository URL.

## Architecture

- `index.html` contains the toolbar, chart container and dialogs.
- `assets/styles.css` holds the layout and theme rules in cascade order.
- `assets/app.js` runs after the markup and handles rendering, editing, local storage and JSON transfer.
- `assets/logo.png` is the original image, stored separately to keep binary data out of source files.

Copy or publish the entire folder. A sandbox that mounts only the HTML file will miss the assets.
For a color change, start in the stylesheet and check both normal and hover rules.

## Development checks

With Node.js 20 or newer, run `node tools/check.mjs` from the repository root.
It checks asset references, JavaScript syntax and source size limits without installing packages.
The limits are maintenance guidelines. Split growing files by responsibility before raising them.
Open the app offline, check the timeline on desktop and mobile, and use a disposable browser
profile to test adding a workstream, reloading and exporting JSON.
