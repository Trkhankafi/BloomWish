(() => {
  'use strict';

  const FLOWERS = {
    sunflower: { name:'Sunflower', glyph:'🌻', phrase:'full of sunshine', accent:'#e8ad37', bright:'#f6ca64', dark:'#8b5c20', forest:'#254b32', deep:'#10291c', soft:'#3e6a43', leaf:'#78a85d', cream:'#fff7e5', paper:'#fffdf5', ink:'#203b2a', muted:'#71806a', line:'rgba(38,73,48,.14)', glow:'rgba(255,213,112,.22)', petal1:'#fff0a0', petal2:'#ffc52e', petal3:'#e58d18', center:'#68401d', petals:16, petalRx:13, petalRy:34 },
    rose: { name:'Rose', glyph:'🌹', phrase:'filled with love', accent:'#c96d86', bright:'#f0a6b8', dark:'#8f3f59', forest:'#4a2432', deep:'#24121b', soft:'#704052', leaf:'#81966a', cream:'#fff0f3', paper:'#fffafd', ink:'#432634', muted:'#92717c', line:'rgba(120,56,79,.16)', glow:'rgba(231,139,165,.22)', petal1:'#ffdce5', petal2:'#e887a2', petal3:'#a94465', center:'#7b344e', petals:18, petalRx:16, petalRy:29 },
    tulip: { name:'Tulip', glyph:'🌷', phrase:'bright with new beginnings', accent:'#d97961', bright:'#f5b39b', dark:'#9e4b3c', forest:'#4b302b', deep:'#261916', soft:'#815044', leaf:'#83a16e', cream:'#fff2e9', paper:'#fffdf8', ink:'#442a24', muted:'#94776d', line:'rgba(142,75,58,.15)', glow:'rgba(241,157,128,.22)', petal1:'#ffd5c5', petal2:'#ee927b', petal3:'#b95245', center:'#8d4b36', petals:6, petalRx:18, petalRy:38 },
    lily: { name:'Lily', glyph:'🪷', phrase:'graceful in every way', accent:'#c4aa70', bright:'#ead9a7', dark:'#8b7448', forest:'#34483e', deep:'#17241e', soft:'#617b67', leaf:'#86a27c', cream:'#fbf8ec', paper:'#fffef8', ink:'#27372f', muted:'#7f8876', line:'rgba(92,111,83,.15)', glow:'rgba(234,218,166,.2)', petal1:'#fffdf0', petal2:'#eadcb1', petal3:'#c5a76d', center:'#a47a32', petals:6, petalRx:18, petalRy:40 },
    lavender: { name:'Lavender', glyph:'🪻', phrase:'soft as a lovely dream', accent:'#9a83c6', bright:'#c7b6e8', dark:'#65518e', forest:'#3d3158', deep:'#1c172b', soft:'#655581', leaf:'#879b78', cream:'#f4f0ff', paper:'#fffaff', ink:'#302842', muted:'#817893', line:'rgba(105,83,145,.16)', glow:'rgba(190,166,232,.23)', petal1:'#e9dfff', petal2:'#bba4e5', petal3:'#8066b5', center:'#725a9b', petals:14, petalRx:11, petalRy:28 },
    daisy: { name:'Daisy', glyph:'🌼', phrase:'bright with little joys', accent:'#d9b94e', bright:'#f5df83', dark:'#a1862d', forest:'#3b4a32', deep:'#1c2818', soft:'#627849', leaf:'#8aa66b', cream:'#fffbe9', paper:'#fffef7', ink:'#303d2a', muted:'#81856d', line:'rgba(116,111,54,.16)', glow:'rgba(246,221,123,.22)', petal1:'#fffef0', petal2:'#f5e28a', petal3:'#d2b648', center:'#b67a27', petals:20, petalRx:9, petalRy:29 },
    cherry: { name:'Cherry blossom', glyph:'🌸', phrase:'gentle as spring', accent:'#d984a5', bright:'#f5bfd1', dark:'#a65076', forest:'#4a2d3c', deep:'#241720', soft:'#75475d', leaf:'#8da17c', cream:'#fff1f6', paper:'#fffafd', ink:'#432938', muted:'#947c89', line:'rgba(159,83,119,.15)', glow:'rgba(244,174,201,.22)', petal1:'#fff0f5', petal2:'#f5b6ce', petal3:'#d77d9f', center:'#bd8a4d', petals:5, petalRx:18, petalRy:24 },
    hydrangea: { name:'Hydrangea', glyph:'💐', phrase:'as lovely as a summer sky', accent:'#7199c9', bright:'#a9c9ed', dark:'#456b9e', forest:'#263f5a', deep:'#122237', soft:'#426486', leaf:'#819d83', cream:'#eef5ff', paper:'#fbfdff', ink:'#24384d', muted:'#71869a', line:'rgba(66,107,158,.16)', glow:'rgba(146,190,234,.24)', petal1:'#e8f3ff', petal2:'#a9c9ed', petal3:'#668fc4', center:'#5679a6', petals:12, petalRx:12, petalRy:24 }
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const OCCASIONS = {
    birthday: {
      label:'Birthday', icon:'🎂', previewKicker:'A LITTLE BIRTHDAY WISH FOR', cardTopline:'HAPPY BIRTHDAY', coverLabel:'A SUNNY CARD FOR', cardFooter:'A DAY FULL OF SUNSHINE', momentKicker:'A LITTLE BIRTHDAY THOUGHT', momentSymbol:'✦',
      heroStart:'A day in ', heroEm:'full bloom.', heroDescription:'A little world of sunshine, thoughtful details and unexpected joy. Made to celebrate one very special person.', heroButton:'Open your birthday card', heroExplore:'Explore the sunflower world',
      sideStart:'Open it slowly.', sideEm:'Make a wish.', sideText:'Turn the cover, read your note, and tap each little candle to make your birthday wish.', instruction:'The candles are waiting for you.',
      finaleStart:'May your year be', finaleEm:'full of beautiful things.', finaleDescription:'More laughter. More beautiful surprises. More reasons to smile.',
      quote:'May the year ahead bring you more laughter, more wonder and a thousand little reasons to smile.', gameKicker:'A LITTLE BIRTHDAY QUEST',
      palette:null
    },
    anniversary: {
      label:'Anniversary', icon:'💞', previewKicker:'A LITTLE ANNIVERSARY WISH FOR', cardTopline:'HAPPY ANNIVERSARY', coverLabel:'A LITTLE LOVE NOTE FOR', cardFooter:'STILL BLOOMING, STILL TOGETHER', momentKicker:'A LITTLE THOUGHT FOR THE TWO OF YOU', momentSymbol:'♡',
      heroStart:'A love that keeps ', heroEm:'blooming.', heroDescription:'A little celebration of the moments you have shared, the memories you have made, and all the beautiful chapters still ahead.', heroButton:'Open your anniversary letter', heroExplore:'Explore the garden together',
      sideStart:'Some stories', sideEm:'only grow sweeter.', sideText:'Open the letter and discover a few words for a love that keeps growing through every season.', instruction:'A little note for your favourite person.',
      finaleStart:'Here is to all the days', finaleEm:'still to come.', finaleDescription:'More laughter, more memories, and more ordinary moments made extraordinary together.',
      quote:'Every year with you adds another beautiful page to our favourite story. Here is to all the chapters still to come.',
      quotes:['Every year with you adds another beautiful page to our favourite story. Here is to all the chapters still to come.','The best part of every chapter is getting to write it together. Happy anniversary to you both.','Some things only grow more beautiful with time. May your love keep blooming in all the little moments.','Still choosing each other, in all the big moments and all the quiet ones. Happy anniversary.'],
      gameKicker:'A LITTLE ANNIVERSARY ADVENTURE', palette:{forest:'#4a2637',deep:'#24121b',soft:'#704254',leaf:'#8da17c',accent:'#c96d86',bright:'#f0a6b8',dark:'#8f3f59',cream:'#fff0f3',paper:'#fffafd',ink:'#432634',muted:'#92717c',line:'rgba(120,56,79,.16)',glow:'rgba(231,139,165,.25)'}
    },
    wedding: {
      label:'Wedding', icon:'💍', previewKicker:'A WEDDING WISH FOR', cardTopline:'WITH LOVE & BEST WISHES', coverLabel:'A WISH FOR YOUR NEW CHAPTER', cardFooter:'MAY YOUR LOVE ALWAYS BLOOM', momentKicker:'A WISH FOR YOUR JOURNEY', momentSymbol:'♡',
      heroStart:'Two hearts, one ', heroEm:'beautiful story.', heroDescription:'A little celebration of a beautiful beginning and the life, laughter and memories waiting to unfold together.', heroButton:'Open your wedding wish', heroExplore:'Wander through the garden',
      sideStart:'A new chapter', sideEm:'begins today.', sideText:'Open this little letter and discover a wish for a lifetime of kindness, laughter and love.', instruction:'A wish for your journey together.',
      finaleStart:'May your days be', finaleEm:'beautifully intertwined.', finaleDescription:'Wishing you a home full of warmth, a life full of laughter and a love that keeps growing.',
      quote:'May your life together be filled with gentle days, loud laughter and a love that keeps finding new ways to bloom.',
      quotes:['May your life together be filled with gentle days, loud laughter and a love that keeps finding new ways to bloom.','Wishing you a lifetime of choosing each other, celebrating together and finding joy in the little things.'],
      gameKicker:'A LITTLE WEDDING ADVENTURE', palette:{forest:'#344638',deep:'#17251d',soft:'#647b62',leaf:'#91a77d',accent:'#c4a66c',bright:'#ead7a5',dark:'#8c7040',cream:'#fbf7eb',paper:'#fffdf6',ink:'#2c3b30',muted:'#828777',line:'rgba(110,104,70,.16)',glow:'rgba(231,211,157,.23)'}
    },
    engagement: {
      label:'Engagement', icon:'💗', previewKicker:'AN ENGAGEMENT WISH FOR', cardTopline:'CHEERS TO YOUR ENGAGEMENT', coverLabel:'A LITTLE PROMISE FOR', cardFooter:'THE BEGINNING OF FOREVER', momentKicker:'A LITTLE PROMISE', momentSymbol:'♡',
      heroStart:'A beautiful yes, ', heroEm:'a thousand tomorrows.', heroDescription:'Celebrate the promise, the excitement and all the lovely adventures waiting just around the corner.', heroButton:'Open your engagement wish', heroExplore:'Explore the garden',
      sideStart:'The sweetest', sideEm:'chapter begins.', sideText:'A little letter to celebrate a beautiful promise and every tomorrow it brings.', instruction:'A little wish for your next chapter.',
      finaleStart:'Here is to the promise', finaleEm:'and every tomorrow.', finaleDescription:'May this new chapter bring endless joy, patience, laughter and beautiful memories.',
      quote:'May the promise you made today become a lifetime of little moments you will always treasure.', quotes:['May the promise you made today become a lifetime of little moments you will always treasure.','Here is to your beautiful yes, the happy tears, and all the tomorrows you will build together.'],
      gameKicker:'A LITTLE ENGAGEMENT ADVENTURE', palette:{forest:'#4b2938',deep:'#24121d',soft:'#78485a',leaf:'#91a17c',accent:'#cf829b',bright:'#f2bdcc',dark:'#934d69',cream:'#fff1f5',paper:'#fffafd',ink:'#482b38',muted:'#927b86',line:'rgba(143,75,105,.16)',glow:'rgba(235,164,188,.24)'}
    },
    valentines: {
      label:"Valentine's Day", icon:'❤️', previewKicker:'A VALENTINE WISH FOR', cardTopline:'HAPPY VALENTINE’S DAY', coverLabel:'A LITTLE LOVE NOTE FOR', cardFooter:'SENDING YOU ALL MY LOVE', momentKicker:'A LITTLE LOVE NOTE', momentSymbol:'♥',
      heroStart:'A little more ', heroEm:'love in the world.', heroDescription:'A sweet little corner of the internet for kind words, warm feelings and someone who makes life brighter.', heroButton:'Open your love note', heroExplore:'Take a little garden walk',
      sideStart:'A note from', sideEm:'the heart.', sideText:'Open this little card and let a few thoughtful words make the day feel extra special.', instruction:'A little love note is waiting.',
      finaleStart:'May love find you', finaleEm:'in the little things.', finaleDescription:'In shared smiles, kind words, warm hugs and all the small moments that matter.',
      quote:'You make ordinary moments feel a little more magical. Sending you warmth today and always.', quotes:['You make ordinary moments feel a little more magical. Sending you warmth today and always.','Love is found in the little things: a kind word, a shared laugh and showing up for each other.','Just a reminder that you are appreciated more than words can say.'],
      gameKicker:'A LITTLE HEART-FILLED ADVENTURE', palette:{forest:'#512333',deep:'#260f19',soft:'#7d3d55',leaf:'#879a72',accent:'#d16b86',bright:'#f4a9bb',dark:'#963e5b',cream:'#fff0f3',paper:'#fffafd',ink:'#492333',muted:'#92727e',line:'rgba(155,65,95,.17)',glow:'rgba(229,126,158,.25)'}
    },
    graduation: {
      label:'Graduation', icon:'🎓', previewKicker:'A GRADUATION WISH FOR', cardTopline:'CONGRATULATIONS, GRADUATE', coverLabel:'A BIG WISH FOR', cardFooter:'THE FUTURE IS YOURS', momentKicker:'A REMINDER OF HOW FAR YOU HAVE COME', momentSymbol:'✦',
      heroStart:'Look how far ', heroEm:'you have bloomed.', heroDescription:'A little celebration of hard work, brave steps and a milestone that deserves to be remembered.', heroButton:'Open your congratulations', heroExplore:'Explore the next chapter',
      sideStart:'You worked for', sideEm:'this moment.', sideText:'Open your note and take a moment to celebrate everything it took to get here.', instruction:'Your next chapter is waiting.',
      finaleStart:'May the road ahead', finaleEm:'open beautifully.', finaleDescription:'More opportunities, more discoveries and every reason to be proud of how far you have come.',
      quote:'You turned dedication into achievement. May this be the first of many doors that open for you.', quotes:['You turned dedication into achievement. May this be the first of many doors that open for you.','This milestone is proof of your effort, courage and persistence. The next chapter is yours to write.'],
      gameKicker:'A LITTLE CELEBRATION ADVENTURE', palette:{forest:'#243b58',deep:'#111f34',soft:'#3f6288',leaf:'#8ca47d',accent:'#c5a15b',bright:'#efd28c',dark:'#89672f',cream:'#f1f5fb',paper:'#fbfdff',ink:'#24364c',muted:'#718198',line:'rgba(68,103,145,.16)',glow:'rgba(151,185,224,.22)'}
    },
    friendship: {
      label:'Friendship Day', icon:'🫶', previewKicker:'A FRIENDSHIP DAY WISH FOR', cardTopline:'HAPPY FRIENDSHIP DAY', coverLabel:'A LITTLE NOTE FOR', cardFooter:'LUCKY TO HAVE YOU', momentKicker:'A LITTLE FRIENDSHIP REMINDER', momentSymbol:'✿',
      heroStart:'Good friends make ', heroEm:'life bloom.', heroDescription:'A little celebration of inside jokes, shared adventures and the kind of friendship that makes ordinary days brighter.', heroButton:'Open your friendship note', heroExplore:'Take a little adventure',
      sideStart:'Some people', sideEm:'make life brighter.', sideText:'Open this little note for a friend who makes the everyday feel a little more wonderful.', instruction:'A little note for a wonderful friend.',
      finaleStart:'Here is to more', finaleEm:'stories together.', finaleDescription:'More laughs, spontaneous plans, unforgettable memories and always being there for each other.',
      quote:'Life is brighter with a friend like you in it. Thanks for making so many ordinary days feel special.', quotes:['Life is brighter with a friend like you in it. Thanks for making so many ordinary days feel special.','Good friends make the best memories and the hardest days a little easier. So glad our paths crossed.'],
      gameKicker:'A LITTLE FRIENDSHIP ADVENTURE', palette:{forest:'#344b3c',deep:'#17271e',soft:'#587b61',leaf:'#91aa78',accent:'#d5a44c',bright:'#f1d18a',dark:'#9a6c2d',cream:'#fff8e8',paper:'#fffef8',ink:'#304331',muted:'#7d8976',line:'rgba(116,130,74,.16)',glow:'rgba(241,205,122,.22)'}
    },
    'mothers-day': {
      label:"Mother's Day", icon:'🌷', previewKicker:'A MOTHER’S DAY WISH FOR', cardTopline:'HAPPY MOTHER’S DAY', coverLabel:'WITH LOVE, FOR YOU', cardFooter:'THANK YOU FOR YOUR LOVE', momentKicker:'A LITTLE NOTE OF GRATITUDE', momentSymbol:'♡',
      heroStart:'For all the love ', heroEm:'you give.', heroDescription:'A thoughtful little celebration for someone whose care, strength and kindness make the world feel warmer.', heroButton:'Open your thank-you note', heroExplore:'Explore the garden',
      sideStart:'A little thank you', sideEm:'from the heart.', sideText:'Open this note to celebrate the care, patience and countless little things that mean so much.', instruction:'A little reminder of how loved you are.',
      finaleStart:'May you receive', finaleEm:'the kindness you give.', finaleDescription:'Wishing you gentle moments, joyful surprises and all the appreciation you deserve.',
      quote:'Thank you for the quiet ways you care, the strength you share and the love that makes everything feel possible.', quotes:['Thank you for the quiet ways you care, the strength you share and the love that makes everything feel possible.','Your kindness has a way of making every place feel like home. Sending you love and gratitude today.'],
      gameKicker:'A LITTLE FLOWER GARDEN ADVENTURE', palette:{forest:'#4b3544',deep:'#241925',soft:'#73546b',leaf:'#91a47d',accent:'#c88ca6',bright:'#f0c3d4',dark:'#925c77',cream:'#fff2f6',paper:'#fffafd',ink:'#443241',muted:'#8d7a87',line:'rgba(139,91,119,.16)',glow:'rgba(231,177,201,.24)'}
    },
    'fathers-day': {
      label:"Father's Day", icon:'💙', previewKicker:'A FATHER’S DAY WISH FOR', cardTopline:'HAPPY FATHER’S DAY', coverLabel:'A LITTLE NOTE FOR YOU', cardFooter:'WITH APPRECIATION, ALWAYS', momentKicker:'A LITTLE NOTE OF APPRECIATION', momentSymbol:'✦',
      heroStart:'For the steady ', heroEm:'kindness you give.', heroDescription:'A thoughtful celebration of guidance, patience, humour and all the ways you make a difference.', heroButton:'Open your appreciation note', heroExplore:'Explore the garden',
      sideStart:'A few words', sideEm:'worth saying.', sideText:'Open this card for a note of appreciation for all the big and small things that matter.', instruction:'A little appreciation is waiting.',
      finaleStart:'Wishing you days', finaleEm:'as good as you make ours.', finaleDescription:'More peaceful moments, good health, laughter and time for all the things you enjoy.',
      quote:'Thank you for the lessons, the laughs and the support that stays with us long after the moment has passed.', quotes:['Thank you for the lessons, the laughs and the support that stays with us long after the moment has passed.','Your steady support and quiet wisdom mean more than words can say. Wishing you a wonderful day.'],
      gameKicker:'A LITTLE FLOWER GARDEN ADVENTURE', palette:{forest:'#263d50',deep:'#142433',soft:'#45677d',leaf:'#91a47e',accent:'#719bb8',bright:'#b9d8e9',dark:'#416a88',cream:'#eff6fa',paper:'#fbfdff',ink:'#263b4a',muted:'#738795',line:'rgba(73,117,148,.16)',glow:'rgba(151,198,224,.23)'}
    },
    'new-baby': {
      label:'New Baby', icon:'🍼', previewKicker:'A LITTLE WELCOME FOR', cardTopline:'WELCOME, LITTLE ONE', coverLabel:'A LITTLE WELCOME FOR', cardFooter:'A NEW LITTLE LOVE HAS BLOOMED', momentKicker:'A WISH FOR YOUR GROWING FAMILY', momentSymbol:'♡',
      heroStart:'A tiny new ', heroEm:'wonder blooms.', heroDescription:'A soft little celebration for a brand-new arrival and the love that has already made the world brighter.', heroButton:'Open your welcome note', heroExplore:'Explore a gentle garden',
      sideStart:'A little one', sideEm:'to love so much.', sideText:'Open this note to celebrate a new arrival and the beautiful memories just beginning.', instruction:'A warm welcome is waiting.',
      finaleStart:'May this little life', finaleEm:'be surrounded by love.', finaleDescription:'Wishing your family gentle days, joyful discoveries and countless precious moments.',
      quote:'A tiny new person, a whole universe of possibility. Wishing your family endless love and tender moments.', quotes:['A tiny new person, a whole universe of possibility. Wishing your family endless love and tender moments.','May your home be filled with little giggles, soft cuddles and a lifetime of beautiful firsts.'],
      gameKicker:'A LITTLE GARDEN OF WONDERS', palette:{forest:'#38514a',deep:'#1c2b28',soft:'#68867b',leaf:'#9cb18b',accent:'#d6a7a6',bright:'#f0d0cc',dark:'#9d7475',cream:'#f4f8ef',paper:'#fffefa',ink:'#34463f',muted:'#829188',line:'rgba(113,145,128,.16)',glow:'rgba(224,190,183,.23)'}
    },
    congratulations: {
      label:'Congratulations', icon:'🎉', previewKicker:'A BIG CONGRATULATIONS TO', cardTopline:'CONGRATULATIONS!', coverLabel:'A LITTLE CELEBRATION FOR', cardFooter:'YOU DID SOMETHING WONDERFUL', momentKicker:'A MOMENT WORTH CELEBRATING', momentSymbol:'✦',
      heroStart:'Look at you ', heroEm:'making things happen.', heroDescription:'A little celebration of your hard work, brave ideas and a moment worth being proud of.', heroButton:'Open your congratulations', heroExplore:'Explore the celebration garden',
      sideStart:'Take a moment', sideEm:'to celebrate.', sideText:'Open your note and give this achievement the appreciation it deserves.', instruction:'A little celebration is waiting.',
      finaleStart:'May this be one of', finaleEm:'many wonderful wins.', finaleDescription:'Keep believing in your ideas and making room for the good things ahead.',
      quote:'You worked for this moment. Take it in, be proud, and let it remind you what you are capable of.', quotes:['You worked for this moment. Take it in, be proud, and let it remind you what you are capable of.','A wonderful achievement deserves a wonderful celebration. Here is to what you will do next.'],
      gameKicker:'A LITTLE CELEBRATION ADVENTURE', palette:{forest:'#29493d',deep:'#12291f',soft:'#4f8069',leaf:'#91ad7d',accent:'#d5ad55',bright:'#f2d88e',dark:'#98712e',cream:'#f3f8ee',paper:'#fffefa',ink:'#2e4639',muted:'#7c8b7d',line:'rgba(89,133,104,.16)',glow:'rgba(224,199,126,.23)'}
    },
    'thank-you': {
      label:'Thank You', icon:'💌', previewKicker:'A HEARTFELT THANK YOU TO', cardTopline:'THANK YOU SO MUCH', coverLabel:'WITH GRATITUDE, FOR', cardFooter:'KINDNESS NEVER GOES UNNOTICED', momentKicker:'A LITTLE NOTE OF THANKS', momentSymbol:'♡',
      heroStart:'A little note, ', heroEm:'a lot of gratitude.', heroDescription:'A thoughtful space to say thank you for the kindness, care or little thing that meant a great deal.', heroButton:'Open your thank-you note', heroExplore:'Take a quiet garden walk',
      sideStart:'Some things', sideEm:'deserve a thank you.', sideText:'Open this note to share a little gratitude and let someone know their kindness mattered.', instruction:'A little thank you is waiting.',
      finaleStart:'May kindness find', finaleEm:'its way back to you.', finaleDescription:'Wishing you the same warmth and generosity you bring to the people around you.',
      quote:'Your kindness made a difference. Thank you for showing up, thinking of others and making things better.', quotes:['Your kindness made a difference. Thank you for showing up, thinking of others and making things better.','Some gestures stay in the heart long after the moment. Thank you for yours.'],
      gameKicker:'A LITTLE GARDEN ADVENTURE', palette:{forest:'#3d4939',deep:'#1c261b',soft:'#66775a',leaf:'#91a579',accent:'#c4a66d',bright:'#ead6a2',dark:'#8e7444',cream:'#faf6e9',paper:'#fffef9',ink:'#3b4333',muted:'#858675',line:'rgba(120,113,75,.16)',glow:'rgba(222,203,151,.22)'}
    },
    eid: {
      label:'Eid Mubarak', icon:'🌙', previewKicker:'AN EID WISH FOR', cardTopline:'EID MUBARAK', coverLabel:'EID GREETINGS FOR', cardFooter:'PEACE, JOY & BLESSINGS', momentKicker:'A WISH FOR A BEAUTIFUL EID', momentSymbol:'☾',
      heroStart:'A season of ', heroEm:'peace and joy.', heroDescription:'A warm little celebration of togetherness, gratitude and the blessings that make this day special.', heroButton:'Open your Eid greeting', heroExplore:'Explore the garden',
      sideStart:'Sending you', sideEm:'warm Eid wishes.', sideText:'Open this greeting and share a little message of peace, joy and togetherness.', instruction:'A warm greeting is waiting.',
      finaleStart:'May your days be', finaleEm:'filled with blessings.', finaleDescription:'Wishing you and your loved ones peace, good health and happiness today and always.',
      quote:'May this special day bring peace to your heart, warmth to your home and joy to everyone you hold dear.', quotes:['May this special day bring peace to your heart, warmth to your home and joy to everyone you hold dear.','Wishing you a beautiful Eid filled with gratitude, togetherness and countless blessings.'],
      gameKicker:'A LITTLE FESTIVE GARDEN ADVENTURE', palette:{forest:'#1e493d',deep:'#0d2b24',soft:'#34705d',leaf:'#91a878',accent:'#c7a34e',bright:'#f0d78a',dark:'#8b6b2e',cream:'#f5f5e8',paper:'#fffdf4',ink:'#203e34',muted:'#788b7d',line:'rgba(89,133,104,.16)',glow:'rgba(227,199,118,.23)'}
    },
    'new-year': {
      label:'New Year', icon:'✨', previewKicker:'A NEW YEAR WISH FOR', cardTopline:'HAPPY NEW YEAR', coverLabel:'A FRESH START FOR', cardFooter:'HERE IS TO NEW BEGINNINGS', momentKicker:'A LITTLE WISH FOR THE YEAR AHEAD', momentSymbol:'✦',
      heroStart:'A fresh page, ', heroEm:'a thousand possibilities.', heroDescription:'A little celebration of new beginnings, fresh hopes and all the good things waiting to unfold.', heroButton:'Open your New Year wish', heroExplore:'Explore what is ahead',
      sideStart:'Here is to', sideEm:'a fresh beginning.', sideText:'Open this note and welcome the year ahead with hope, kindness and a little sparkle.', instruction:'A fresh wish is waiting.',
      finaleStart:'May the year ahead', finaleEm:'be kind to you.', finaleDescription:'More joy, new discoveries, meaningful moments and reasons to celebrate.',
      quote:'May the year ahead bring fresh chances, kind people, brave beginnings and many moments worth remembering.', quotes:['May the year ahead bring fresh chances, kind people, brave beginnings and many moments worth remembering.','Here is to new beginnings, small wins, big dreams and making time for what matters most.'],
      gameKicker:'A LITTLE NEW YEAR ADVENTURE', palette:{forest:'#26364e',deep:'#111d31',soft:'#425b7d',leaf:'#879d83',accent:'#c7a35e',bright:'#f2d995',dark:'#8b6b36',cream:'#f2f4fa',paper:'#fffefa',ink:'#27364b',muted:'#7b8797',line:'rgba(83,111,153,.16)',glow:'rgba(190,190,225,.23)'}
    },
    'just-because': {
      label:'Just Because', icon:'🌼', previewKicker:'A LITTLE SURPRISE FOR', cardTopline:'JUST A LITTLE SOMETHING', coverLabel:'A SURPRISE FOR YOU', cardFooter:'NO REASON NEEDED TO CELEBRATE', momentKicker:'JUST A LITTLE REMINDER', momentSymbol:'✿',
      heroStart:'No occasion needed, ', heroEm:'just a little joy.', heroDescription:'A small unexpected reminder that someone is thinking of you and wanted to make your day brighter.', heroButton:'Open your little surprise', heroExplore:'Take a little garden walk',
      sideStart:'Just because', sideEm:'you deserve a smile.', sideText:'Open this little surprise. No big occasion, no special reason — just a thoughtful note for you.', instruction:'A little surprise is waiting.',
      finaleStart:'May you find', finaleEm:'joy in the ordinary.', finaleDescription:'A little kindness, a little sunshine and a reminder that you matter.',
      quote:'No special date, no big occasion. Just a little reminder that you are appreciated.', quotes:['No special date, no big occasion. Just a little reminder that you are appreciated.','Some days deserve a little extra kindness simply because they are yours.'],
      gameKicker:'A LITTLE JUST-BECAUSE ADVENTURE', palette:null
    }
  };
  const PALETTES = {
    auto: { label:'Occasion default', description:'Use the occasion’s designed colours, complemented by the selected flower.', palette:null },
    'royal-garden': { label:'Golden & Royal Red', description:'A regal mix of antique gold, royal red and warm ivory.', palette:{ forest:'#542332', deep:'#28121b', soft:'#7a3d4c', leaf:'#8b9566', accent:'#bd8d38', bright:'#edc76e', dark:'#8f233d', cream:'#fff4df', paper:'#fffaf0', ink:'#402731', muted:'#88746f', line:'rgba(143,35,61,.17)', glow:'rgba(224,176,79,.23)' } },
    'emerald-noir': { label:'Black & Emerald', description:'Deep near-black greens with fresh emerald highlights.', palette:{ forest:'#12392d', deep:'#071710', soft:'#1d5a43', leaf:'#78a783', accent:'#83bd91', bright:'#c7e2c5', dark:'#397a58', cream:'#edf4ed', paper:'#fbfff9', ink:'#1a3428', muted:'#708276', line:'rgba(34,85,61,.18)', glow:'rgba(105,190,139,.2)' } },
    'blush-champagne': { label:'Blush & Champagne', description:'Soft rose, champagne and warm cream.', palette:{ forest:'#543447', deep:'#271a23', soft:'#81576a', leaf:'#9ba47d', accent:'#c18a72', bright:'#f1d4b7', dark:'#9a5c6b', cream:'#fff3ef', paper:'#fffaf7', ink:'#49323b', muted:'#927e7c', line:'rgba(154,92,107,.17)', glow:'rgba(225,169,174,.23)' } },
    'midnight-lavender': { label:'Midnight & Lavender', description:'A dramatic midnight base with soft violet light.', palette:{ forest:'#302747', deep:'#17152d', soft:'#51436e', leaf:'#9290ad', accent:'#a995d7', bright:'#e0d3ff', dark:'#7966aa', cream:'#f5f1ff', paper:'#fcfaff', ink:'#302942', muted:'#827a96', line:'rgba(121,102,170,.18)', glow:'rgba(169,149,215,.24)' } },
    'ocean-silver': { label:'Ocean & Silver', description:'Deep ocean blue, sea-glass teal and silver.', palette:{ forest:'#18384b', deep:'#0b1d2b', soft:'#2c6070', leaf:'#7ea79d', accent:'#82b6c0', bright:'#d5e7e9', dark:'#4e8492', cream:'#eff6f7', paper:'#fcffff', ink:'#263d49', muted:'#71858c', line:'rgba(78,132,146,.18)', glow:'rgba(130,182,192,.23)' } },
    'terracotta-olive': { label:'Terracotta & Olive', description:'Earthy clay, muted olive and sun-warmed parchment.', palette:{ forest:'#593b30', deep:'#2a211b', soft:'#80604b', leaf:'#8d9561', accent:'#b66c4c', bright:'#e6bd91', dark:'#965039', cream:'#f7efe2', paper:'#fffaf0', ink:'#46372d', muted:'#897c6b', line:'rgba(150,80,57,.17)', glow:'rgba(199,139,91,.22)' } }
  };
  const FONT_PRESETS = {
    editorial: { label:'Editorial', serif:'"Playfair Display", Georgia, serif', sans:'"Manrope", system-ui, sans-serif', script:'"Cormorant Garamond", Georgia, serif' },
    romantic: { label:'Romantic', serif:'"Cormorant Garamond", Georgia, serif', sans:'"Manrope", system-ui, sans-serif', script:'"Pacifico", cursive' },
    modern: { label:'Modern', serif:'"Manrope", system-ui, sans-serif', sans:'"Manrope", system-ui, sans-serif', script:'"Cormorant Garamond", Georgia, serif' },
    classic: { label:'Classic', serif:'"Cormorant Garamond", Georgia, serif', sans:'"Cormorant Garamond", Georgia, serif', script:'"Cormorant Garamond", Georgia, serif' },
    playful: { label:'Playful', serif:'"Pacifico", cursive', sans:'"Manrope", system-ui, sans-serif', script:'"Pacifico", cursive' }
  };
  const DEFAULT = { v:3, to:'', from:'', message:'', flower:'sunflower', occasion:'birthday', customOccasion:'', palette:'auto', font:'editorial' };
  const MUSIC = ['occasion', 'hearth', 'musicbox', 'guitar', 'lullaby'];
  const flowerName = (id) => FLOWERS[id] ? FLOWERS[id].name : FLOWERS.sunflower.name;
  const occasionName = (id) => OCCASIONS[id] ? OCCASIONS[id].label : 'Special Day';
  const CUSTOM_OCCASION = {
    label:'Special Day', icon:'✦', previewKicker:'A SPECIAL-DAY WISH FOR', cardTopline:'A LITTLE CELEBRATION', coverLabel:'A SPECIAL NOTE FOR', cardFooter:'A MOMENT WORTH CELEBRATING', momentKicker:'A LITTLE THOUGHT FOR YOU', momentSymbol:'✦',
    heroStart:'A moment worth ', heroEm:'celebrating.', heroDescription:'A little personalized experience for a day that means something special to you.', heroButton:'Open your special-day card', heroExplore:'Explore the flower garden',
    sideStart:'A little moment', sideEm:'made just for you.', sideText:'Open this note and enjoy a few thoughtful words for a day worth celebrating.', instruction:'A special little note is waiting.',
    finaleStart:'May this moment', finaleEm:'stay with you.', finaleDescription:'Wishing you warmth, happiness and many more moments worth celebrating.',
    quote:'Some moments deserve to be celebrated simply because they matter. Sending you warmth and happiness today.', quotes:['Some moments deserve to be celebrated simply because they matter. Sending you warmth and happiness today.'],
    gameKicker:'A LITTLE FLOWER GARDEN ADVENTURE', palette:null
  };

  function getOccasionInfo(wish) {
    if (wish.occasion === 'custom') {
      const name = String(wish.customOccasion || 'Special Day').trim() || 'Special Day';
      return { ...CUSTOM_OCCASION, label:name, previewKicker:`A ${name.toUpperCase()} WISH FOR`, cardTopline:`CELEBRATING ${name.toUpperCase()}`, coverLabel:`A LITTLE NOTE FOR`, cardFooter:`A MOMENT TO REMEMBER`, momentKicker:`A LITTLE ${name.toUpperCase()} THOUGHT` };
    }
    return OCCASIONS[wish.occasion] || OCCASIONS.birthday;
  }

  function safeWish(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const flower = Object.prototype.hasOwnProperty.call(FLOWERS, raw.flower) ? raw.flower : 'sunflower';
    const occasion = Object.prototype.hasOwnProperty.call(OCCASIONS, raw.occasion) || raw.occasion === 'custom' ? raw.occasion : 'birthday';
    const customOccasion = occasion === 'custom' ? String(raw.customOccasion || '').trim().replace(/\s+/g, ' ').slice(0, 45) : '';
    const to = String(raw.to || '').trim().slice(0, 60);
    const from = String(raw.from || '').trim().slice(0, 60);
    const message = String(raw.message || '').trim().slice(0, 900);
    const palette = Object.prototype.hasOwnProperty.call(PALETTES, raw.palette) ? raw.palette : 'auto';
    const font = Object.prototype.hasOwnProperty.call(FONT_PRESETS, raw.font) ? raw.font : 'editorial';
    if (!to || !from || !message || (occasion === 'custom' && !customOccasion)) return null;
    const wish = { v:3, to, from, message, flower, occasion, customOccasion, palette, font };
    // Only saved when changed, so older links keep opening with the occasion tune.
    if (MUSIC.includes(raw.music) && raw.music !== 'occasion') wish.music = raw.music;
    // Optional YouTube song: an 11-character video ID and a start time in seconds.
    if (typeof raw.yt === 'string' && /^[A-Za-z0-9_-]{11}$/.test(raw.yt)) {
      wish.yt = raw.yt;
      const start = Math.floor(Number(raw.ytStart) || 0);
      if (start > 0) wish.ytStart = Math.min(start, 36000);
    }
    return wish;
  }

  function encodeWish(wish) {
    const bytes = new TextEncoder().encode(JSON.stringify(wish));
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function decodeWish(token) {
    try {
      const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
      return safeWish(JSON.parse(new TextDecoder().decode(bytes)));
    } catch (_) { return null; }
  }

  function readWishFromLocation() {
    const match = location.hash.match(/^#wish=([A-Za-z0-9_-]+)$/);
    return match ? decodeWish(match[1]) : null;
  }

  function shareUrl(wish) {
    const url = new URL(location.href);
    url.hash = `wish=${encodeWish(wish)}`;
    return url.href;
  }

  function applyVars(target, theme, occasionInfo = null, paletteInfo = null, fontInfo = null) {
    // Occasion provides its own base look; a visitor-selected palette deliberately wins over it.
    const palette = { ...theme, ...(occasionInfo?.palette || {}), ...(paletteInfo?.palette || {}) };
    const vars = {
      '--forest':palette.forest, '--forest-deep':palette.deep, '--forest-soft':palette.soft,
      '--leaf':palette.leaf, '--gold':palette.accent, '--gold-bright':palette.bright,
      '--cream':palette.cream, '--paper':palette.paper, '--ink':palette.ink,
      '--muted':palette.muted, '--line':palette.line, '--theme-glow':palette.glow,
      '--theme-accent-dark':palette.dark, '--flower-petal-1':theme.petal1,
      '--flower-petal-2':theme.petal2, '--flower-petal-3':theme.petal3,
      '--flower-center':theme.center
    };
    if (fontInfo) {
      vars['--serif'] = fontInfo.serif;
      vars['--sans'] = fontInfo.sans;
      vars['--script'] = fontInfo.script;
    }
    Object.entries(vars).forEach(([key, value]) => { if (value) target.style.setProperty(key, value); });
  }

  const flowerArt = (key, options) => (window.BloomFlowers ? window.BloomFlowers.svg(key, options) : '');
  const flowerIcon = (key) => `<span class="flower-icon" aria-hidden="true">${flowerArt(key)}</span>`;

  function updateFlowerArtwork(key, theme) {
    const lower = theme.name.toLowerCase();
    const heroFlower = $('.art-sunflower');
    const coverFlower = $('.cover-flower');
    if (heroFlower) heroFlower.innerHTML = flowerArt(key, { label:`${theme.name} flower` });
    if (coverFlower) coverFlower.innerHTML = flowerArt(key);
    const iconTargets = ['.brand-flower', '.cake-flower', '.finale-mark', '.letter-topline span:last-child', '.mini-letter i', '.preview-flower', '.result-flower', '.game-brand > span'];
    iconTargets.forEach(selector => $$(selector).forEach(el => { el.innerHTML = flowerIcon(key); }));
    const runnerHead = $('.runner-petals');
    if (runnerHead) { runnerHead.innerHTML = flowerArt(key, { stem:false }); runnerHead.parentElement.dataset.flower = key; }
    const previewHud = $('.preview-hud span');
    if (previewHud) previewHud.innerHTML = `${flowerIcon(key)} 08 SEEDS`;
    setPlainText('.note-top', '');
    const note = $('.note-top');
    if (note) note.innerHTML = `<span>01</span> ${lower}`;
    const heroArt = $('.hero-art');
    if (heroArt) heroArt.setAttribute('aria-label', `Illustration of a ${lower}`);
    const gameName = $('.game-brand strong');
    if (gameName) gameName.textContent = `${theme.name.toUpperCase()} WORLD RUN`;
    setPlainText('#gamePause .overlay-kicker + h2 + p', `The ${lower} field will wait right here. Catch your breath, then jump back in.`);
  }

  function setPlainText(selector, value) {
    const el = $(selector);
    if (el) el.textContent = value;
  }

  function setHeadingParts(selector, first, emphasis) {
    const el = $(selector);
    if (!el) return;
    const em = $('em', el);
    if (!em) { el.textContent = `${first}${emphasis}`; return; }
    const textNode = Array.from(el.childNodes).find(node => node.nodeType === Node.TEXT_NODE);
    if (textNode) textNode.textContent = first;
    else el.insertBefore(document.createTextNode(first), em);
    em.textContent = emphasis;
  }

  function setTextBeforeSpan(selector, value) {
    const el = $(selector);
    if (!el) return;
    const span = $('span', el);
    if (span) {
      Array.from(el.childNodes).filter(node => node.nodeType === Node.TEXT_NODE).forEach(node => node.remove());
      el.insertBefore(document.createTextNode(`${value} `), span);
    } else el.textContent = value;
  }

  function setButtonLabel(selector, value) {
    const el = $(selector);
    if (!el) return;
    const arrow = $('span', el);
    el.textContent = `${value} `;
    if (arrow) el.appendChild(arrow);
  }

  function applyPersonalization(wish) {
    const theme = FLOWERS[wish.flower] || FLOWERS.sunflower;
    const occasion = getOccasionInfo(wish);
    const paletteInfo = PALETTES[wish.palette] || PALETTES.auto;
    const fontInfo = FONT_PRESETS[wish.font] || FONT_PRESETS.editorial;
    const isBirthday = wish.occasion === 'birthday';
    window.BloomWishConfig = { ...wish, theme, paletteInfo, fontInfo, flowerName:theme.name, occasionInfo:occasion, occasionLabel:occasion.label };
    document.documentElement.dataset.flower = wish.flower;
    document.documentElement.dataset.occasion = wish.occasion || 'birthday';
    document.documentElement.dataset.palette = wish.palette || 'auto';
    document.documentElement.dataset.font = wish.font || 'editorial';
    applyVars(document.documentElement, theme, occasion, paletteInfo, fontInfo);
    const themeColorMeta = $('meta[name="theme-color"]');
    if (themeColorMeta) themeColorMeta.content = (paletteInfo.palette || occasion.palette || theme).deep;
    document.body.classList.remove('builder-view');
    document.body.classList.add('wish-view');
    document.title = `${wish.to} — ${occasion.label} in Bloom | BloomWish`;
    const description = $('meta[name="description"]');
    if (description) description.content = `A personal ${occasion.label.toLowerCase()} experience for ${wish.to}, with ${theme.name.toLowerCase()} flowers.`;

    setPlainText('.brand span:last-child', 'BLOOMWISH');
    const brand = $('.site-header .brand');
    if (brand) brand.setAttribute('aria-label', 'BloomWish home');
    const eyebrow = $('.hero-copy .eyebrow');
    if (eyebrow) {
      const line = $('.eyebrow-line', eyebrow);
      eyebrow.textContent = '';
      if (line) eyebrow.appendChild(line);
      eyebrow.appendChild(document.createTextNode(` A LITTLE EXPERIENCE, MADE FOR ${wish.to.toUpperCase()}`));
    }
    setHeadingParts('#heroTitle', occasion.heroStart, occasion.heroEm);
    setPlainText('.hero-description', occasion.heroDescription.replaceAll('{to}', wish.to));
    setButtonLabel('.hero-actions .button-gold', occasion.heroButton);
    setButtonLabel('#heroPlay', occasion.heroExplore.replace('sunflower', theme.name.toLowerCase()));
    const signoff = $('.hero-signoff');
    if (signoff) {
      const dot = $('.signoff-dot', signoff);
      signoff.textContent = '';
      if (dot) signoff.appendChild(dot);
      signoff.appendChild(document.createTextNode(` Made with love, ${wish.from}`));
    }
    setPlainText('.mini-letter span', `FOR ${wish.to.toUpperCase()}`);
    setPlainText('.letter-greeting', `Dear ${wish.to},`);
    const letterMessages = $$('.letter-message');
    if (letterMessages[0]) { letterMessages[0].textContent = wish.message; letterMessages[0].style.whiteSpace = 'pre-wrap'; }
    if (letterMessages[1]) letterMessages[1].hidden = true;
    setPlainText('.letter-signature', `With love, ${wish.from}`);
    setPlainText('.cover-name', wish.to);
    setPlainText('.cover-label', occasion.coverLabel);
    setPlainText('.letter-topline span:first-child', occasion.cardTopline);
    setTextBeforeSpan('.letter-footer', occasion.cardFooter);
    setTextBeforeSpan('.section-heading .section-kicker', `CHAPTER 02 / ${occasion.label.toUpperCase()} NOTE`);
    setTextBeforeSpan('.side-number', '02');
    setPlainText('.side-number span', `— THE ${occasion.label.toUpperCase()} NOTE`);
    setHeadingParts('.card-side-copy h3', occasion.sideStart, occasion.sideEm);
    setPlainText('.card-side-copy > p', occasion.sideText);
    setPlainText('.card-instruction span:last-child', occasion.instruction);
    setPlainText('.card-shadow-note', `A LITTLE ${occasion.label.toUpperCase()} NOTE, MADE WITH CARE`);
    setPlainText('#occasionMomentSymbol', occasion.momentSymbol || occasion.icon || '✦');
    setPlainText('#occasionMomentKicker', occasion.momentKicker);
    setPlainText('#occasionMomentQuote', occasion.quotes?.[0] || occasion.quote);
    const cakeArea = $('#cakeArea');
    const candleTip = $('#candleTip');
    const moment = $('#occasionMoment');
    if (cakeArea) cakeArea.hidden = !isBirthday;
    if (candleTip) candleTip.hidden = !isBirthday;
    if (moment) moment.hidden = isBirthday;
    const candleInstruction = $('.card-instruction');
    if (candleInstruction) candleInstruction.hidden = !isBirthday;
    setTextBeforeSpan('.cover-prompt', 'OPEN YOUR LITTLE SURPRISE');
    setHeadingParts('#finaleTitle', occasion.finaleStart, occasion.finaleEm);
    setPlainText('.finale-content > p', occasion.finaleDescription);
    setPlainText('.finale-signature', `With love, ${wish.from}`);
    setPlainText('#footerCreditText', `MADE WITH CARE BY ${wish.from.toUpperCase()}`);
    setPlainText('.adventure-copy > p', `Explore a bright, living flower world inspired by ${theme.name.toLowerCase()}. Enjoy the journey, discover little surprises and celebrate this ${occasion.label.toLowerCase()} with ${wish.to}.`);
    setTextBeforeSpan('.adventure-number', '03');
    setPlainText('.adventure-number span', `— THE ${occasion.label.toUpperCase()} ADVENTURE`);
    setPlainText('.footer-brand span:last-child', 'BLOOMWISH');
    const gameBrand = $('.game-brand small');
    if (gameBrand) gameBrand.textContent = `A ${theme.name.toUpperCase()}-INSPIRED ${occasion.label.toUpperCase()} ADVENTURE`;
    const gameIntro = $('#gameIntro p');
    if (gameIntro) gameIntro.textContent = `Guide a cheerful little ${theme.name.toLowerCase()} through a living flower field made for ${wish.to}. Explore, leap over obstacles, collect seeds and celebrate every milestone along the way.`;
    setPlainText('#gameOccasionKicker', occasion.gameKicker);
    setButtonLabel('#launchGame', `Enter the ${occasion.label.toLowerCase()} adventure`);
    setPlainText('#backToBirthday', 'Back to the celebration');
    setTextBeforeSpan('.site-footer > p', `May this ${occasion.label.toLowerCase()} bring beautiful moments.`);
    updateFlowerArtwork(wish.flower, theme);
    const paletteNote = $('.builder-preview-caption');
    if (paletteNote) paletteNote.innerHTML = '<span>✧</span> YOUR PALETTE SETS THE COLOURS; YOUR FLOWER SETS THE FLORAL ARTWORK.';
    window.dispatchEvent(new CustomEvent('bloomwish:personalized', { detail:window.BloomWishConfig }));
  }

  function applyBuilderMode(message = '') {
    const defaultOccasion = OCCASIONS.birthday;
    const paletteInfo = PALETTES[selectedPalette] || PALETTES.auto;
    const fontInfo = FONT_PRESETS[selectedFont] || FONT_PRESETS.editorial;
    window.BloomWishConfig = { ...DEFAULT, palette:selectedPalette, font:selectedFont, theme:FLOWERS.sunflower, paletteInfo, fontInfo, flowerName:FLOWERS.sunflower.name, occasionInfo:defaultOccasion, occasionLabel:defaultOccasion.label };
    document.documentElement.dataset.flower = 'sunflower';
    document.documentElement.dataset.occasion = 'birthday';
    document.documentElement.dataset.palette = selectedPalette;
    document.documentElement.dataset.font = selectedFont;
    applyVars(document.documentElement, FLOWERS.sunflower, defaultOccasion, paletteInfo, fontInfo);
    const themeColorMeta = $('meta[name="theme-color"]');
    if (themeColorMeta) themeColorMeta.content = (paletteInfo.palette || defaultOccasion.palette || FLOWERS.sunflower).deep;
    document.body.classList.remove('wish-view');
    document.body.classList.add('builder-view');
    const status = $('#builderStatus');
    if (status) status.textContent = message;
    document.title = 'BloomWish — Special Days in Bloom';
    setMusicChoice(selectedMusic, false);
    updateBuilderPreview();
    window.dispatchEvent(new CustomEvent('bloomwish:builder'));
  }

  let selectedFlower = 'sunflower';
  let selectedPalette = 'auto';
  let selectedFont = 'editorial';
  let selectedMusic = 'occasion';
  let previewingMusic = '';

  // YouTube song chosen in the builder (optional).
  let builderSong = null;
  let builderSongPlayer = null;
  function songFields() {
    return builderSong ? { yt:builderSong.id, ytStart:builderSong.start || 0 } : {};
  }
  function setBuilderSong(song) {
    const same = song && builderSong && song.id === builderSong.id && song.start === builderSong.start;
    builderSong = song;
    const preview = $('#ytFieldPreview');
    const status = $('#ytFieldStatus');
    const input = $('#wishYoutube');
    const text = input?.value.trim() || '';
    if (status) {
      status.classList.toggle('is-error', Boolean(text && !song));
      status.textContent = song ? 'This song will play first. They can still switch to the tunes above.'
        : text ? 'That does not look like a YouTube video link. Try copying it again from YouTube’s Share button.'
        : 'Their song plays first, in a small player. They can still switch to the tunes above.';
    }
    if (preview) preview.hidden = !song;
    if (same) return;
    builderSongPlayer?.destroy();
    builderSongPlayer = null;
    if (song && window.BloomYouTube && $('#ytBuilderFrame')) {
      builderSongPlayer = window.BloomYouTube.create($('#ytBuilderFrame'), song, {
        userPlay() { // stop a tune preview when they test the song
          if (previewingMusic) { setMusicChoice(selectedMusic, false); window.BirthdayAudio?.preview(''); }
        },
        error() {
          if (status) { status.classList.add('is-error'); status.textContent = 'YouTube would not load this video here. The link is still saved; if it cannot play for them, the tune above plays instead.'; }
        }
      });
    }
    updateBuilderPreview();
  }

  function setMusicChoice(key, play) {
    selectedMusic = MUSIC.includes(key) ? key : 'occasion';
    previewingMusic = play ? selectedMusic : '';
    $$('.music-choice').forEach(item => {
      const active = item.dataset.music === selectedMusic;
      item.classList.toggle('is-selected', active);
      item.setAttribute('aria-pressed', String(active));
      const icon = $('i', item);
      if (icon) icon.textContent = active && previewingMusic ? '❚❚' : '▶';
    });
  }

  function currentFormWish() {
    return {
      v:3,
      to:$('#wishTo')?.value.trim() || '',
      from:$('#wishFrom')?.value.trim() || '',
      message:$('#wishMessage')?.value.trim() || '',
      flower:selectedFlower,
      occasion:$('#wishOccasion')?.value || 'birthday',
      customOccasion:$('#customOccasion')?.value.trim() || '',
      palette:selectedPalette,
      font:selectedFont,
      music:selectedMusic,
      ...songFields()
    };
  }

  let suggestedQuoteIndex = 0;
  function updateSuggestedQuote() {
    const wish = currentFormWish();
    const occasion = getOccasionInfo(wish);
    const quotes = occasion.quotes?.length ? occasion.quotes : [occasion.quote];
    suggestedQuoteIndex = ((suggestedQuoteIndex % quotes.length) + quotes.length) % quotes.length;
    setPlainText('#suggestedQuote', quotes[suggestedQuoteIndex]);
    const useButton = $('#useSuggestedQuote');
    if (useButton) useButton.setAttribute('aria-label', `Use suggested ${occasion.label.toLowerCase()} message`);
    const nextButton = $('#nextSuggestedQuote');
    if (nextButton) nextButton.hidden = quotes.length < 2;
  }

  function updateBuilderPreview() {
    const wish = currentFormWish();
    const theme = FLOWERS[selectedFlower] || FLOWERS.sunflower;
    const occasion = getOccasionInfo(wish);
    const paletteInfo = PALETTES[selectedPalette] || PALETTES.auto;
    const fontInfo = FONT_PRESETS[selectedFont] || FONT_PRESETS.editorial;
    const card = $('#wishPreviewCard');
    if (card) {
      card.dataset.flower = selectedFlower;
      card.dataset.occasion = wish.occasion;
      card.dataset.palette = selectedPalette;
      card.dataset.font = selectedFont;
      applyVars(card, theme, occasion, paletteInfo, fontInfo);
    }
    document.documentElement.dataset.palette = selectedPalette;
    document.documentElement.dataset.font = selectedFont;
    applyVars(document.documentElement, theme, occasion, paletteInfo, fontInfo);
    const themeColorMeta = $('meta[name="theme-color"]');
    if (themeColorMeta) themeColorMeta.content = (paletteInfo.palette || occasion.palette || theme).deep;
    const previewFlower = $('#previewFlower');
    if (previewFlower) previewFlower.innerHTML = flowerArt(selectedFlower);
    setPlainText('#previewKicker', occasion.previewKicker);
    setPlainText('#previewTo', wish.to || 'Someone special');
    setPlainText('#previewMessage', wish.message || (occasion.quotes?.[0] || occasion.quote || 'Your thoughtful words will appear here.'));
    setPlainText('#previewFrom', wish.from || 'Your name');
    const customField = $('#customOccasionField');
    if (customField) customField.hidden = wish.occasion !== 'custom';
    const musicNote = $('#previewMusicNote');
    if (musicNote) {
      const musicDescriptions = {
        birthday:'A cheerful, sparkling instrumental for birthday wishes.', anniversary:'A gentle romantic melody for anniversaries.', wedding:'A graceful, celebratory instrumental for weddings.', engagement:'A bright, romantic tune for a beautiful yes.', valentines:'A soft love-themed melody for Valentine’s Day.', graduation:'An uplifting instrumental for big achievements.', friendship:'A light, playful tune for friendship.', 'mothers-day':'A warm, tender melody for Mother’s Day.', 'fathers-day':'A calm, heartfelt instrumental for Father’s Day.', 'new-baby':'A soft lullaby-inspired tune for a new arrival.', congratulations:'A bright celebratory fanfare for congratulations.', 'thank-you':'A gentle, grateful-sounding instrumental.', eid:'A festive, original melody for Eid.', 'new-year':'A fresh, upbeat instrumental for the new year.', 'just-because':'A light, cheerful melody for an unexpected surprise.', custom:'A gentle, versatile instrumental for your special day.'
      };
      const desc = musicDescriptions[wish.occasion] || musicDescriptions.custom;
      const copy = $('small', musicNote);
      if (copy) copy.textContent = builderSong ? 'Your YouTube song plays first, in a small player they can see.' : selectedMusic === 'occasion' ? desc : `${window.BloomTunes?.label(selectedMusic) || 'Your chosen tune'} will play when they tap the page.`;
    }
    const count = $('#messageCount');
    if (count) count.textContent = String($('#wishMessage')?.value.length || 0);
    updateSuggestedQuote();
  }

  function toast(message) {
    const el = $('#bloomwishToast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => el.classList.remove('is-visible'), 2600);
  }

  async function copyText(value) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch (_) { /* use the selection fallback */ }
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed'; field.style.opacity = '0'; field.style.pointerEvents = 'none';
    document.body.appendChild(field); field.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    field.remove();
    return ok;
  }

  async function shareCurrentWish() {
    const wish = readWishFromLocation();
    if (!wish) return;
    const url = shareUrl(wish);
    if (navigator.share) {
      const occasion = getOccasionInfo(wish);
      try { await navigator.share({ title:`A ${occasion.label.toLowerCase()} wish for ${wish.to}`, text:`A little ${occasion.label.toLowerCase()} world made for ${wish.to}.`, url }); return; }
      catch (err) { if (err && err.name === 'AbortError') return; }
    }
    const copied = await copyText(url);
    toast(copied ? 'Your celebration link has been copied!' : 'Copy the page address from your browser to share it.');
  }

  function showWishPage(wish) {
    applyPersonalization(wish);
    window.scrollTo({ top:0, behavior:'auto' });
  }

  function showBuilder(message = '') {
    applyBuilderMode(message);
    window.scrollTo({ top:0, behavior:'auto' });
  }

  function init() {
    const form = $('#wishForm');
    const flowerButtons = $$('.flower-choice');
    const paletteButtons = $$('.palette-choice');
    const fontButtons = $$('.font-choice');
    flowerButtons.forEach(button => {
      const slot = $('.flower-choice-glyph', button);
      if (slot) { slot.innerHTML = flowerArt(button.dataset.flower); slot.setAttribute('aria-hidden', 'true'); }
    });
    const initial = readWishFromLocation();
    if (initial) showWishPage(initial);
    else showBuilder(location.hash ? 'That wish link could not be read. Please create a new wish.' : '');

    flowerButtons.forEach(button => {
      button.addEventListener('click', () => {
        selectedFlower = button.dataset.flower in FLOWERS ? button.dataset.flower : 'sunflower';
        flowerButtons.forEach(item => {
          const active = item === button;
          item.classList.toggle('is-selected', active);
          item.setAttribute('aria-pressed', String(active));
        });
        updateBuilderPreview();
      });
    });

    paletteButtons.forEach(button => {
      button.addEventListener('click', () => {
        selectedPalette = button.dataset.palette in PALETTES ? button.dataset.palette : 'auto';
        paletteButtons.forEach(item => {
          const active = item === button;
          item.classList.toggle('is-selected', active);
          item.setAttribute('aria-pressed', String(active));
        });
        updateBuilderPreview();
      });
    });

    fontButtons.forEach(button => {
      button.addEventListener('click', () => {
        selectedFont = button.dataset.font in FONT_PRESETS ? button.dataset.font : 'editorial';
        fontButtons.forEach(item => {
          const active = item === button;
          item.classList.toggle('is-selected', active);
          item.setAttribute('aria-pressed', String(active));
        });
        updateBuilderPreview();
      });
    });

    $$('.music-choice').forEach(button => {
      button.addEventListener('click', () => {
        const key = button.dataset.music;
        setMusicChoice(key, previewingMusic !== key); // tap again to stop
        if (previewingMusic) builderSongPlayer?.pause();
        updateBuilderPreview();
        window.BirthdayAudio?.preview(previewingMusic, $('#wishOccasion')?.value);
      });
    });

    let songTimer = 0;
    $('#wishYoutube')?.addEventListener('input', event => {
      window.clearTimeout(songTimer);
      songTimer = window.setTimeout(() => setBuilderSong(window.BloomYouTube?.parse(event.target.value) || null), 350);
    });
    $('#ytRemove')?.addEventListener('click', () => { const input = $('#wishYoutube'); if (input) input.value = ''; setBuilderSong(null); input?.focus(); });
    ['#wishTo','#wishFrom','#wishMessage','#customOccasion'].forEach(selector => $(selector)?.addEventListener('input', updateBuilderPreview));
    $('#wishOccasion')?.addEventListener('change', () => { suggestedQuoteIndex = 0; updateBuilderPreview(); if (previewingMusic) window.BirthdayAudio?.preview(previewingMusic, $('#wishOccasion').value); });
    $('#nextSuggestedQuote')?.addEventListener('click', () => { suggestedQuoteIndex += 1; updateSuggestedQuote(); });
    $('#useSuggestedQuote')?.addEventListener('click', () => {
      const wish = currentFormWish();
      const occasion = getOccasionInfo(wish);
      const quotes = occasion.quotes?.length ? occasion.quotes : [occasion.quote];
      const message = $('#wishMessage');
      if (message) { message.value = quotes[suggestedQuoteIndex % quotes.length] || ''; updateBuilderPreview(); message.focus(); }
    });
    form?.addEventListener('submit', async event => {
      event.preventDefault();
      const wish = safeWish(currentFormWish());
      if (!wish) {
        const status = $('#builderStatus');
        if (status) status.textContent = currentFormWish().occasion === 'custom' && !currentFormWish().customOccasion ? 'Please name your special day before creating the page.' : 'Please complete the recipient, sender and message fields before creating your page.';
        return;
      }
      const url = shareUrl(wish);
      builderSongPlayer?.pause();
      history.pushState({ bloomWish:true }, '', url);
      showWishPage(wish);
      const copied = await copyText(url);
      toast(copied ? 'Your special-day page is ready — the link is copied!' : 'Your page is ready. Tap “Share wish” to send it.');
    });

    $('#shareWishButton')?.addEventListener('click', shareCurrentWish);
    const makeOwn = () => {
      history.pushState({ bloomWishBuilder:true }, '', `${location.pathname}${location.search}`);
      form?.reset();
      selectedFlower = 'sunflower';
      selectedPalette = 'auto';
      selectedFont = 'editorial';
      selectedMusic = 'occasion';
      setBuilderSong(null);
      flowerButtons.forEach(item => { const active = item.dataset.flower === 'sunflower'; item.classList.toggle('is-selected', active); item.setAttribute('aria-pressed', String(active)); });
      paletteButtons.forEach(item => { const active = item.dataset.palette === 'auto'; item.classList.toggle('is-selected', active); item.setAttribute('aria-pressed', String(active)); });
      fontButtons.forEach(item => { const active = item.dataset.font === 'editorial'; item.classList.toggle('is-selected', active); item.setAttribute('aria-pressed', String(active)); });
      showBuilder();
    };
    $('#makeYourOwnButton')?.addEventListener('click', event => { event.preventDefault(); makeOwn(); });
    $('#createAnotherWish')?.addEventListener('click', event => { event.preventDefault(); makeOwn(); });

    window.addEventListener('popstate', () => {
      const wish = readWishFromLocation();
      if (wish) showWishPage(wish); else showBuilder();
    });
    window.addEventListener('hashchange', () => {
      const wish = readWishFromLocation();
      if (wish) showWishPage(wish); else showBuilder();
    });
    updateBuilderPreview();
  }

  // Expose only the small public API useful for browser QA and extensions.
  window.BloomWish = Object.freeze({
    themes: Object.freeze(Object.keys(FLOWERS)),
    palettes: Object.freeze(Object.keys(PALETTES)),
    fonts: Object.freeze(Object.keys(FONT_PRESETS)),
    occasions: Object.freeze(Object.keys(OCCASIONS)),
    createShareUrl: (raw) => { const wish = safeWish(raw); return wish ? shareUrl(wish) : null; },
    decode: decodeWish,
    getCurrentWish: readWishFromLocation
  });
  const initialWish = readWishFromLocation();
  const initialFlower = initialWish?.flower || 'sunflower';
  document.documentElement.dataset.flower = initialFlower;
  if (initialWish && document.body) { document.body.classList.remove('builder-view'); document.body.classList.add('wish-view'); }
  const initialOccasion = initialWish?.occasion || 'birthday';
  const initialOccasionInfo = initialWish ? getOccasionInfo(initialWish) : OCCASIONS.birthday;
  const initialPalette = PALETTES[initialWish?.palette || 'auto'] || PALETTES.auto;
  const initialFont = FONT_PRESETS[initialWish?.font || 'editorial'] || FONT_PRESETS.editorial;
  window.BloomWishConfig = initialWish
    ? { ...initialWish, theme:FLOWERS[initialFlower], paletteInfo:initialPalette, fontInfo:initialFont, flowerName:FLOWERS[initialFlower].name, occasionInfo:initialOccasionInfo, occasionLabel:initialOccasionInfo.label }
    : { ...DEFAULT, theme:FLOWERS.sunflower, paletteInfo:initialPalette, fontInfo:initialFont, flowerName:FLOWERS.sunflower.name, occasionInfo:OCCASIONS.birthday, occasionLabel:OCCASIONS.birthday.label };
  document.documentElement.dataset.occasion = initialOccasion;
  document.documentElement.dataset.palette = initialWish?.palette || 'auto';
  document.documentElement.dataset.font = initialWish?.font || 'editorial';
  applyVars(document.documentElement, FLOWERS[initialFlower], initialOccasionInfo, initialPalette, initialFont);
  document.addEventListener('DOMContentLoaded', init, { once:true });
})();
