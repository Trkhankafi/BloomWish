# Privacy and sharing

BloomWish is a static, browser-only website. It does not send wish fields to a BloomWish server, because there is no application server or database.

When someone creates a wish, the To, From, message and flower selection are encoded into the share URL fragment (`#wish=...`). The fragment is processed by the recipient's browser and is not part of the HTTP request sent to GitHub Pages.

However, anyone who has the complete share URL can decode and view the wish. The URL may also be visible in browser history, copied messages, screenshots or other places where the link is shared. Users should not include passwords, contact details, private information or anything they would not want a link recipient to read.

The game best score is saved in localStorage on the current device, using a key scoped to the recipient name. No account or cross-device score sync is provided.
