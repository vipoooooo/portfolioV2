# The picture of the link

What a chat shows when someone shares the site: the name, one line, and the real
3D ID card in the light of its lamp. Make it again when the card or the line
changes.

1. Run `npm run dev` (it needs Node 20.19 or later) and open `/tools/link-preview/index.html`.
2. Take a screenshot of the page, 1200 by 630 at twice the sharpness.
3. Scale it to 1200 by 630 and save it as `public/global/link-preview.jpg`.

Chats remember a picture by its name. Give a new one a new name, here and in
`index.html`. The old `og-card.jpg` stays for links that were shared before.
