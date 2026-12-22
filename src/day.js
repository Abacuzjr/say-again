// A made up shoot day. Nothing here comes from a real production.
export const CREW = { Rosa: '1st AD', Ty: '2nd AD', Dev: 'Talent PA', Mina: 'Set PA', Jo: 'Hair', Gus: 'Key grip', Lou: 'Props', Pete: 'Locations', Cal: 'Transpo', Nora: 'Cast', Elias: 'Cast' };
export const WARMUP = 11; // calls already on the board when the page opens
export const DAY = `
6:42 Ty | Good morning everybody, radio check.
6:48 Dev | Ty, Nora just landed at base camp.
6:50 Ty | Copy. Take Nora to hair please.
6:51 Dev | Copy, walking her over.
6:58 Jo | Nora is in the chair.
7:20 Ty | New time on Elias, pickup is now 8:15.
7:41 Rosa | Can I get two apple boxes to camera?
7:42 Gus | Copy, flying in.
8:02 Jo | I need 10 more minutes with Nora.
8:03 Ty | Copy, 10 more on Nora.
8:06 Lou | I need the motel key on set.
8:08 Gus | Two apple boxes landed.
8:12 Cal | Elias landed at base camp.
8:14 Rosa | Invite first team to set.
8:15 Dev | Copy, first team is traveling.
8:17 Lou | Motel key landed.
8:19 Dev | First team is on set.
8:21 Rosa | Last looks.
8:23 Rosa | Lock it up.
8:24 Rosa | Rolling!
8:26 Rosa | Cut. Back to one.
8:29 Mina | Ty, I'm 10-1.
8:31 Pete | We have a bogey by the motel sign.
8:32 Rosa | Rolling!
8:34 Rosa | Cut. Moving on.
8:35 Mina | I'm back.
8:36 Pete | Bogey is clear.
10:05 Ty | Can I get eyes on Elias? Wardrobe needs him in 5.
10:06 Dev | I have eyes on Elias. Walking him to wardrobe.
10:11 Dev | Elias landed in wardrobe.
11:20 Rosa | Heads up, lunch is pushed to 1:30.
11:21 Ty | Copy, lunch at 1:30. Pete, tell catering.
11:24 Pete | Catering knows.
12:40 Gus | Careful everybody, wet floor by the pool.
1:30 Rosa | That's lunch. Back in at 2:30.
2:30 Rosa | We're back.
2:41 Gus | Wet floor is clear.
5:50 Rosa | This is the Abby.
6:20 Rosa | Martini is up.
6:21 Rosa | Rolling!
6:26 Rosa | Cut. Check the gate.
6:28 Rosa | That's a wrap.
6:30 Ty | Tomorrow's call time is 7 AM.
6:33 Dev | Nora needs a van to the hotel.
6:34 Cal | Copy, van is on the way.
6:41 Cal | Van landed.
`.trim().split('\n').map(l => { const [, at, speaker, text] = l.match(/^(\S+) (\S+) \| (.+)$/); return { at, speaker, text }; });
