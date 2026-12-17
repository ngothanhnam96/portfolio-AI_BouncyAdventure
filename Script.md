# 🎬 Bưởi Nảy: Presentation Script

A script for showing the bouncing-ball platformer to a customer, in a live demo or a
screen-recorded video. It runs about **3 minutes**. Shorter versions for a quick pitch or a
social post are at the end.

> **Live link:** https://ngothanhnam96.github.io/portfolio-AI_BouncyAdventure/
> (check the link before you present)

---

## Before you start

- [ ] Open the live link in a fresh browser window, full screen, sound **on**.
- [ ] Clear saved progress (DevTools → Application → Local Storage, keys starting `buoinay:`)
      so the map shows a fresh journey. Or use **⚙ Cài đặt → Xoá tiến trình**.
- [ ] Have a phone ready with the same link, to show the touch buttons.
- [ ] Optional: plug in a gamepad. It works with no setup.
- [ ] Shortcuts for the demo: add `?level=w1-3` to the link to open the balloon level, or
      `?level=w2-2` for the stone level, without playing through.
- [ ] Practise 1-1 once. Its secret is a false floor on the raised plateau: stop on the odd
      tile and you drop into a cave.

---

## Main script (≈ 3 min)

### Scene 1: The hook (0:00 – 0:20)

**On screen:** the title screen, with the pomelo bouncing above the logo.

**Say (EN):**
> "Grandma's Tết fruit tray in Cà Mau is missing one pomelo. This little one fell off a market
> cart in Sa Pa, and it's going to bounce all the way home. This is *Bưởi Nảy*, a platformer
> you play in the browser, from the mountains of the north to the southern tip of Việt Nam."

**Say (VI):**
> "Mâm ngũ quả của bà ngoại ở Cà Mau còn thiếu đúng một quả bưởi. Bé Bưởi lăn khỏi xe hàng ở
> chợ Sa Pa và quyết tâm tự nảy về nhà. Đây là *Bưởi Nảy*, trò chơi nảy bóng ngay trên trình
> duyệt, đi từ Sa Pa về tận Mũi Cà Mau."

---

### Scene 2: The map (0:20 – 0:35)

**On screen:** press **Chơi**. Show the three world cards and the locked levels.

**Say:**
> "Three regions, fifteen levels: Sa Pa's terraces, the old towns and passes of central
> Việt Nam, and the rivers of the Mekong Delta. Each world ends with a chase. Levels unlock
> one by one, and every level has three stars and a hidden clay toy."

**Action:** open **Bản Cát Cát**.

---

### Scene 3: How it feels (0:35 – 1:10)

**On screen:** roll right, up the grassy hill, and jump.

**Say:**
> "It plays like a real ball. It keeps its momentum, rolls downhill by itself, bounces when it
> lands hard and squashes when it hits the ground. Hold jump to go higher, tap for a hop."

**Action:** collect a few lotus seeds, pass the lantern checkpoint, then stop on the plateau
and drop through the false floor into the secret cave.

> "Every level hides a tò he, a little clay toy, behind a fake wall or under a false floor.
> Players come back to find them all."

---

### Scene 4: The forms (1:10 – 2:00)

**Action:** open `?level=w1-3` (Đèo Ô Quy Hồ). Grab the balloon, ride the updraft, and let the
tailwind carry you over the chasm.

> "Pick up a balloon and the pomelo becomes Bưởi Bóng: light, floaty, and it rides the
> mountain wind across a gap you could never jump."

**Action:** open `?level=w2-2` (Kinh Thành Huế). Grab the pebble, jump on the cracked floor
and smash down, then walk along the bottom of the moat under the wall.

> "The pebble makes it Bưởi Đá: heavy enough to smash cracked floors and sink to the bottom of
> the moat. In the Mekong levels, sticky rice turns it into Bưởi Xôi, which climbs coconut
> palms. Each form changes the physics, so every world plays differently."

---

### Scene 5: The chase and the result (2:00 – 2:30)

**Action:** open a chase level (⚡) and let the landslide or the tide close in. Then finish a
level and show the result card.

> "The last level of each world is a chase: a landslide in Sa Pa, a rising mud flood in Huế
> that you climb ahead of, and the tide racing you to Cà Mau. At the gate you get stars for
> finishing, for beating par time and for every lotus seed."

---

### Scene 6: Phone and close (2:30 – 3:00)

**On screen:** the same game on a phone with the touch buttons.

> "On a phone you get big touch buttons, and gamepads work too. There's no install, no login
> and no image files: everything you've seen is drawn by code, and every level is proven
> finishable by an automated bot."

**Closing line:**
> "Bưởi Nảy shows a complete arcade game: physics that feel good, fifteen levels, and a
> Vietnamese story that people remember. We can build the same for your brand, your mascot or
> your campaign. Which character would you like to see bouncing?"

---

## Selling points to have ready

| They ask | You answer |
|----------|-----------|
| "Who is it for?" | Brand mascots and campaigns, tourism (each level is a real place), Tết and seasonal promotions, kids' learning sites, portfolios. |
| "Can it be our mascot and our places?" | Yes. Levels are plain text maps (one character per tile), the hero is drawn in one function, and each world's colours and scenery are one entry. |
| "Does it need an app?" | No. It runs in any modern browser on desktop or phone. No install, no login. |
| "Is it heavy?" | No dependencies, no build step, no image or audio files. Art is canvas drawing, sound is synthesised. |
| "How do you know every level works?" | A search bot plays every level through the real physics. Its routes are saved and replayed by the 40 automated tests, so a level that becomes impossible fails the build. |
| "Is it fair on slow and fast computers?" | Yes. The physics runs at a fixed 120 steps a second whatever the screen does, and the same inputs always give the same result. |
| "Can people play without a keyboard?" | Yes: touch buttons on phones and tablets, and any standard gamepad. |
| "Can we add levels later?" | Yes. Draw a map in text, run `npm run solve`, and the tests prove the new level can be finished. |

---

## Short versions

### 30-second pitch

> "Bưởi Nảy is a bouncing-ball platformer in the browser. A little pomelo bounces from Sa Pa to
> Mũi Cà Mau to make it home for Tết, through fifteen levels across three regions. Balloons,
> pebbles and sticky rice change how it moves, there's a chase at the end of every world, and a
> hidden clay toy in every level. It runs on any phone or laptop with nothing to install, and we
> can build one around your own character."

### Social post / message to a client

> 🟢 **Bưởi Nảy**: a bouncing-ball adventure you can play in your browser.
>
> A little pomelo falls off a market cart in Sa Pa and bounces all the way to Mũi Cà Mau to
> complete grandma's Tết fruit tray.
>
> ⚽ Ball physics that feel real: momentum, bounce, squash and stretch
> 🎈 Balloon, pebble and sticky-rice forms that change how you move
> 🏔 15 levels across Sa Pa, Miền Trung and Miền Tây, with a chase in every world
> 🧸 A hidden clay toy (tò he) in every level
> 📱 Works on phone, desktop and gamepad, nothing to install
>
> Play it here: https://ngothanhnam96.github.io/portfolio-AI_BouncyAdventure/
> Want a game starring your own mascot? Message me.

### Bài đăng tiếng Việt

> 🟢 **Bưởi Nảy**: trò chơi nảy bóng ngay trên trình duyệt.
>
> Bé Bưởi lăn khỏi xe hàng ở chợ Sa Pa và phải tự nảy về Mũi Cà Mau cho kịp mâm ngũ quả ngày
> Tết của bà. 15 màn chơi qua ruộng bậc thang, phố cổ Hội An, kinh thành Huế, chợ nổi Cái Răng.
> Nhặt bóng bay để bay theo gió, viên cuội để đập gạch, nắm xôi để leo dừa. Mỗi màn còn giấu một
> con tò he bí mật!
>
> Chơi ngay: https://ngothanhnam96.github.io/portfolio-AI_BouncyAdventure/
