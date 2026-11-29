# Nick's Personal Porfolio Website
This is the source code for Nick's website. It is also an opportunity for me to practice and learning using git.

"Fixed vs Growth Mindset"

## How the site is built

Plain HTML, CSS and a little vanilla JavaScript. No framework, no build step.

The home page is a small pixel-art game: walk with **A/D** (or arrow keys), jump with **W/Space**, stand on a pipe and press **S** (or down arrow) to go into About, Projects or Work. **Esc** returns to the start. Phones get Game Boy style buttons at the bottom of the screen: left and right, Jump, and Enter to go into a pipe. The game is the only navigation. Inside a room, walk up to a sign or desk and its text appears in a dialog box at the top of the game. On the golf course in About, walk up to the ball and press **S** (or Enter on a phone) to hit it into the hole. If JavaScript fails to load, the page shows every section as plain text instead.

| File | What it holds |
| --- | --- |
| `index.html` | The whole site: about, projects, work history |
| `css/styles.css` | All styles. Colors are variables at the top; dark mode follows the system setting. |
| `images/favicon.svg` | Browser tab icon |
| `js/game.js` | The game: scenes, pipes, the player (a builder, or a golfer in About), controls, and the dialog box |
| `js/scenes.js` | The background for each place (night sky landing, About golf course, Projects construction site, Work office), plus the signs and desks the player walks up to |
| `js/pixels.js` | Shared pixel art: colors, the dust sprite and drawing helpers |
| `fonts/` | Press Start 2P arcade font for the scene's sign, plus its license (`OFL.txt`) |
| `PRODUCT.md` | Who the site is for and the rules it follows (used by the Impeccable skill) |

**Preview locally:** run `python3 -m http.server` in this folder and open http://localhost:8000.

**Editing content:** all the text lives in `<main>` in `index.html`. HTML comments show where to add a project or job: copy an existing `<li>` block and change the text. Each `<li>` in a `data-spots` list becomes one sign or desk in its room, spaced out evenly, so adding a workplace adds a desk. Each job at that place (even if there's only one) goes in the desk's `<ul class="roles">` list with its title and dates.

**Editing the game:** the game reads each room's text from the matching `<section>` in `index.html` and shows it in the dialog box. Pipe positions live in `LANDING_PIPES` and `ROOM_PIPES` near the top of `js/game.js`; if you move a pipe, update its label's `--x`/`--y` in `index.html` too.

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
