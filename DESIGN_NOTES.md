# Design notes

**The page is the garden.** You write in the sky and flowers grow below. The person who opens the link gets a seed packet; tearing it open plants the same garden around their name. There is no separate preview, because the page you are writing on is the preview.

**A photo with a low camera.** The flowers are modelled petal by petal and lit by a late-morning sun from the upper left, so every picture on the page shares one light. Far flowers are a soft blur, the middle ones are a little out of focus, the front row is sharp, and two stand so close to the camera that they melt. That depth is what makes it feel real, more than any single flower.

**Day turns into night.** The wish opens in the morning. The letter lies on the lawn in the afternoon. The cake stands under lamps at dusk, and when the last candle goes out, the light goes with it. The end is the same garden under the moon.

**Each butterfly has a reason to be there.** Real ones live in the garden and rest on the flowers. The ink one belongs to the letter: it soaks into the paper, then lifts its wings. The blue flame is the wish itself, leaving with the smoke of the candles. The ones at night leave light behind them, like a photo with a long exposure.

**Colour.** Two colours per wish: a sky and the words on it. Each flower gets a sky that makes it stand out (sunflowers on pink, daisies on coral, lilies on deep green). Clouds are white with see-through shadows, so they take the colour of any sky. Buttons swap the same two colours. All pairs pass 4.5 to 1.

**Lettering.** Anek Bangla for the interface and the default wish, because it has Bangla and Latin letters drawn as one family. It also gets wider and narrower: `fitName()` stretches the name so "Mim" and "Md. Tanjilur Rahman Khan" both fill the page.

**Motion.** Movement answers something you did: flowers regrow when you pick one, lean away from your finger, and open from bud to bloom where the seeds land. With reduced motion on, everything simply appears.

**Weight.** The maker loads one flower at a time (about 0.2 MB). Opening frames are loaded only with a wish, and the night garden only when the visitor gets near it. The flight shows one still picture (about 35 KB) and loads the rest, about 0.7 MB, when somebody looks at it.

**The flight is a nature film.** One lens for everything: what is close to the butterfly is sharp, trees and clouds are far away and out of focus, a few flowers melt right in front of the camera. One light too: the sky picture stores where the sun reaches a cloud, not a colour, so the same clouds are white in the morning, burn at dusk and go blue at night. The butterfly pushes the flowers aside with the air under its wings. Webs stretch before they tear, drops show the meadow upside down.

**It must be kind.** This is somebody's present, so the first minute is easy, there is always a way through (a test flies the course to prove it), and losing means the butterfly sits down on a flower to rest. No game over.

**The wish, in order.** Packet, name, letter, candles (or a thought), butterfly flight, night garden. The letter is the second screen, because it is the reason for the page.
