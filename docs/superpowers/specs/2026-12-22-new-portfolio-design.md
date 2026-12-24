# New portfolio: design

Date: 22 December 2026. Status: approved and built on the `redesign` branch.

## Why

Viphou wants a new portfolio that feels like family.co (bright, calm, springy) and is laid out like rachelchen.tech (a portfolio first, with an AI that answers questions about the work). The current site must stay reachable at its own link on the same domain, so it can still be sent to people.

## Goals

- The home page is about the main projects. Details appear only after a click.
- One warm background colour everywhere, not a colour per project. Exception, asked for on 2026-12-23: SmartNas is black.
- Opening a project feels seamless: the picture you click is the one that lands on the project page.
- Visitors can ask about the work and get accurate answers.
- `viphou.vercel.app/legacy` shows today's portfolio, complete and working.

## Not doing

- No CMS, blog, analytics or contact form.
- No dark mode for the new site.
- No separate social preview image for `/legacy`. Links to it show the new site's preview.
- No ABA project details. The Work page shows only a blurred ABA Bank tile that cannot be opened. BillZone is not named anywhere.
- No storage of visitor questions.

## What would make this a failure

- The AI invents facts, or can run up a bill.
- An old `/project/...` link breaks.
- The legacy site changes appearance.

## Reference

The approved prototype is saved in [`2026-12-22-new-portfolio-prototype/`](2026-12-22-new-portfolio-prototype/). It is the source of truth for exact copy, sizes, colours and timings. It is a mockup: its code is a reference to rebuild from, not code to ship.

| File | Holds |
|---|---|
| `content.js` | All copy: projects, jobs, written answers |
| `style.css` | Every size, colour, breakpoint and easing |
| `app1.js` | Page structure and the project transition |
| `app2.js` | Play page behaviour and the AI panel, including the AI brief |
| `face.js` | The 3D face. `@@TEX`, `@@MAP` and `@@EYES` stand for `a/face-texture.webp`, `a/face-depth.png` and `a/face-eyes.png` |
| `pieces.json` | Markup of the draggable pieces |
| `a/` | The new images. Everything else is already in `public/` |

## Pages

| URL | Page |
|---|---|
| `/` | Work: greeting, three project tiles (SmartNas tall, ECCC, Filelog), then the blurred ABA Bank tile |
| `/project/smartnas`, `/project/eccc-website`, `/project/filelog` | Case studies. Same URLs as today, so old links open the new version |
| `/play` | Loose pieces to press or drag (the data ring renews, the ticket moves along, the balance tops up, the switch flips), a plaster bust to break with a hammer, and a record player with a crate of favourite songs |
| `/about` | Short bio, jobs, education, contact |
| `/legacy`, `/legacy/project/:id` | Today's portfolio, hidden from search engines |
| anything else | "Page not found", in the style of the site you are on |

**Frame.** Left rail with Viphou's face as the logo, page links and contact links. On a project page the rail shows "← Work" and the project's sections, highlighting the one in view. At 860px and below the rail becomes a top bar. The contact links include "Legacy version", which opens `/legacy`.

**ABA Bank tile.** Full width, below the projects, so visitors first see work they can open. A blurred picture, the ABA Bank logo, a "Coming soon" label with a lock, and the caption "ABA Bank / Working here now". It is not a link. The picture is made-up shapes with the blur saved into the file, so there is nothing to uncover. The greeting's second line is "Product designer at ABA Bank. I build things too."

**Face.** Replaces the blue flower in the rail, the Ask button, the Ask panel and on the Play page. It is Viphou's own picture on a 3D surface. It looks straight ahead until the mouse comes within 170px of its edge, and looks ahead again once the mouse is more than 210px away. The eyes move first and do most of the looking; the head follows more slowly and turns 15° at most. On a phone it looks towards a nearby touch, then looks ahead again 1.2 seconds after the finger lifts. Pressing it makes it shrink slightly. While the AI is thinking it looks around. With reduced motion, or without WebGL, it is a still picture. Drawing stops when the face is at rest.

**Sculpture.** On the Play page, below the table, a plaster bust of Viphou has a room of its own (`src/components/statue`). It drops in when the section comes into view, and a 3D club hammer stands beside it.

- *Hammer.* A 1.65 kg hammer follows the mouse. A press, or a tap, swings it at that spot at about 8 m/s. The arm has limited strength and lets go when the hammer strikes, so its weight does the work. High spots are hit from above and things on the floor from the top. "Hit it" does the same from the keyboard.
- *Hand.* Picks up the bust or any lump, which hangs and lags by its weight, and can be thrown or dropped. A lump held next to where it broke off turns towards the rest and joins it, with gold in the crack. The lighter one goes to the heavier one. What was still in place when it was picked up does not join at once, so it can be taken away.
- *Other tools.* A 5.5 kg bowling ball: pressing picks it up, moving aims, and it winds back for up to 1.3 s while a ring around the aim fills from green to red; letting go throws it at 2.8 to 10.5 m/s. And a feather, which does nothing at all.
- *Slow motion.* Once per statue, when 12 or more lumps come off in one moment, time slows to an eighth for 0.9 s.
- *Moon and shaking.* A button switches gravity to the moon's. On phones another one lets a shake knock the bust over; iPhones ask for permission first.
- *Controls.* One row of icons: four tools, then reset, moon, shake (phones only) and sound. Each has a tooltip, on hover, on keyboard focus and for 2.2 s after a tap. Enter on the picture uses the tool.
- *Breaking.* The bust was cut in advance into 125 pieces with rough insides, joined by about 600 joins. Each join holds by its area; joins along the edges of 24 larger shards are weaker, so it comes apart in shards before it crumbles. The energy of a blow first frees the largest chunk around the spot that it can pay for, and part of the rest runs on as cracks, which stay and show. Lumps that fall hard break again. The bust weighs about 50 kg, with a heavy core in the foot, so that one blow rarely topples it.
- *Mending.* "Put me back together" returns every piece from the ground up in 0.85 s. The number of pieces is only announced to screen readers.
- *Gold.* Joins that broke, or came close, are filled with gold when it is mended, like kintsugi. New gold rises from the ground in 0.95 s. It adds up with every break and stays until the page is reloaded; leaving the page counts as mending.
- *Blocks.* Five small blocks are hidden in the head and fall out once less than 72% of its core holds together, usually at the second to fourth hit. SmartNas, ECCC and Filelog open their project; the pen tool and "Aa" are only for fun. A mouse sees the name first and opens it with a click; a finger gets a label to tap. They go back into the head when it is mended.
- *Sound.* A real stone breaking (`stone-break.wav`, 21 kB, CC0, source in `recording.ts`), cut into a snap and six clicks; larger lumps play slower, but never so slow that they boom. Under it, quieter, lie sounds made in code (`stone.ts`), so that no two are the same. Stone has no note: each knock is about 40 clashing tones that die within hundredths of a second, plus grains that crush and crumble, in a small echoing room. Every piece that lands is heard, higher when it is smaller. Mending is stone grinding and knocking until the last piece seats, without music. Silent until someone touches the bust. The mute button is remembered on that device.
- *Controls.* They lie inside the box, in one row at the bottom, and the floor ends just above them so that no rubble is hidden. On phones "Put me back together" gets a second row.
- *Wall.* The heading and one sentence are lettering on the back wall: they lie behind the picture, which is see-through, so the bust, dust and pieces pass in front of them and they never catch the pointer.
- *Physics.* Rapier (`@dimforge/rapier3d-compat`, WebAssembly) in metres, kilograms and seconds, 120 steps a second and 240 during a swing. Everything sleeps when nothing moves or the section is off screen.
- *Fallbacks.* With reduced motion the bust simply stands there, and a blow shows only its outcome. Without WebGL or a connection the section is left out. On touch screens the page still scrolls over it, except when the hand takes hold of something.
- *Files.* `public/play/statue.glb` (1.3 MB: bust and hammer) and `statue-pieces.json` (100 kB: outlines and joins), three.js and Rapier load only when someone comes near the section. The bust was made on Viphou's own computer from two supplied pictures: the face follows a front-on photo, the hair, ears, neck and shoulders follow the three-quarter picture, and only the back of the head is filled in. The photo itself is not in the repository.

**Record player.** Below the bust, a turntable and an oak crate with Viphou's favourite records (`src/components/player`). The records are listed in `src/data/records.data.ts`. "On repeat" is lettering on the back wall, as in the bust's room.

- *Picking a record.* Pointing at a sleeve raises it and names the song. A click does the rest: the record slides out and lands on the platter, the motor starts and the arm comes over. If another one is on, they change places in one movement: the arm steps aside, the new one comes round the back while the old one leaves round the front, and the platter keeps turning. Either can be paused, turned round or replaced halfway. A mouse can also carry a record over by hand. Clicking the sleeve of the record that is on puts it back.
- *Looking through them.* A finger that taps the crate, or a mouse that clicks its wood, sends the room into the dark while the sleeves fly out and line up, the one that was tapped in the middle, with its record looking out. They are the same sleeves, still in the 3D picture; an invisible row of real buttons lies over them and scrolls like any other, so swiping, snapping, the keyboard and screen readers work by themselves (`Browse.tsx`, `row.ts`, `veil.ts`). The cover in the middle, or the button under it, plays it, all in one movement of just over a second: the record leaves its sleeve for the player, the old one flies into its own, both sleeves go home and the light returns. The cross, Escape or a tap beside the covers only closes it. Music plays on meanwhile.
- *Back and next.* Two keys at the bottom right of the deck, in one frame like the start button's, go through the crate one by one and around its end. They lie clear of the arm, and take a wide touch.
- *Playing.* The start button, or a tap on the vinyl, plays and pauses; the pitch falls as the platter brakes. Dragging the arm drops the needle anywhere in the song, and next to the record it stops. Dragging the vinyl scratches. The knob switches between 33 and 45, which is faster and higher. The slider is the volume. A ring around the record shows how far the song is, and at the end the arm returns and the next record comes, from the last back to the first.
- *Songs.* The 30-second previews that Apple offers for promoting songs, played from Apple's servers with their cover, and each with a link to the full song on Apple Music. Nothing is copied into this repository. If a preview is gone, the caption says so and the link stays.
- *Sound.* `public/play/needle.js` reads the song as fast as the record turns, also backwards, with a little dust crackling along. The knocks and clicks of the machine are made in code. Silent until someone touches it; it keeps playing when it is scrolled out of view, in a hidden tab, and on the other pages of the site.
- *Other pages.* While music is on, a small bar at the bottom shows the record, with pause and stop, and leads back to the same player, scrolling to it. On small screens only the disc and a close button show, left of the Ask button; a tap on the disc opens the song and folds the Ask button to its face, a second tap leads to the player, and a tap elsewhere folds it back (`session.ts` keeps it, `NowPlaying.tsx` is the bar). A paused player is cleared away with its page. Going to the legacy site ends the music.
- *Keyboard.* Tab brings up a row with Previous, Play, Next, Browse, speed and volume, which is hidden otherwise. What plays is announced to screen readers.
- *Fallbacks.* With reduced motion records, arm and row are simply where they end up. Without WebGL or a connection the section is left out. On touch screens the page still scrolls over it, except on the arm, the slider and a turning record.
- *Files.* `record-player.glb` (507 kB) and four small pictures of shade, loaded only when someone comes near. Drawing stops when nothing moves. The model is made by the scripts in `tools/record-player`. It is a design of its own, with real measures and no brand but Viphou's name.

## Look

- Colours: ink `#121212`, headline `#343433`, body `#474645`, muted `#6f6d6b`, page `#ffffff`, base warm `#f6f4ef`, warm hover `#ece8df`, wash `#fbfaf9`.
- Every tile, hero, quote card and room uses `#f6f4ef`, except the SmartNas tile and hero, which are `#000000` with a dim green glow (`#008a30`) from the bottom, a little brighter on hover. The two smaller tiles are 3:2. On the table, plain tiles are white and the still circles `#ece8df`, so both show on it. Colour appears only inside the products themselves and the small Play stickers.
- Type: Funnel Display 500 for headlines, Inter 400/500/600 for everything else.
- Tiles and panels have a 28px corner radius.

## Motion

- **Project open and close, 620ms.** The tile's box grows into the hero while its picture moves and scales with it. There is no cross-fade, and a playing video keeps playing. The old page fades in 160ms; new text fades in around the picture over 320ms.
- Going back reverses it and restores the scroll position. Reversing midway continues from the current position.
- "Next project" grows from its own bar.
- If the start or end is off screen, the pages simply fade.
- Everything else follows AGENTS.md: 200 to 300ms, `ease` hovers for pointer devices only, springs without bounce except on dragged pieces.
- With reduced motion on, pages switch instantly and videos show controls instead of playing by themselves.

## Ask about my work

A pill at the bottom right opens a panel: it pushes the page aside on wide screens, floats over it at 1180px and below, and is a bottom sheet at 860px and below. There the pill, and the music beside it, move with the scroll, pixel for pixel: out of view on the way down, back on the way up. They are always there at the top and on every new page (`Dock.tsx`).

- **Suggested questions** use written answers. They are instant, free and always accurate.
- **Typed questions** go to `/api/ask`, which asks an open AI model using only the facts in the site's own content.
- An answer can show up to three project cards and two follow-up questions.
- If the AI is unavailable, the panel gives the closest written answer, or says so and offers the suggestions.
- The AI calls Viphou by name or "they". It never guesses numbers, results, salary or availability, and it treats the tribunal project with respect.

**Limits**

| Limit | Value |
|---|---|
| Question length | 400 characters |
| Conversation sent | last 8 messages, 1,200 characters each |
| Answer length | 1,024 tokens, including the model's thinking |
| Requests | 10 a minute and 40 a day per visitor, and 30 a minute from everyone, counted by each running copy of the function, plus a Vercel Firewall rule of 10 a minute |
| Money | none: Cloudflare's Workers Free plan stops at its daily free amount, and written answers take over |

The API key lives only in Vercel's settings. It never reaches the browser or the repository.

## Approaches considered

**Legacy.** (a) Move the current code into `src/legacy/` and load it only on `/legacy`. *Chosen: one deploy, one domain, and visitors to the new site never download it.* (b) Keep an old Vercel deployment and link to it: no work, but a different address. (c) Freeze a built copy into `public/legacy`: simple, but it can never be fixed.

**Project transition.** (a) Move the real picture with the Web Animations API. *Chosen: this is the approved feel.* (b) The browser's View Transitions: less code, but it cross-fades two snapshots, which is the roughness Viphou rejected. (c) Shared layout animation in Motion: familiar in React, but it remounts the video, so playback restarts.

**AI.** (a) Written answers plus an AI for typed questions. *Chosen: rachelchen.tech's feel at the lowest cost.* Viphou then chose a free open model (Gemma 4 on Cloudflare) over Claude. (b) AI for everything: slower, and it costs money for questions we already know. (c) Written answers only: free, but not really an AI feature.

## Calls made without asking

- Project URLs stay as they are instead of moving to `/work/...`.
- The new pages use Emotion styled components, as AGENTS.md asks. MUI stays with the legacy site only.
- `/legacy` is hidden from search engines, so it does not compete with the new site.
- The panel's footnote becomes "Answers come from AI and can be wrong. Email me to be sure."

## Needed from Viphou before launch

1. A free Cloudflare account, with its account ID and a Workers AI token added in Vercel.
2. A read-through of real answers on the preview, in English and Khmer.
3. Confirm "ABA Bank, Product designer, Now". That line is a guess.
4. Done: the phone number is blurred in the SmartNas recording and pictures, on both sites.
5. A read through the About text and the written answers.
