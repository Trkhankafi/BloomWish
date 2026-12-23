# Privacy

A wish is packed into its own link, after the `#`. Browsers do not send that part to the website, so BloomWish itself stores nothing. What happens next depends on how the link is made short.

**`is.gd/...` links** (the normal case). The packed link is sent to [is.gd](https://is.gd), a free public shortener, which keeps it so the short link can work. That means is.gd holds the names and the message. These links cannot be deleted, and is.gd does not treat them as private. The page says this next to the button.

**`your-site/k7Qm2xR` links** (only if the site owner set up storage). The names, message and choices are saved in the site owner's Cloudflare storage under a random code, until the owner deletes them (Cloudflare dashboard, Workers KV, search for the code). Search engines are asked not to list them, and the preview in chat apps shows the two names. Nothing goes to is.gd.

**Long links** (when no short link could be made). Nothing is stored anywhere.

In every case, **anyone who has the link can open the wish**. It can also stay in browser history and chats. Do not put passwords, addresses or anything secret in a wish.

A YouTube song is played by YouTube's own player, which follows YouTube's privacy policy. Lettering is loaded from Google Fonts.

The longest flight, the chosen butterfly, the next flower fact and the mute button are remembered in the visitor's own browser. There are no accounts, no tracking and no ads.
