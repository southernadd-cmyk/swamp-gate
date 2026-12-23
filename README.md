# The Swamp Gate

A story and deduction game for one or two switches. King Gremplin has locked your sister in his tower. Guard his gate, check toadz against his rules, and choose who gets a seat in the escape boat. No time limits: the challenge comes from too few seats, suspicion, and the Henchman's questions.

- Play locally: `node tools/serve.cjs 8151`, then open http://localhost:8151
- Test: `npm test`
- `js/rules.js` holds all the rules and has no screen code. Nights, rules and spies are the `PLAN`, `LENGTH` and `SPIES` tables; the boat, crew, questions and rescue are `ASKERS`, `PEOPLE`, `SEATS`, `QUESTIONS` and `PLANS`. New rules get a comparison page through `PAGE_FOR`.
- `js/endings.js` builds the ending from who is in the boat: all 2,048 possible boats tell a different story, and one of 26 final outcomes. The rating is `rating` in `js/rules.js`.
- `js/story.js` holds the other story words: scenes, letters, plans and lanterns. Scenes react to who was saved and left behind.
- `assets/cast` (story portraits) is made by `tools/build_cast.py`.
- `node tools/check-browser.cjs ../switch` plays whole games in a real browser (about 45 seconds).
- `js/toadz.js` and `assets/toadz.png` are made by `tools/build_toadz.py`.
- `assets/ui` and `assets/Toadstool.ttf` (the pixel buttons and lettering) are made by `tools/build_ui.py` and `tools/build_font.py`.
- `assets/props.png` is made by `tools/build_props.py`. It is CC BY-SA 3.0: keep its credit in the game and in CREDITS.md.
- `tools/hub-fixture.html` stands in for the hub.

Both hub flags in `hub.config.json` are false until the game has been tried with a physical switch.
