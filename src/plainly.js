// People say the same thing a hundred ways. This turns the way they talk into the way the rules are written,
// so "would you mind grabbing Elias a water when you get a sec" becomes "can you grab elias a water".
// It works on lower case text and never adds anything that wasn't said.

const WHO = 'i|we|you|someone|somebody|anyone|anybody';
const BASE = { grabbing: 'grab', bringing: 'bring', sending: 'send', getting: 'get', taking: 'take', walking: 'walk', turning: 'turn', killing: 'kill', running: 'run', moving: 'move', watching: 'watch', checking: 'check', letting: 'let', telling: 'tell', finding: 'find', holding: 'hold', closing: 'close', locking: 'lock', covering: 'cover', giving: 'give', knocking: 'knock', cleaning: 'clean', helping: 'help' };
const ING = { go: 'going', move: 'moving', roll: 'rolling', reset: 'resetting', break: 'breaking', turn: 'turning', push: 'pushing', skip: 'skipping', cut: 'cutting', start: 'starting', shoot: 'shooting', wrap: 'wrapping', hold: 'holding', relight: 'relighting', head: 'heading', bring: 'bringing', send: 'sending', walk: 'walking', take: 'taking', change: 'changing' };
const verbs = o => Object.keys(o).join('|');

const RULES = [
  [/\byou (?:guys|all)\b|\by'all\b/g, 'you'],
  // Filler
  [/\b(?:um+|uh+|er|y'know|you know|basically|actually|honestly|literally|kind of|sort of|i guess|i think|i believe|it looks like|looks like|sounds like|real quick|really quick|quickly|for me|guys|folks|everyone listen up)\b,?/g, ' '],
  [/^(?:\s*(?:ok(?:ay)?|all ?right|hey|hi|so|and|well|yeah|yep|yes|now|then|cool|great|perfect|good|just|heads up|just a heads up|fyi|quick note|here we go|attention|listen up|sorry|excuse me)\b[,.]?\s+)+(?=\S)/, ''],
  [/\b(?:when(?:ever)? (?:you|they|she|he)(?:'re| are|'s| is) (?:ready|done|free|able)|when(?:ever)? you (?:get|have) a (?:sec|second|minute|moment|chance)|if you (?:can|could|don't mind|get a chance)|as soon as (?:you can|possible)|(?:that )?would be (?:great|awesome|amazing)|thanks? (?:so much|a lot)|at some point|in a (?:sec|second|bit))\b,?/g, ' '],
  [/\bplease\b,?/g, ' '], [/\b(?:that|those|this|these) (?=(?:back |front |side )?(?:door|fan|light|lights|ladder|stand|chair|cart|van|truck|car|gate|hallway|lamp|flag|ac)\b)/g, 'the '],
  // Ways of asking
  [/\b(?:could|would|will)(?= (?:i|we|you|someone|somebody|anyone|anybody|one of you)\b)/g, 'can'],
  [/\b(?:one of you|any of you)\b/g, 'someone'],
  [new RegExp(`\\bcan (${WHO}) (?:please |maybe |possibly |just )+`, 'g'), 'can $1 '],
  [new RegExp(`\\b(?:can you mind|do you mind|mind) (${verbs(BASE)})\\b`, 'g'), (_, v) => 'can you ' + BASE[v]],
  [/\b(?:is there )?any (?:chance|way) (?:that )?(i|we|you|someone|somebody) (?:can|could)\b/g, 'can $1'],
  [/\bif (someone|somebody|you) (?:could|can)\b/g, 'can $1'],
  [/\b(?:i'd|we'd|i would|we would) (?:like|love) (?:to (?:get|have) )?/g, 'need '],
  [/\b(?:i|we) (?:could|can) (?:really )?use\b/g, 'need'],
  [/\b(?:i'm|i am|we're|we are)? ?(?:gonna|going to) need\b/g, 'need'],
  [/\b(?:i|we)(?:'ll| will)? need\b/g, 'need'],
  [/\b(?:i'm|we're|we are|i am) looking for (?=an?\b|some\b)/g, 'need '],
  [/\b(?:somebody|someone|you) (?:needs?|has|have) to (?=\w)/g, 'can someone '],
  [/\b(?:i|we) need (?:someone|somebody|you) to (?=(?:bring|get|grab|walk|take|send|tell|turn|kill|lock|watch|hold|move|check|find|run)\b)/g, 'can someone '],
  [/\bneed (?:someone|somebody|you) to (?=(?:bring|get|grab|walk|take|send|tell|turn|kill|lock|watch|hold|move|check|find|run)\b)/g, 'can someone '],
  [/^you can (?=(?:send|bring|take|walk|release|let|invite|go)\b)/, ''],
  [/\b(?:go ahead and|try to|make sure (?:to|you)|be sure to|remember to|don't forget to)\s+/g, ''],
  [/\blet's (?:please |just |all )*/g, "let's "],
  [/^(?:can )?(?:someone|somebody) (?=(?:tell|let|get|bring|grab|take|send|walk|find)\b)/, ''],
  // Changing your mind
  [/^(?:we |i )?(?:don't|do not|no longer|won't) need (.+?)(?: any ?more| after all| now)?$/, 'cancel $1'], [/^(?:never ?mind|forget|scrap|scratch) (?:on |about )?(?=(?:the|that|those|a|an) \w)/, 'cancel '], [/^(?:we're |we are )?(?:all )?(?:good|set|covered) on (.+)$/, 'cancel $1'],
  [/^(?:hold off|wait) on (?=\S)/, 'cancel '], [/^don't (?:bring|send|get|take|walk|grab) (.+?)(?: (?:yet|over|in|to .+))*$/, 'cancel $1'], [/ instead$/g, ''],
  // How is it going?
  [/^(?:can (?:i|we|you) )?(?:find out |check )?(?:how are we (?:looking|doing) (?:on|with)|how's it (?:looking|going) (?:on|with)|(?:get |give me |need )?(?:an? |the )?(?:update|status)(?: update)? on|what's the (?:word|story|deal|holdup) (?:on|with)|how close (?:is|are)|how much time (?:on|for)|(?:find out |check )how long on) (.+)$/, 'how long on $1'],
  [/^how(?:'s| is| are) (.+?) (?:doing|looking|coming along|coming)(?: in .+)?$/, 'how long on $1'], [/^what's (.+?)'s (?:status|eta|timing)$/, 'how long on $1'], [/^is (.+?) (?:almost |about |nearly )?(?:ready|done|close|finished)(?: yet)?$/, 'how long on $1'],
  [/\b(?:said|says|is saying) (?:he|she|they|that)(?: (?:he|she|they))? (?=needs?|wants?)/g, ''], [/ (?:right away|asap|immediately|today|for a (?:bit|minute|second|sec|moment|little))$/g, ''], [/\bback on set$/g, 'to set'], [/\bin like (?=\w+ min)/g, 'in '], [/\blike (?=(?:\d+|five|ten|fifteen|twenty|thirty) min)/g, ''],
  // Waiting and shooting
  [/^(?:everybody |everyone )?(?:hang|hold|sit) tight(?: everybody| everyone)?$/, 'holding'], [/^(?:we're |we |we is )?(?:going to be |gonna be |is )?holding$/, 'holding'], [/^(?:the )?(?:plane|siren|truck|noise|train|helicopter|car|mower|dog)(?:'s| is|'s all)? (?:gone|passed|clear|over|done)$/, 'all clear'], [/^(?:plane|siren|helicopter|train)(?: overhead| passing| coming)?$/, 'holding for a plane'],
  [/^(?:let's )?(?:go for one|shoot one|do one|try one|go for it|shoot it|take one)$/, 'going for a take'], [/^(?:let's )?(?:do|get|go) (?:one more|another one|another|it again|again)(?: time)?$/, 'going again'],
  [/^(?:can (?:we|i|everybody|everyone|you|someone) )?(?:have |get )?(?:be |keep it |some |a little )?(?:quiet|down|silence|settle)(?: down)?$/, 'quiet'],
  [/\bget (.+?) a ride(?: home| back)?$/g, '$1 is ready for pickup'],
  // Soon and later
  [new RegExp(`\\b(?:we're|we are|i'm|i am) (?:gonna|going to|just gonna) (?=(?:${verbs(ING)})\\b)`, 'g'), "we're "],
  [new RegExp(`\\bwe're (${verbs(ING)})\\b(?!ing)`, 'g'), (_, v) => "we're " + ING[v]],
  [/\b(?:is|are|'s|'re) (?:gonna|going to) be\b/g, ' is'], [/\b(?:will|should|might|must) be\b/g, 'is'],
  [/\bbe there in\b/g, 'arrives in'], [/\bis there in (\w+)(?: min(?:ute)?s?)?$/g, 'is $1 minutes out'],
  [/\b(?:a few|a couple(?: of)?|several) minutes late\b/g, 'late'], [/\b(?:a few|a couple(?: of)?) minutes\b/g, 'a minute'], [/\bhalf past (\w+)\b/g, '$1 thirty'],
  [/\b(?:borrow|steal|snag|pull|grab me|get a hold of) (?=an?\b|some\b|two\b|the\b)/g, 'get '], [/^who can (?=\w)/, 'can someone '], [/\bmake a (\w+) run\b/g, 'get $1'], [/\bwhere'd (.+?) go\b/g, "where's $1"], [/\b(?:anybody|anyone) (?:got|have) eyes on\b/g, 'can i get eyes on'], [/^yo\b,? /, ''],
  [/^(hair and makeup|hair|makeup|wardrobe|sound|props)(?: just| is|'s)? (?:released|done with|finished with|finished|through with|is done with|cleared) (.+)$/, '$2 is done in $1'], [/^(.+?)'s (hair|makeup|wardrobe) is (?:all )?(?:done|finished|set|good)$/, '$1 is done in $2'], [/^they(?:'re| are)? (?:finished|done with) (.+?)'s (hair|makeup)$/, '$1 is done in $2'],
  [/^(?:we're |we are |we'll |we )?(?:is )?ready for (.+?) in (\w+)(?: minutes)?$/, 'need $1 on set in $2 minutes'], [/^(?:not|we're not|we aren't) ready for (.+?)(?: yet)?$/, 'hold $1'], [/^bump (.+?) up$/, 'need $1 on set'],
  // The set
  [/^(?:hold|stop|freeze) (?:all |the )*work$|^(?:all )?work is (?:stopped|on hold)$/, 'hold the work'], [/^(?:you can (?:go )?|go |resume )?back to work$|^(?:go ahead and work|you can work|work is (?:back|on))$/, 'all clear'], [/^(?:we have|got|we got) speed$/, 'speed'], [/^cameras? (?:are|is) up$/, "picture's up"],
  [/^(?:lunch is (?:served|ready|up|on)|go eat|time to eat|go to lunch|everybody eat)$/, "that's lunch"], [/^lunch is (?:over|done|finished)$/, "we're back"], [/^(\w+) minutes? left (?:on|of) lunch$/, "we're back in $1 minutes"], [/^(?:can (?:we|you|someone) )?(?:get |bring )?(?:the )?lights (?:back )?(?:up|on)$/, 'turn on the lights'],
  [/^(?:can (?:you|someone|we) )?(?:close|shut) the (.*door|gate|window|blinds|curtains?)$/, 'can someone check the $1 is closed'], [/^need the (.*door) (?:shut|closed)$/, 'can someone check the $1 is closed'], [/^(?:someone |somebody )?left the (.+) open$/, 'can someone check the $1 is closed'],
  [/^how (?:far(?: out| away)?|long until|soon) (?:is|are|till|until|before) (.+?)(?: (?:out|away|here|gets here))?$/, 'what\'s the eta on $1'], [/^need the (hallway|street|sidewalk|stairs|lobby|lot|parking lot|road) (?:empty|clear|closed)$/, 'lock up the $1'],
  [/\bshut (?:down|off) (?=\w)/g, 'turn off '], [/^((?:the )?(?!phones?\b)\w+) off$/, 'turn off $1'], [/^((?:the )?(?:fans?|ac|heat|heater|lights?|power|music)) (?:back )?on$/, 'turn on $1'],
  [/\b(?:is |'s )?(?:gonna|going to) (?:lay|lie) down\b/g, ' is resting'], [/\b(?:is |'s )?(?:gonna|going to) (?:grab|get|have) (?:something to eat|food|lunch|a bite)\b/g, ' is eating'], [/\b(?:needs|need|could use|wants) a (?:break|rest|nap)$/g, 'needs a minute'], [/^give (.+?) a (?:break|minute|moment)$/, '$1 needs a minute'],
  [/^scene (\w+) is (?:cut|out|dropped|gone)$/, 'skipping scene $1'], [/^(.+?) (?:overslept|missed (?:her|his|their) (?:alarm|ride|pickup)|is running late|lost track of time)$/, '$1 is late'], [/\bis freezing\b/g, ' is cold'],
  [/^that's (?:it|all) (?:for|on) (.+?)(?: today| tonight)?$/, '$1 is wrapped'], [/^(?:let's )?wrap (?!up|out|it|on|for|is|at|in)(\S+(?: team)?)$/, '$1 is wrapped'], [/^(\S+), (?:they|we)(?:'re| are) ready for you$/, "we're ready for $1"], [/ with me$/g, ''],
  [/\b(?:is |'s )?(?:grabbing|getting|having) (?:a |some )?(?:coffee|food|water|snack|bite|lunch|breakfast)\b/g, ' is eating'], [/^(?:laid|lay) eyes on/, 'eyes on'], [/^get (.+?) out$/, 'get $1 to set'],
  [/,? heads up$/g, ''], [/\b(?:swing|run|pop|get) (\S+|first team|second team) by (?=\w)/g, 'take $1 to '], [/^(hair and makeup|hair|makeup|wardrobe|sound|props)(?:'s| is| are|'re) looking for (.+)$/, '$1 needs $2'], [/^how many (?:more )?minutes on (.+)$/, 'how long on $1'],
  [/^(.+?)(?:'s| is| are) ready in (\w+)(?: minutes?)?$/, '$1 is $2 minutes out'], [/^(?:we're |i'm )?inviting (?=\w)/, 'invite '], [/^(pushing|push) (lunch|dinner|wrap) (?:another|back|by) (\w+)$/, 'pushing $2 $3 minutes'], [/^rain(?:'s| is) (?:coming|here|starting)(?: in (?:about )?(.+))?$/, (_, t) => t ? `rain in ${t}` : 'rain'],
  [/^(?:the )?(stairs|steps|floor|ground|deck|sidewalk|driveway|ramp)(?:'s| is| are) (?:wet|slippery|slick|icy)$/, 'wet floor by the $1'], [/\bvillage\b(?<!video village)/g, 'video village'],
  // Looking for people
  [/\b(?:does|do) (?:anyone|anybody|someone|we|you) know where (.+?) (?:is|are|went|'s at)\b/g, "where's $1"],
  [/\b(?:where did) (.+?) go\b/g, "where's $1"], [/^(?:we're |i'm |they're )?(?:still )?looking for (?=\S)/, "where's "], [/^(?:has|did) (?:anyone|anybody|someone) (?:see|find|locate|spot|heard from|hear from)\b/, 'has anyone seen'],
  [/\bdoes (hair and makeup|hair|makeup|wardrobe|sound|props|anyone|anybody|someone|somebody) (?:have|got) (?=\S)/g, "where's "],
  [/\b(?:do we have|can (?:i|we) get|is there) (?:an? )?eta (?:on|for)\b/g, "what's the eta on"],
  // On the way
  [/\b(?:is |'s )?about to (?:walk|come|head) ?(?:over|in|out)?\b/g, ' is walking'], [/\b(?:just )?(?:got|made it|rolled up|showed up|walked up|came) (?:here|in)$/g, 'landed'], [/\bjust got to\b/g, 'landed at'],
  [/^(?:the )?(?:van|car|shuttle|driver) with (.+?)(?:'s| is| just)? (?:here|pulled in|pulling in|landed|arrived|outside)$/, '$1 landed at base camp'], [/^(.+?)'s (?:van|car|ride|driver|shuttle)(?:'s| is| just)? (?:here|pulled in|pulling in|landed|arrived|outside)$/, '$1 landed at base camp'],
  [/ in here$/g, ' in'],
  [/\b(?:i |we )?(?:just )?dropped (.+?) (?:off )?(?:at|in) /g, '$1 landed at '], [/\b(?:i |we )?(?:just )?dropped (.+?) off$/g, '$1 landed'],
  [/^(?:i'm |we're |i am |we are |i |we )?(?:just )?(?:leaving|left) (.+?) with (.+)$/, 'walking $2'], [/^(\w+) minutes? (?:out|away) with (.+)$/, '$2 is $1 minutes out'], [/^(?:i'm |we're )?(?:pulling (?:up|in)|arriving|landing)(?: (?:to|at|into|in) (.+?))?(?: now)? with (.+)$/, (_, at, who) => `${who} landed at ${at || 'base camp'}`], [/^(?:i'm |we're )?(?:on (?:our|my|the) way|en route|heading (?:over|in|to you|back)|coming)(?: to (.+?))? with (.+)$/, (_, to, who) => `walking ${who}${to ? ' to ' + to : ''}`],
  [/\b(?:is|are|'s|'re) (?:on (?:her|his|their) way|headed|heading|coming)(?: over)? (?:to you|your way)$/g, ' is on the way'], [/\b(?:walking|coming|heading) (?:up|over|in|out) now$/g, 'walking'],
  // The director, a department or "they" want someone
  [/^(they|hair and makeup|hair|makeup|wardrobe|the director|director|camera|sound|props)(?:'re| are|'s| is) asking for (?=\S)/, '$1 needs '], [/\bwants? to see\b/g, 'needs'],
  [/^(?:the )?(?:director|they|he|she) needs? (.+?)(?: on set)?$/, "we're ready for $1"],
  // Small words
  [/ (?:back )?to you$/g, ''], [/\bget (.+?) turned (on|off)\b/g, 'turn $1 $2'], [/\b(?:these|those) (?=\w+s\b)/g, 'the '],
  [/^let's (?=\w)/, ''], [/^(?:can (?:someone|somebody|you|we) )?find (?=(?:the|my|a|an|some) )/, "where's "],
  [/\b(?:right )?over (?:here|there)\b/g, ' '], [/\bout (?:here|there)\b/g, ' '], 
  [/\b(?:right now|now)$/g, ''], [/\b(cut) (?:there|it there|that|it)$/g, '$1'], [/\bdo (?:that|it) (?:again|one more time)\b/g, 'going again'], [/\bon to the next (?:one|shot|setup)$/, 'on'],
];

export function plainly(s) {
  for (const [r, to] of RULES) s = s.replace(r, to).replace(/ {2,}/g, ' ');
  return s.replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').replace(/^[,.\s]+|[,\s]+$/g, '').trim();
}
