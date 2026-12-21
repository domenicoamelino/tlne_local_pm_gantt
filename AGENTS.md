# Gantt editing guide

- Work on one small feature or test per turn. Preserve offline file opening and stored project formats.
- Search for the relevant selector, element ID or function first. Read at most 150 lines per lookup.
- Check file sizes before reading. Never send binary assets or encoded images into model context.
- For sources above 64 KiB, use targeted excerpts and propose a split if necessary.
- No build or package installation is needed. Run `node tools/check.mjs` and the relevant browser checks in README.md.
- Report the actual diff and test results. Ask before committing or pushing.
