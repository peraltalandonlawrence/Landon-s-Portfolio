# Landon Lawrence A. Peralta — Project Manager edition

The portfolio retold through project-management tools, as one continuous scrolling page. The original six file names
are kept. Static, no dependencies; same palette, fonts, images and contact endpoint as the main portfolio.

## Files

| File                                                                                         | What it is                                                                         |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `index.html`                                                                                 | The whole site, one scrolling page                                                 |
| `experience.html`, `organizations.html`, `projects.html`, `skills.html`, `certificates.html` | Kept so old links work: each opens its section of `index.html` (via `redirect.js`) |
| `style.css`                                                                                  | All styles; design tokens at the top                                               |
| `main.js`                                                                                    | All interactions                                                                   |
| `redirect.js`                                                                                | Used by the five files above                                                       |
| `.htmlvalidate.json`                                                                         | Lint config                                                                        |

`certificates.html?book=cybersecurity` (or `certificates.html#cybersecurity`) opens the page with that book open.

## Sections (top menu)

| Menu          | Section                                                                                                                                                                          | PM tool                  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Home          | Hero: name, roles, portrait, counts                                                                                                                                              | Project charter          |
| Education     | Lab High School → Senior High → BSCS → Graduation, stepped down like a waterfall with gate arrows between phases                                                                 | Waterfall phase gates    |
| Experience    | A WBS tree: 1.0 root, one branch per internship, numbered work packages (hover one to light its path)                                                                            | Work breakdown structure |
| Organizations | Seven roles as taped sticky notes: Next / In progress / Done (peach = current, blue = JBECP track)                                                                               | Kanban board             |
| Projects      | All five as sprint reviews with screenshots in an open laptop, shown newest first: P-05 Discover Camarines Norte down to P-01 EaseAccess                                         | Scrum sprint review      |
| Skills        | RACI heatmap per project: click a legend letter to highlight it, hover a cell for its row and column; plus Soft Skills and Tools (overlapping logo groups that fan out on hover) | RACI matrix              |
| Certificates  | One book per category                                                                                                                                                            | Bookshelf                |
| Contact       | Project intake form + quick message (switch at the top of the form)                                                                                                              | Project intake           |

## Where it goes

Images load exactly as in the main portfolio, from a `Pictures/` folder beside the page:

```
index.html  experience.html  organizations.html  projects.html  skills.html  certificates.html
style.css   main.js   redirect.js
Pictures/   ← the same folder the main portfolio uses
```

These file names match the main portfolio's, so keep this edition in its own folder or repository with its own copy of
`Pictures/`.

The Skills section's Tools row reads the official product logos from `Pictures/Tools/`, by these exact names
(capital letters matter on most web hosts): `Word.svg`, `Docs.png`, `Excel.svg`, `Sheets.png`, `Powerpoint.svg`,
`Slides.png`, `Canva.png`, `Outlook.svg`, `Gmail.png`, `OneDrive.svg`, `Drive.png`, `SharePoint.svg`, `Teams.svg`, `Meet.png`. A missing logo leaves its tile
blank rather than showing a broken image. The logos belong to Microsoft, Google and Canva; follow each company's
brand guidelines when using them.

## Interactions

- **Education photos**: hover, keyboard-focus or tap a phase and its photo rises from the bottom of the screen while
  everything else dims. The photo is never stretched past its real size, so a small file shows smaller rather than
  blurry. For a bigger, sharper pop-up, use larger photo files: either replace `JHS.png`, `SHS.jpeg` and `College.jpeg`,
  or add `data-photo-hd="Pictures/HomeIndex/your-large-file.jpg"` to that phase's card in `index.html`.
- **Experience photos**: shown large beside each role; click one to view it full screen.
- **Certificates**: the shelf sits on the left and the open book on the right (stacked on phones). Click a book to open it. The left page lists its certificates with thumbnails; the
  right page shows the selected one large with its type, issuer and date. Use the list, the ‹ › buttons or the
  ↑ ↓ keys to move through them, and click the large image to view it full screen. Long volumes (Others) scroll inside
  the left page so every book stays the same size. Where a full-size certificate file
  exists (for example `CyberThreatManagement.png` beside its badge), the large view uses it.
  The Project Management book is open on arrival (`DEFAULT_BOOK` in `main.js`; `""` starts closed).
- **Forms**: project intake (the Hire Me options) and quick message, both posting to Formspree; "sent" only on a 2xx
  response. Every "Hire me" opens the intake form. Without JavaScript both still work as normal posts.

## Accessibility and fallbacks

- Real links and buttons; keyboard support throughout; RACI letters spelled out for screen readers.
- `prefers-reduced-motion` turns animation off.
- Without JavaScript every section, phase photo and certificate volume is shown.

## To-dos

- Replace the LinkedIn, GitHub and Facebook links in the contact section (marked `TODO`).
- Check the RACI letters against what you actually did on each project. The legend includes C (Consulted); no cell uses it yet.
- EaseAccess has no screenshots, so it shows a title card in the screenshot frame. To add
  screenshots, put them in `Pictures/Projects/EaseAccess/`, then in index.html replace that
  project's `<div class="cover …">` block with a copy of SentiNet's `<section class="shots" data-carousel …>` block and
  change the labels, file names and alt text. The carousel script picks it up automatically. For screenshots wider
  than 16:10, add `style="--shot-ratio: W / H"` to that `<section class="shots">` (IQmmute uses `1427 / 681`,
  LumenID `1860 / 905`).
- EaseAccess, IQmmute and LumenID show no role pill, since the original page doesn't state your role. Add one if you want it shown.
- Certificates: "Agile Project Management" (Project Management book) has no type or date yet, so those rows stay
  hidden for it. Add them in its `<button class="entry" …>` as `data-kind` and `data-date`, and in the entry's meta line.
- Optional: graduation year and internship dates.

## Lint

```bash
npx html-validate *.html
```
