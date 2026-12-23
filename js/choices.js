/*
 * Everything a wish can be made of: flowers, occasions, colours, lettering, music.
 * Add new ones at the end of a group, then add the same id at the END of the
 * matching list in links.js so it can be saved in a link.
 *
 * Colours come in pairs: "sky" fills the page and "text" is written on it.
 * night: true gives a dark garden with fireflies. "panel" is behind the flower on the packet.
 */
(() => {
  'use strict';

  const FLOWERS = {
    sunflower: { name: 'Sunflower', sky: '#ffc2d6', text: '#14382a', panel: '#ffe9a0', petals: ['#ffe27a', '#ffc414', '#e08a00'] },
    rose: { name: 'Rose', sky: '#ffe89a', text: '#4a1226', panel: '#f9d3de', petals: ['#f59ab8', '#dd4a76', '#a3164a'] },
    tulip: { name: 'Tulip', sky: '#cfc4ff', text: '#3a1a4a', panel: '#ffdcc2', petals: ['#ff9a5c', '#e8472c', '#b8261f'] },
    lily: { name: 'Lily', sky: '#1a7770', text: '#fff6d6', panel: '#7fc3b2', petals: ['#fffdf3', '#f3edcf', '#b9ae62'] },
    lavender: { name: 'Lavender', sky: '#ffcf9e', text: '#3a2260', panel: '#e6dcfb', petals: ['#c6b4f4', '#8f78d6', '#5d4aa6'] },
    daisy: { name: 'Daisy', sky: '#ff7f5f', text: '#3a1208', panel: '#ffd98a', petals: ['#ffffff', '#f6f3e6', '#f0b40c'] },
    cherry: { name: 'Cherry blossom', sky: '#a5daf7', text: '#4a1838', panel: '#cdeafb', petals: ['#fff0f5', '#fbcfdd', '#e07fa6'] },
    hydrangea: { name: 'Hydrangea', sky: '#ffe066', text: '#1c2b5e', panel: '#dfe7ff', petals: ['#cdd8fb', '#98adf0', '#6474c4'] }
  };

  // name: under its picture (img/occasions.webp, same order as here).
  // noun: "A ___ wish for Farhana". greeting: "___, Farhana" on the wish page.
  // Without its own sky, an occasion uses the colours of the flower.
  const OCCASIONS = {
    birthday: {
      name: 'Birthday', noun: 'birthday', greeting: 'Happy birthday', finale: 'May your year be full of beautiful things.',
      quotes: [
        'May the year ahead bring you more laughter, more wonder and a thousand little reasons to smile.',
        'I hope today is loud in the best way: your favourite people, your favourite food and nothing you have to do.',
        'You make life lighter for everyone around you. Today it is our turn to do that for you.',
        'Another year of you is the best kind of news. Eat the cake first and leave everything else for tomorrow.'
      ]
    },
    anniversary: {
      name: 'Anniversary', noun: 'anniversary', greeting: 'Happy anniversary', finale: 'Here is to all the days still to come.', sky: '#ffb3bf', text: '#5a1230',
      quotes: [
        'Every year with you adds another beautiful page to our favourite story. Here is to all the chapters still to come.',
        'The best part of every chapter is getting to write it together. Happy anniversary to you both.',
        'Some things only grow more beautiful with time. May your love keep blooming in all the little moments.',
        'Still choosing each other, in all the big moments and all the quiet ones. Happy anniversary.'
      ]
    },
    wedding: {
      name: 'Wedding', noun: 'wedding', greeting: 'Happy wedding day', finale: 'May your days be beautifully intertwined.', sky: '#dfeccf', text: '#24452f',
      quotes: [
        'May your life together be filled with gentle days, loud laughter and a love that keeps finding new ways to bloom.',
        'Wishing you a lifetime of choosing each other, celebrating together and finding joy in the little things.'
      ]
    },
    engagement: {
      name: 'Engagement', noun: 'engagement', greeting: 'Congratulations', finale: 'Here is to the promise and every tomorrow.', sky: '#ffd0dc', text: '#5b1a3a',
      quotes: [
        'May the promise you made today become a lifetime of little moments you will always treasure.',
        'Here is to your beautiful yes, the happy tears, and all the tomorrows you will build together.'
      ]
    },
    valentines: {
      name: 'Valentine’s', noun: 'Valentine’s Day', greeting: 'Happy Valentine’s Day', finale: 'May love find you in the little things.', sky: '#ff6f86', text: '#3d0718',
      quotes: [
        'You make ordinary moments feel a little more magical. Sending you warmth today and always.',
        'Love is found in the little things: a kind word, a shared laugh and showing up for each other.',
        'Just a reminder that you are appreciated more than words can say.'
      ]
    },
    graduation: {
      name: 'Graduation', noun: 'graduation', greeting: 'You did it', finale: 'May the road ahead open beautifully.', sky: '#20407f', text: '#ffe9b0',
      quotes: [
        'You turned dedication into achievement. May this be the first of many doors that open for you.',
        'This milestone is proof of your effort, courage and persistence. The next chapter is yours to write.'
      ]
    },
    friendship: {
      name: 'Friendship', noun: 'Friendship Day', greeting: 'Happy Friendship Day', finale: 'Here is to more stories together.', sky: '#ffd25e', text: '#3d2a08',
      quotes: [
        'Life is brighter with a friend like you in it. Thanks for making so many ordinary days feel special.',
        'Good friends make the best memories and the hardest days a little easier. So glad our paths crossed.'
      ]
    },
    'mothers-day': {
      name: 'Mother’s Day', noun: 'Mother’s Day', greeting: 'Happy Mother’s Day', finale: 'May you receive the kindness you give.', sky: '#f9c9e0', text: '#4f1d40',
      quotes: [
        'Thank you for the quiet ways you care, the strength you share and the love that makes everything feel possible.',
        'Your kindness has a way of making every place feel like home. Sending you love and gratitude today.'
      ]
    },
    'fathers-day': {
      name: 'Father’s Day', noun: 'Father’s Day', greeting: 'Happy Father’s Day', finale: 'Wishing you days as good as you make ours.', sky: '#a9d2f2', text: '#14304f',
      quotes: [
        'Thank you for the lessons, the laughs and the support that stays with us long after the moment has passed.',
        'Your steady support and quiet wisdom mean more than words can say. Wishing you a wonderful day.'
      ]
    },
    'new-baby': {
      name: 'New baby', noun: 'new baby', greeting: 'Congratulations', finale: 'May this little life be surrounded by love.', sky: '#c9f0e0', text: '#1c4a43',
      quotes: [
        'A tiny new person, a whole universe of possibility. Wishing your family endless love and tender moments.',
        'May your home be filled with little giggles, soft cuddles and a lifetime of beautiful firsts.'
      ]
    },
    congratulations: {
      name: 'Congrats', noun: 'congratulations', greeting: 'Congratulations', finale: 'May this be one of many wonderful wins.', sky: '#ffb454', text: '#43200a',
      quotes: [
        'You worked for this moment. Take it in, be proud, and let it remind you what you are capable of.',
        'A wonderful achievement deserves a wonderful celebration. Here is to what you will do next.'
      ]
    },
    'thank-you': {
      name: 'Thank you', noun: 'thank-you', greeting: 'Thank you', finale: 'May kindness find its way back to you.', sky: '#ffe0b8', text: '#4a2c12',
      quotes: [
        'Your kindness made a difference. Thank you for showing up, thinking of others and making things better.',
        'Some gestures stay in the heart long after the moment. Thank you for yours.'
      ]
    },
    eid: {
      name: 'Eid', noun: 'Eid', greeting: 'Eid Mubarak', finale: 'May your days be filled with blessings.', sky: '#0f3f45', text: '#ffeab0', night: true,
      quotes: [
        'May this special day bring peace to your heart, warmth to your home and joy to everyone you hold dear.',
        'Wishing you a beautiful Eid filled with gratitude, togetherness and countless blessings.'
      ]
    },
    'new-year': {
      name: 'New Year', noun: 'New Year', greeting: 'Happy New Year', finale: 'May the year ahead be kind to you.', sky: '#2a2468', text: '#ffe7b5', night: true,
      quotes: [
        'May the year ahead bring fresh chances, kind people, brave beginnings and many moments worth remembering.',
        'Here is to new beginnings, small wins, big dreams and making time for what matters most.'
      ]
    },
    'just-because': {
      name: 'Just because', noun: 'just-because', greeting: 'Thinking of you', finale: 'May you find joy in the ordinary.',
      quotes: [
        'No special date, no big occasion. Just a little reminder that you are appreciated.',
        'Some days deserve a little extra kindness simply because they are yours.'
      ]
    },
    // The visitor names this one; the greeting becomes "Here’s to your new job".
    custom: {
      name: 'Your own', noun: 'special', greeting: 'Here’s to', finale: 'May this moment stay with you.',
      quotes: [
        'Some moments deserve to be celebrated simply because they matter. Sending you warmth and happiness today.',
        'I am so happy for you. Take a minute, enjoy this one, and tell me everything later.'
      ]
    }
  };

  const PALETTES = {
    auto: { name: 'Automatic' }, // goes with the occasion, or else the flower
    'royal-garden': { name: 'Golden & Royal Red', sky: '#8c1d3a', text: '#ffe2a6' },
    'emerald-noir': { name: 'Black & Emerald', sky: '#0b2b21', text: '#c9f2d2', night: true },
    'blush-champagne': { name: 'Blush & Champagne', sky: '#f6d5c9', text: '#4a2531' },
    'midnight-lavender': { name: 'Midnight & Lavender', sky: '#2a2358', text: '#e6dbff', night: true },
    'ocean-silver': { name: 'Ocean & Silver', sky: '#125a78', text: '#e6f3f6' },
    'terracotta-olive': { name: 'Terracotta & Olive', sky: '#e08a5f', text: '#3b1a0c' }
  };

  // Bangla letters always come from Anek Bangla, whichever lettering is chosen.
  // display: names and headings. letter: the message. size: evens out how big each looks.
  const FONTS = {
    modern: { name: 'Modern', display: '"Anek Bangla", system-ui, sans-serif', weight: 800, letter: '"Anek Bangla", system-ui, sans-serif', letterWeight: 450, size: 1, wide: true },
    editorial: { name: 'Editorial', display: '"Playfair Display", "Anek Bangla", serif', weight: 800, letter: '"Playfair Display", "Anek Bangla", serif', letterWeight: 500, size: .96 },
    romantic: { name: 'Romantic', display: '"Cormorant Garamond", "Anek Bangla", serif', weight: 700, style: 'italic', letter: '"Cormorant Garamond", "Anek Bangla", serif', letterWeight: 600, size: 1.18 },
    classic: { name: 'Classic', display: '"Cormorant Garamond", "Anek Bangla", serif', weight: 700, letter: '"Cormorant Garamond", "Anek Bangla", serif', letterWeight: 600, size: 1.18 },
    playful: { name: 'Playful', display: '"Pacifico", "Anek Bangla", cursive', weight: 400, letter: '"Anek Bangla", system-ui, sans-serif', letterWeight: 450, size: 1, tall: true }
  };

  const MUSIC = {
    occasion: { name: 'Occasion tune', about: 'Goes with the celebration' },
    hearth: { name: 'Warm Hearth', about: 'Soft, slow piano' },
    musicbox: { name: 'Music Box', about: 'A sweet waltz' },
    guitar: { name: 'Evening Strings', about: 'Gently plucked' },
    lullaby: { name: 'Moonlit Lullaby', about: 'Very calm' }
  };

  window.BloomChoices = Object.freeze({ FLOWERS, OCCASIONS, PALETTES, FONTS, MUSIC });
})();
