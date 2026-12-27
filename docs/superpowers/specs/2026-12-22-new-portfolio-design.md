# New portfolio: design

Date: 22 December 2026. Status: approved and built on the `redesign` branch.

## Why

Viphou wants a new portfolio that feels like family.co (bright, calm, springy) and is laid out like rachelchen.tech (a portfolio first, with an AI that answers questions about the work). The current site must stay reachable at its own link on the same domain, so it can still be sent to people.

## Goals

- The home page is about the main projects. Details appear only after a click.
- One warm background colour everywhere, not a colour per project. At night the projects stand in the same dark room with a lamp as the things on Play.
- Opening a project feels seamless: the picture you click is the one that lands on the project page.
- Visitors can ask about the work and get accurate answers.
- `viphou.vercel.app/legacy` shows today's portfolio, complete and working.

## Not doing

- No CMS, blog, analytics or contact form.
- No dark mode for the new site.
- No separate social preview image for `/legacy`. Links to it show the new site's preview.
- No ABA project details. The site only names ABA Bank as the present employer. BillZone is not named anywhere.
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
| `/` | The opening with the ID card, then Work: the heading "Take a look around.", three project tiles (SmartNas tall, ECCC, Filelog) and "The short version" |
| `/project/smartnas`, `/project/eccc-website`, `/project/filelog` | Case studies. Same URLs as today, so old links open the new version |
| `/play` | Loose pieces to press or drag (the data ring renews, the ticket moves along, the balance tops up, the switch flips), a plaster bust to break with a hammer, a record player with a crate of favourite songs, a clock on Phnom Penh time, two photo booths back to back, and an ID card that visitors can make their own |
| `/about` | Short bio, jobs, education, contact |
| `/legacy`, `/legacy/project/:id` | Today's portfolio, hidden from search engines |

`/`, `/play` and `/about` are one long page (`src/pages/HomePage.tsx`): the opening, Work, then Play, then About, with 240 pixels between them (150 on phones). The tabs scroll to a part and mark the one on screen, and the address follows once the scrolling rests. The 3D pieces only load near them, when the scrolling rests (`src/components/shared/whenNear.ts`). About is as wide as the rest: its three paragraphs and its lists share three columns from edge to edge, and stack when there is no room.

**The opening.** The first screen of `/` is Viphou's ID card on its cord, alone on the wall (`src/components/opening`). A heading for screen readers says the same as the card. A visit that starts there plays it once, in about four seconds: an empty white page, the light goes out with a click, a lamp comes on, the card drops close to the viewer and knocks against the wall, the picture moves back a little, and the menu comes in.

- *When.* `index.html` decides before the first paint: only at the top of `/`, not on the way back from a page, not after a reload further down, not with reduced motion. All others see the same screen at rest.
- *Never in the way.* A scroll, touch, press or key goes to the end at once. The two sounds are only heard where the browser allows sound without a press, which most do not on a first visit. The switch comes in with the name. On a slow connection the page opens after 2.6 seconds without the card, and without WebGL "Hi, I'm Viphou." and a mail link stand in for it.
- *The card.* Name, "I work at ABA Bank", the role "UXUI Designer" and a photo. It can be pulled. A tap, or for the keyboard a button "Turn my card over", shows its back with "Let's talk": *Get in touch* first; below it *Make your own card*, which goes to the card on Play, then ready to write on and loaded before its neighbours; LinkedIn and Telegram; *Close*. Escape, a press beside it and scrolling on close it too.
- *The bar on phones.* Only the name, the switch and the menu, without a background. What scrolls below it blurs in four steps, from nothing at its lower edge to about 14 pixels at the top, with a faint tint of the page colour (`Rail.tsx`).
- *The light.* It does not end with the first screen: the picture is 1.6 times as high, and the lamp fades out behind the first projects. The lamp does this itself (`fadeOut` in `spotlight.ts`), as a mask on the page left a hard edge on some screens.
- *Links.* `/` is the opening, `/#work` is the work. The Work tab goes to the second. No tab is marked during the opening.

**One card at a time.** On phones held upright (up to 600 pixels wide and at least 560 high) the page rests at one card at a time: the opening, the Work title, each project, "The short version", the Play title, each piece in Play, then About, where the scrolling is free. A card is as high as the screen less 148 pixels, so the next one shows below it. The card in view has 10 pixels free on either side and the waiting one 20, in line with the words. A card grows from 94% as it comes and shrinks as it goes, moved by the scroll itself, in CSS or by `useCards.ts` in older browsers; not with reduced motion. One swipe goes one stop, however hard it is, by `scroll-snap-stop` alone; nothing may change the stops during a swipe, because Safari then pulls the page back. The menu may pass over cards on its way (`passCards.ts`). The table fits its card; on it a swipe up or down goes on to the next card, and a sideways pull or a short hold moves a piece. The sizes are in `src/components/site/paged.ts`.
| anything else | "Page not found", in the style of the site you are on |

**Frame.** Left rail with Viphou's face as the logo, page links and contact links. On a project page the rail shows "← Work" and the project's sections, highlighting the one in view. At 860px and below the rail becomes a top bar. The contact links include "Legacy version", which opens `/legacy`.

**ABA Bank.** No tile of its own since 25 December 2026. It is named on the ID card, in "The short version" and in About.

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
- *Sound.* A real stone breaking (`stone-break.wav`, 21 kB, CC0, source in `recording.ts`), cut into a snap and six clicks; larger lumps play slower, but never so slow that they boom. Under it, quieter, lie sounds made in code (`stone.ts`), so that no two are the same. Stone has no note: each knock is about 40 clashing tones that die within hundredths of a second, plus grains that crush and crumble, in a small echoing room. Every piece that lands is heard, higher when it is smaller. Mending is stone grinding and knocking until the last piece seats, without music. Browsers allow no sound before the first tap, click or key on the page; after any of those the bust is also heard when it lands. The mute button is remembered on that device.
- *Controls.* They lie inside the box, in one row at the bottom, and the floor ends just above them so that no rubble is hidden. On phones "Put me back together" gets a second row.
- *Wall.* The heading and one sentence are lettering on the back wall: they lie behind the picture, which is see-through, so the bust, dust and pieces pass in front of them and they never catch the pointer.
- *Physics.* Rapier (`@dimforge/rapier3d-compat`, WebAssembly) in metres, kilograms and seconds, 120 steps a second and 240 during a swing. Everything sleeps when nothing moves or the section is off screen.
- *Fallbacks.* With reduced motion the bust simply stands there, and a blow shows only its outcome. If it cannot be shown, the card says why (see "Loading"). On touch screens the page still scrolls over it, except when the hand takes hold of something.
- *Files.* `src/assets/play/statue.glb` (1.3 MB: bust and hammer; phones get `statue-small.glb`, 0.6 MB, made by `tools/statue`) and `statue-pieces.json` (100 kB: outlines and joins), three.js and Rapier load only when someone comes near the section. The bust was made on Viphou's own computer from two supplied pictures: the face follows a front-on photo, the hair, ears, neck and shoulders follow the three-quarter picture, and only the back of the head is filled in. The photo itself is not in the repository.

**Record player.** Below the bust, a turntable and an oak crate with Viphou's favourite records (`src/components/player`). The records are listed in `src/data/records.data.ts`. "On repeat" is lettering on the back wall, as in the bust's room.

- *Picking a record.* Pointing at a sleeve raises it and names the song. A click does the rest: the record slides out and lands on the platter, the motor starts and the arm comes over. If another one is on, they change places in one movement: the arm steps aside, the new one comes round the back while the old one leaves round the front, and the platter keeps turning. Either can be paused, turned round or replaced halfway. A mouse can also carry a record over by hand. Clicking the sleeve of the record that is on puts it back.
- *Looking through them.* A finger that taps the crate, or a mouse that clicks its wood, sends the room into the dark while the sleeves fly out and line up, the one that was tapped in the middle, with its record looking out. They are the same sleeves, still in the 3D picture; an invisible row of real buttons lies over them and scrolls like any other, so swiping, snapping, the keyboard and screen readers work by themselves (`Browse.tsx`, `row.ts`, `veil.ts`). The cover in the middle, or the button under it, plays it, all in one movement of just over a second: the record leaves its sleeve for the player, the old one flies into its own, both sleeves go home and the light returns. The cross, Escape or a tap beside the covers only closes it. Music plays on meanwhile.
- *Back and next.* Two keys at the bottom right of the deck, in one frame like the start button's, go through the crate one by one and around its end. They lie clear of the arm, and take a wide touch.
- *Playing.* The start button, or a tap on the vinyl, plays and pauses; the pitch falls as the platter brakes. Dragging the arm drops the needle anywhere in the song, and next to the record it stops. Dragging the vinyl scratches. The knob switches between 33 and 45, which is faster and higher. The slider is the volume. A ring around the record shows how far the song is, and at the end the arm returns and the next record comes, from the last back to the first.
- *Songs.* The 30-second previews that Apple offers for promoting songs, played from Apple's servers with their cover, and each with a link to the full song on Apple Music. Nothing is copied into this repository. If a preview is gone, the words on the wall say so and the link stays.
- *Sound.* `public/play/needle.js` reads the song as fast as the record turns, also backwards, with a little dust crackling along. The knocks and clicks of the machine are made in code. Silent until someone touches it; it keeps playing when it is scrolled out of view, in a hidden tab, and on the other pages of the site.
- *Other pages.* While music is on, a small bar at the bottom shows the record, with pause and stop, and leads back to the same player, scrolling to it. On small screens only the disc and a close button show, left of the Ask button; a tap on the disc opens the song and folds the Ask button to its face, a second tap leads to the player, and a tap elsewhere folds it back (`session.ts` keeps it, `NowPlaying.tsx` is the bar). A paused player is cleared away with its page. Going to the legacy site ends the music.
- *Keyboard.* Tab brings up a row with Previous, Play, Next, Browse, speed and volume, which is hidden otherwise. What plays is announced to screen readers.
- *Fallbacks.* With reduced motion records, arm and row are simply where they end up. If it cannot be shown, the card says why (see "Loading"). On touch screens the page still scrolls over it, except on the arm, the slider and a turning record.
- *Files.* `record-player.glb` (507 kB) and four small pictures of shade, loaded only when someone comes near. Drawing stops when nothing moves. The model is made by the scripts in `tools/record-player`. It is a design of its own, with real measures and no brand but Viphou's name.

**Button machine.** Finished, but hidden from the site for now. Its place is below the record player, as its white sibling: a machine that makes a button (`src/components/button`). "Make a button" is lettering on the wall behind it.

- *The button.* It can be pressed at any time. It goes down with the finger and springs back by real spring physics, wider while squeezed and slimmer as it jumps up. Sliding off cancels, as on any button.
- *Knobs.* Round, Bounce, Size and Colour change it while they turn, with a click at every mark. Dragging up or right is more; a tap on a mark goes straight there. Bounce means the same as in Apple's and Motion's springs, from 0 to 0.8. The words turn dark on light colours.
- *Sound keys.* Click, Pop, Wood and Chime. The machine and the copied code share one recipe for each (`tones.ts`).
- *Screen.* Draws the spring as a line and names what was touched last. After a press the line is drawn along with the button.
- *Paper.* Lists the settings. A moment after the last change the old slip is torn off and a new one is printed, so it is never out of date.
- *Copy the code.* The pill, or a tap on the paper, copies a button for any page: HTML, a style with the spring as a `linear()` curve, and a few lines for the sound. No library, with a focus line and reduced motion taken care of.
- *Two machines.* Below 540px of width it is an upright one, with the button on top and thumb-sized controls below. The design stays when a phone is turned. Only a finger on a knob holds the page still.
- *Keyboard.* Real sliders, radio buttons and a button lie over the parts, invisible, with a line around the one in use.
- *Fallbacks.* With reduced motion everything is simply where it ends up. Without WebGL or a connection the section is left out.
- *Files.* About 310 kB for the one machine that is needed, and two small pictures of shade, loaded only when someone comes near. Drawing stops when nothing moves. The model is made by the scripts in `tools/button-machine`.

**Photo booth.** Below the clock, the front of a photo booth fills a whole card (`src/components/booth`): a red leather wall, chrome frames and brushed steel, after a picture that Viphou chose. It is the one card with a colour of its own.

- *Words.* The title and the few words of the bust, the records and the clock are on the back wall, and the things stand before them. The photo booth has none until it is used: its own signs say what to do, and VIPHOU is engraved in its steel.
- *Four photos.* The big button asks for the camera. Then come four photos, each counted down from three, with a flash and an amber lamp for every one. They are developed in black and white, brighter in a dim room and calmer in a bright one.
- *The strip.* It comes out of the slot in four seconds, falls into the tray and leans there. On phones the tray is below the camera, and the view moves down to it. The button, or a tap on the strip, saves it as a picture: the share sheet on phones, a download elsewhere.
- *Privacy.* The camera is asked for only after a press, without sound. It goes off with the fourth photo, on Stop, and when the tab is out of sight for long. Photos are never sent or stored; they are gone with the page, unless the visitor saves the strip.
- *No camera.* If it is refused, missing or busy, the card says so in plain words and offers to try again. Nobody stands in for the visitor.
- *Permission.* `Permissions-Policy` in `vercel.json` has `camera=(self)`: only this site itself may ask. The microphone and the location stay blocked.
- *Flash.* Never more than once a second, and a soft one with reduced motion.
- *Files.* About 375 kB on phones and 460 kB on large screens, loaded only when someone comes near. Drawing stops when nothing moves. The model is made by the scripts in `tools/photo-booth`.
- *Full screen.* A button lets the card fill the window, also on iPhones (`booth/useFull.ts`). It is a native dialog, so Escape closes it and the focus stays inside. With reduced motion it happens at once.

**Loading.** Phones carry most of the weight of the 3D pieces, so nothing on the page is ever an empty box, and nothing disappears.

- *Before the page.* While everything is on its way, the cord of the ID card is let down from above, and its length is how much has come, with the percentage at its end. `index.html` draws it before any script is there (`opening/cord.css`, `cord.ts`), after 0.6 s, so that nobody with a good connection sees it. When the card is ready the cord is pulled up and the card drops. After 6.5 s, or 11 s when most of it is there, "Hi, I'm Viphou." and a way to write stand below it, until the card comes.
- *Each piece on Play.* A blurred picture of it, by day or by night, stands in its place and turns into the piece (`shared/Arriving.tsx`, `previews.ts`, about 9 kB for all). A line shows how much has come. After six seconds the card says that the connection is slow, and without one that the visitor is offline.
- *Trying again.* A lost connection is tried again by itself, up to three times, also when a download just stops moving for 15 s; while offline it waits for as long as it takes (`shared/files.ts`). After that the card says what did not load, with a "Try again" button. If a newer version of the site is out, that loads the page anew.
- *Memory.* When a phone takes a picture away because it needs the memory, the piece comes back by itself, and after the third time only when asked (`shared/usePiece.ts`).
- *Saving data.* With Data Saver or a 2G connection nothing heavy loads by itself: each card has a button that says how large it is.
- *Order.* The first script has no 3D code (`src/test/firstScript.test.ts` keeps it so). The card of the opening has the connection for itself; project pictures come after it. The files of the next pieces come early, one at a time, while nothing else is loading. Record covers are small on a phone until they are looked at from close by.
- *Keeping.* Everything in `/assets` has a hash in its name and is kept by the browser for a year (`vercel.json`), so a second visit loads almost nothing. The physics engine is a file of its own, a third smaller than inside its script (`tools/vite/playFiles.ts`).

**ID card.** Last on the page, the same card of Viphou hangs from a reel (`src/components/badge`). It can be pulled and let go, and swings back with real physics. A tap turns it: visitors type their name, take or choose a photo, sign, and save the card as a picture. The instructions are on the back wall. The photo never leaves the device; the files that cut the person out of it come from this site, and only load once a photo is wanted. The camera is only asked for after a press.

**Clock.** Below the record player, a black table clock with a cream dial (`src/components/clock`), after a picture that Viphou chose, with their own name on it. "Phnom Penh" is lettering on the wall behind it.

- *Time.* Always UTC+7, whatever the visitor's own clock is set to. The words below it say the time and the day, and how far that is from the visitor.
- *Hands.* They start at eight past ten, as in a shop window, and run to the right time. The yellow second hand glides; with reduced motion it ticks.
- *Turning it.* It looks a little after the mouse, can be turned with a finger or the mouse, and turns back. The page still scrolls.
- *Drawing.* About 30 pictures a second while only the hands move, none when it is out of sight. The model and its three pictures of light are about 65 kB, made by the scripts in `tools/clock`. The dial is printed by the page, so it stays sharp.

**Day and night.** A light switch beside the name turns the light in the room off (`src/theme/night.ts`). It is a story, not a second colour scheme: the room goes dark, and a moment later a warm lamp comes on over everything that is on show.

- *The switch.* A nickel toggle (`src/components/switch`) right after the name on every page. Its round base is as tall as the u of "Viphou" and on the same line; an area of 44 pixels around it can be pressed. It is one strip of 13 photographs from up to down, by day and at night, 30 kB, made by the scripts in `tools/light-switch`. It leans when pressed, can be dragged, and snaps over the middle with a click; the light changes at that moment, not on the press. To a screen reader it is a switch called Light.
- *State.* `data-light="off"` on the page, kept in the browser and restored before the first paint. It starts as night for everyone; only a light that someone turned on is remembered. The legacy site has no night.
- *Colours.* Every colour token is a CSS variable with a day and a night value (`src/index.css`), and they fade together in 0.35 seconds.
- *Scenes.* They all follow the same moments (`src/components/shared/evening.ts`): the room light goes in 0.35 seconds, the lamps warm up from 0.3 seconds on, and in the morning both change at once. The lamp, its circle on the table and the light in the air are shared too (`spotlight.ts`).
- *No stutter.* While a scene loads it draws day, dusk and night once, unseen (`warmUp.ts`). The scenes take turns, and each does one picture or material at a time, because a phone cannot scroll while one is busy. The prints on the second booth are developed one by one for the same reason. Otherwise the first press of the switch holds up the page for up to a second, but only in a browser that has not been here before.
- *Shadows.* Some graphics drivers, the iPhone simulator's among them, cannot compare depths and would leave everything in the shadow. Each page asks once, and uses plain hard shadows there (`src/components/shared/shadows.ts`).
- *Reduced motion.* It is simply night, or day.

## Look

- Colours: ink `#121212`, headline `#343433`, body `#474645`, muted `#6f6d6b`, page `#ffffff`, base warm `#f6f4ef`, warm hover `#ece8df`, wash `#fbfaf9`.
- Every tile, hero, quote card and room uses `#f6f4ef`, SmartNas too. At night a warm lamp lights the wall behind the devices, in the colours of the rooms on Play; in front of the ECCC photograph it leaves the corners dark. Behind SmartNas and Filelog the lamp is turned down to 22%, as their dark devices were lost in it. The Filelog pictures have no background of their own (`tools/project-pictures/cut.py`), so theirs changes as well. The two smaller tiles are 3:2. The devices of SmartNas (tile) and Filelog (tile and hero) have the same space at the left, the top and the right, 48px around the SmartNas phone, 32px around Filelog in tiles and 44px in the hero (28px on phones), and the bottom is cut off. On the table, plain tiles are white and the still circles `#ece8df`, so both show on it. Colour appears only inside the products themselves and the small Play stickers.
- Type: Funnel Display 500 for headlines, Inter 400/500/600 for everything else.
- Tiles and panels have a 28px corner radius.

## Motion

- **The way back.** The first link of a case study names the part that it was opened from ("← Work", "← Play") and returns to the very place, also after going on to the next project.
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

## For recruiters (25 December 2026)

- **The short version.** Between the projects and Play: who this is, where they worked, *Get in touch* and *More about me*. On phones it is a stop of its own.
- **Result.** Every project has a fourth fact that says what came of it, and links to the live thing where there is one.
- **No picture twice.** ECCC shows four of its pages instead of the laptop again; Filelog no longer repeats its devices.
- **One job title.** The present job is "UXUI designer" everywhere. Past jobs keep their own titles.
- **Old site.** `/legacy` still works, but nothing on the new site links to it.
- **Share picture.** `public/global/link-preview.jpg`: the ID card on its wall, with the name large enough to read in a chat.
- **Statue.** While it loads, its card says so.
- **Still missing**, because only Viphou knows them: a CV, results in numbers, their own part in SmartNas, the start at ABA Bank, a bachelor's degree, and whether the three SmartNas quotes are real reviews.
