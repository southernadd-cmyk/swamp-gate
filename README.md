# The Swamp Gate

A story and deduction game for one or two switches. King Gremplin has locked your sister Tilly in his tower. Guard his gate, check toadz against his rules, and decide who gets a seat in the escape boat. The King's crocodiles patrol the river, so the escape boat is disguised as a log. It leaves on the seventh night: every person you help or leave behind has consequences. No time limits; nobody can save everybody in one game, so the long-term goal is a happy ending for all 12 characters over several games.

[Play The Swamp Gate](https://southernadd-cmyk.github.io/swamp-gate/) · Play through the [Switch Game Hub](https://southernadd-cmyk.github.io/switch/) for individual local player progress and optional achievements. In development.

## How to play

- Inspect each visitor, compare their appearance and papers with the current gate rules, and let them in or turn them away.
- Read the secret note, recognise genuine requests for passage and watch out for spies. Mistakes and risky choices add suspicion; good gate work lowers it. At five suspicion, retry the night.
- Decide which refugees can help with the rescue and balance a limited number of seats against future requests. Before allocating a scarce seat, **Give this toad a seat?** explains the seats left, future requests and possible suspicion costs without identifying a friend or spy. **Go back** keeps the seat; **Give the seat** commits the decision. Answer the Henchman's questions using the gate log, then plan Tilly's rescue.
- From Happy endings, optionally choose an intention for a still-waiting character before a new game. The known note and whispered requests remind you of your intention without identifying the visitor or changing any rule.
- Open the **Endings album** from the main menu to see how many of the 26 endings you have discovered and reread their main ending pages. Other outcomes remain sealed; boat-specific story details and the current run are unchanged. Earlier saves work without migration.
- Choose Gentle (eight initial boat seats and fewer rules), Standard (six) or Tricky (five, more spies and questions). The story is the same at each difficulty. Collect five lanterns and discover 26 ending outcomes; saved happy endings accumulate across runs.

## Switch access and saves

| Mode | Controls |
| --- | --- |
| One switch / Auto scan | Wait for the highlight, then press your switch to choose. Use a switch configured as Select. |
| Two switches | Next switch moves the highlight; Select switch chooses. |
| Pointer or touch | Click or tap a choice. |

Use Settings to change automatic/manual scanning, scan speed, speech and voice. **Look closely** describes a visitor, **Compare types** repeats examples, and **Read this page** repeats the instructions; access options include describing every toad, marking broken rules, larger text, high contrast and plain lettering. The game also receives supported scan, speech, high-contrast, text-size and reduced-motion preferences from the Hub. Hub calibration should use the Select role for single-switch play.

Progress is saved after each toad. Use Menu → Exit game to return to the Hub; choose Continue later. Hub launches use individual profile namespaces for runs, achievements-related best results and game preferences; standalone saves remain separate. These are local browser saves, not online accounts, and clearing browser storage can remove progress. The [Hub accessibility guide](https://github.com/southernadd-cmyk/switch/blob/main/accessibility.md) explains the shared control and save conventions. Browser tests use keyboard-equivalent switch presses; this documentation update does not establish physical-device access or WCAG conformance.

The Hub maintainer reported testing the versions then listed on 23 December 2026 with a Pretorian SimplyWorks Switch Set in Chrome on Windows 11, in both one- and two-switch use. See the [dated Hub hardware report](https://github.com/southernadd-cmyk/switch/blob/main/accessibility.md#evidence-available). This does not certify later versions.

## Development

- Play locally: `node tools/serve.cjs 8151`, then open http://localhost:8151
- Test: `npm test`
- `js/rules.js` holds all the rules and has no screen code. Nights, rules and spies are the `PLAN`, `LENGTH` and `SPIES` tables; the boat, crew, questions and rescue are `ASKERS`, `PEOPLE`, `SEATS`, `QUESTIONS` and `PLANS`. New rules get a comparison page through `PAGE_FOR`.
- `js/endings.js` builds the ending from who is in the boat: all 2,048 possible boats tell a different story, and one of 26 final outcomes. Every toad is accounted for, saved or left behind. Only two of those left behind can be fetched later (`FETCHED`). Choices made between nights are `DEEDS` in `js/story.js` (words) and `js/rules.js` (cost). The rating is `rating` in `js/rules.js`.
- `js/story.js` holds the other story words: scenes, letters, plans and lanterns. Scenes react to who was saved and left behind.
- `assets/cast` (story portraits) is made by `tools/build_cast.py`.
- `node tools/check-browser.cjs ../switch` plays whole games in a real browser (about 45 seconds).
- `js/toadz.js` and `assets/toadz.png` are made by `tools/build_toadz.py`.
- `assets/ui` and `assets/Toadstool.ttf` (the pixel buttons and lettering) are made by `tools/build_ui.py` and `tools/build_font.py`.
- `assets/props.png` is made by `tools/build_props.py`. It is CC BY-SA 3.0: keep its credit in the game and in CREDITS.md.
- `tools/hub-fixture.html` stands in for the hub.

- `cover.webp` is made by `tools/build_cover.cjs`.

A push to `main` runs the tests and publishes the game. The Switch Game Hub lists it while `hubs.switch` in `hub.config.json` is true; set it to false to take the game off the hub.

## Licence

The [MIT licence](LICENSE) covers this game's own source code only. The dock goods in `assets/props.png` (CC BY-SA 3.0), the toadz (CC0) and the Lexend font (SIL Open Font License) keep their own licences: see [CREDITS.md](CREDITS.md).

### The guard’s pixel-art booth

The existing pixel-art cast, scenery, fonts and game rules are unchanged. On roomy desktop, the visitor’s window sits beside a wooden notice board holding the king’s rules, the rescue clues, real visitor papers and the inspection log; the actions share a wooden counter with distinct admission/refusal stamps and labelled tools. Smaller and shorter displays put the paper table beneath the window and retain reachable controls. Larger text and high contrast keep the legible presentation, with switch-follow scrolling where necessary. All six decision/inspection actions keep their original order and selected appearance; scanning and inspecting do not stamp a decision or change the run. The browser workflow tests the actual documents before and after inspection, comparison/back, text and contrast modes.

## Offline Hub downloads

The Switch Game Hub can install the public runtime when connected. The built release manifest records the exact version, size and SHA-256 of each runtime file; the game-scoped worker serves that verified snapshot only when launched in downloaded mode. Normal online launches keep using the live game. Existing Hub profile saves and switch preferences remain separate from the downloaded assets. Offline speech uses an available local device voice temporarily; it may not work on every device, and the saved voice selection stays unchanged. The game retains visible text and does not wait for an unavailable voice.

To assemble and verify the same Pages release locally, run `node tools/build-site.cjs` then `node tools/check-offline-manifest.cjs`. The browser acceptance test `node tools/check-offline.cjs` exercises a downloaded copy with network disconnected.
