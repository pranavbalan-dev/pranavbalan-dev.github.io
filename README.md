# pranavbalan-dev.github.io

My portfolio, built with [Astro](https://astro.build) as static HTML and CSS.

## Commands

Needs Node 22.23.4 or newer.

| Command               | What it does                                              |
| --------------------- | --------------------------------------------------------- |
| `npm ci`              | Install the locked packages                               |
| `npm run dev`         | Local preview that reloads as you edit                    |
| `npm run build`       | Build the site into `dist/`                               |
| `npm run check`       | Test the built site (run `build` first)                   |
| `npm run screenshots` | Save screenshots to `screenshots/` (run `build` first)    |

`check` and `screenshots` use an installed browser: Edge on Windows, Chrome elsewhere.
Set `CHROME_PATH` to use a different Chromium-based browser.

`check` tests internal links, HTML and accessibility at 375 and 1440 px. In
`public/archive/2019/` it tests only links. It lists links to other sites without testing them.

## Add a project

Add one file, `src/content/projects/my-project.md`. It creates the card and the page.

```markdown
---
title: my-project
summary: One sentence for the card.
status: In development
private: false
repo: https://github.com/owner/my-project
---

## What it does

Text for the project page.
```

- `private` is required. A private project with a repo link stops the build.
- `repo` is optional.
- `order` (lower comes first, default 100) and `featured: true` (full-width card) are optional.

Contact details are in `src/site.ts`.

## Add the resume

Save it as `public/resume.pdf` and set `resume: '/resume.pdf'` in `src/site.ts`. That turns on the
button and adds a menu link. The file is public, so leave out your home address and phone number.

## Deploying

`.github/workflows/deploy.yml` builds and checks every pull request. A push to `main` also
publishes to GitHub Pages, but only if the checks pass.

## Image credits

Background photo (`public/bg.jpg`):
[a computer keyboard and mouse on a desk](https://unsplash.com/photos/a-computer-keyboard-and-mouse-on-a-desk-G6KJlCmDS08)
by VD Photography, under the [Unsplash License](https://unsplash.com/license). Resized.
