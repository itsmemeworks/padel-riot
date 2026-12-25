# For coding agents

Read [CONTRIBUTING.md](CONTRIBUTING.md) for how the code is laid out and what to check.

Before changing anything people see, read [the design](design/README.md). It decides the colours, type, layout, movement, wording and limits for every platform.

- Find the screen in [design/SCREENS.md](design/SCREENS.md) and the path to it in [design/JOURNEYS.md](design/JOURNEYS.md). Build all of its states.
- Use the values in [design/tokens](design/tokens). Never add a colour, size or duration that isn’t there.
- Don’t build anything marked Proposed.
- If the design and a rule in `shared/` or `server/` disagree, the rule wins. Stop and say so.
- If the design needs to change, change it in the same pull request and run `npm run design`.
- Use made-up players in tests and screenshots. Never commit private links, codes or real squad data.
