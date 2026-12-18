# Try it before Thursday

The fictional Thursday Club starts with eight players and 96 results. You can finish a Cup in minutes, switch sides and see who wants a recount. All sample players, results and chat are fictional.

**[Open the demo](https://itsmemeworks.github.io/padel-riot/#demo)** or [practise setting up a squad](https://itsmemeworks.github.io/padel-riot/#demo/setup) in your browser. You can also [play the draw](https://itsmemeworks.github.io/padel-riot/#draw), [compare two players](https://itsmemeworks.github.io/padel-riot/#numbers) or [skip to the Cup](https://itsmemeworks.github.io/padel-riot/#cup). No account or download needed.

## Open the standalone demo

Run the following from a clean checkout with Node 24.

```sh
npm ci
npm run build:demo
```

Open `build/demo/index.html` in a browser with JavaScript enabled. That single file contains the website, demo, fonts, illustrations, fictional portraits and licence notices. You can also serve it at the root of a separate static site. Keep the demo on its own origin. The file has no live login client, background alerts, hosted database or external network requirement. A content security policy blocks outgoing data requests. Links you deliberately open and shares you initiate can still leave the browser.

Select **Open demo**, then **Squad → Admin**. Try any of the following.

| Try it                                              | What happens                                                                                                     |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Add ten years of results**                        | Adds 944 older games. Browse by player and year. You can still see your trial matches.                           |
| **Start Mini Cup → Play one round → Finish season** | Everyone gets four appearances. The champion gets a very long week in the group chat.                            |
| **Full Cup**                                        | Twelve appearances each. Enough time for someone else to win it.                                                 |
| **My account → Demo lab**                           | Start fresh with 4–16 players. Use the top bar to play as another squad member.                                  |
| **Stats → Compare**                                 | Compare partnerships and rivalries. There’s a difference between “I never beat you” and “we never win together”. |

The demo is local to the current browser. It starts afresh on a new day or when you choose **Reset**. Some browsers restrict storage on local files. Use fictional names and data, especially on shared devices. Real invitations, push alerts and synchronised draws between separate browsers require a [live host](self-hosting.md).

## Offer the corresponding source

For a modified deployment, make the corresponding source for the **exact running version** available to the people using it. See [GNU AGPL section 13](https://opensource.org/license/agpl-3.0). Include the build scripts, licence and notices. Keep credentials, access links and player data separate.

Point `VITE_RIOT_SOURCE_URL` at an HTTPS source archive or versioned source page that your users can access. Replace the example with your own URL. It will be visible in the website footer and **My account → Source code**. Use the same setting for the optional demo.

```sh
export VITE_RIOT_SOURCE_URL=https://code.example.org/your-version/source.zip
npm run build
npm run build:demo
```

The address is part of the browser bundle. Never use an access token or temporary signed link. The build rejects URLs with credentials, query strings or fragments. Without a configured URL, the link stays hidden. Check the source offer before sharing a modified deployment.
