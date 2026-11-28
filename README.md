# Nick's Personal Porfolio Website
This is the source code for Nick's website. It is also an opportunity for me to practice and learning using git.

"Fixed vs Growth Mindset"

## How the site is built

Plain HTML and CSS. No framework, no build step, no JavaScript.

| File | What it holds |
| --- | --- |
| `index.html` | The whole site: about, projects, work history |
| `css/styles.css` | All styles. Colors are variables at the top; dark mode follows the system setting. |
| `images/favicon.svg` | Browser tab icon |
| `js/construction.js` | Draws the pixel-art construction scene shown over unfinished projects |
| `fonts/` | Press Start 2P arcade font for the scene's sign, plus its license (`OFL.txt`) |
| `PRODUCT.md` | Who the site is for and the rules it follows (used by the Impeccable skill) |

**Preview locally:** run `python3 -m http.server` in this folder and open http://localhost:8000.

**Editing content:** HTML comments in `index.html` show where to add a project or job. Copy an existing `<li>` block and change the text. Projects open on click using the built-in `<details>` element. An unfinished project uses the `wip-project` block, which shows an animated pixel-art construction scene. The scene is drawn by `js/construction.js`, where each sprite is a small picture typed out as text (one character per pixel); swap it for a normal project block when it's done.

**Hosting:** GitHub Pages serves the repository root. In repo Settings > Pages, choose "Deploy from a branch" and select `main` / `/ (root)`.
## Agent skills for designing this site

Project-scoped agent skills are installed in this repo so AI coding agents (GitHub Copilot, Claude Code) can help build or redesign the website.

| Skill | Source | Location |
| --- | --- | --- |
| Emil Kowalski's design skills (`emil-design-eng`, `animate`, `apple-design`, `learn-taste`, `review-animations`, and more) | [emilkowalski/skills](https://github.com/emilkowalski/skills) | `.agents/skills/` (Copilot), `.claude/skills/` (Claude) |
| Impeccable (`impeccable`, plus `impeccable-*` agents and hooks) | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | `.github/skills/impeccable`, `.github/agents/`, `.github/hooks/` (Copilot); `.claude/skills/impeccable`, `.claude/agents/` (Claude) |
| Taste (`design-taste-frontend`) | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | `.agents/skills/design-taste-frontend`, `.claude/skills/design-taste-frontend` |

**How to use:** skills load automatically when relevant, or invoke one by name in your agent's chat, for example `/emil-design-eng`, `/design-taste-frontend`, or `/impeccable`. Start Impeccable with `/impeccable init` to set up design context.

**Updating:** `npx skills update -p` refreshes the skills tracked in `skills-lock.json`; re-run `npx impeccable install -y --providers=copilot,claude --scope=project --force` for Impeccable.
