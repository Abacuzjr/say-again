![A hand holding a walkie talkie at a motel film set at night. The radio says "Hair needs her in 5." The answer reads "Bring Nora to hair."](docs/header.jpg)

# Say Again

**Film set radio, in plain English.**

I work as a PA. On a shoot day the radio never stops, and if you miss one call you're behind. "Say again?" is what you ask when you didn't catch it. This is the answer.

## New to set? Start here

No code, nothing to install.

* **[The set radio dictionary](LINGO.md).** More than 200 things you'll hear and what they mean.
* **[How to talk on the radio](RADIO.md).** What to say, when to say it, and when to stay quiet.
* **[The pocket card](docs/pocket-card.pdf).** The ones to learn first, on one page. Print it and fold it.

## The tool

Give it radio calls and it keeps a live board: what needs doing, who's on it, and where everybody is.

![The board filling in as calls come in on a made up shoot day](docs/demo.gif)

> **Not for emergencies.** Say Again misses calls and mishears them, including calls for a medic or a fire. Never count on it to notice, send or clear one. Use your radio, follow your production's safety plan, and call 911 or your local number. It's free and comes with no warranty, and the people who made it aren't responsible for what happens when you use it. The [license](LICENSE) has the full terms.

### Set it up

Nothing to install.

1. On this page, press the green **Code** button, then **Download ZIP**.
2. Open the ZIP and double click **Say Again.html**. Use Chrome, it's the one we test.
3. Press **Set up**, then **Use my own crew**. Add your people and what they do.
4. Give each person's screen its own window.

Now set a walkie next to the computer, unplug its earpiece, turn it up, and press **Listen to a walkie**. Do it at base camp or in the office, so it doesn't end up in a take. It hears a call, works out what it means, and changes the right screens. You can type a call any time, too.

* The first time, Chrome downloads what it needs to listen, about 60 MB. After that it works without internet.
* Say Again requests local recognition from Chrome. The app doesn't record audio or upload calls. A call it accepts is saved as text in this browser and shared with the other windows for that day. It can mistake room talk for a call or keep extra words from the same transmission. Stop listening around private conversations. If it asks you to check a call, the prompt and unedited words expire after 45 seconds.
* Listen in one window and keep the other screens open for the crew. Switching between your day and the demo stops listening. Radio calls come from "Someone", so that name is reserved.
* Listening is new. In our tests Chrome got about 7 in 10 computer spoken practice calls right, and 23 of 25 when one person read them out loud. It hasn't been tried with a real walkie yet. It will miss calls and mishear some. When it isn't sure, it leaves the screens alone and asks you. **Undo** asks you to confirm the latest shared call. Read it before accepting, since it might have come from another window.
* If the browser runs out of space, new calls can stay in that window only. Keep it open and print **The day** before closing or reloading.

Everything runs on that one computer, so a second computer won't see it.

### Or use the terminal

You need [Node](https://nodejs.org) 20 or newer and [Git](https://git-scm.com).

```
git clone https://github.com/Abacuzjr/say-again
cd say-again
```

| Do this | Get this |
| --- | --- |
| `node bin/say-again.js` | Watch a made up shoot day |
| `node bin/say-again.js --type` | Type your own calls |
| `node bin/say-again.js screens` | Open the screens |
| `node bin/say-again.js what is a stinger` | Look something up |

### What it does

You say:

> Can I get eyes on Nora? Hair needs her in 5, and lunch got pushed to 1:30.

It hears two things:

* **Find Nora and bring to hair**, 5 minutes
* **Lunch moved to 1:30**

**It follows along.** "I have Nora" puts your name on it. "Nora landed" checks it off. "Make that three" fixes the last one. "Strike that" takes it back.

**It does the math.** If lunch is at 1 and someone pushes it 30 minutes, it says 1:30.

**It knows what isn't an order.** "Are we rolling?" and "we're not moving on" don't change anything.

**It says when it's guessing.** If it isn't sure, it says "Maybe" and leaves the board alone.

**It catches you up.** In `--type`, enter `away` when you step out and `back` when you return. You only see what changed.

**It shows only what's yours.** Add `--for "hair and makeup"` and the sandbags disappear. Calls for the whole crew still come through, and so does anything it can't match to a department.

**It answers in other languages.** Add `--lang es`, `fr` or `it` for Spanish, French or Italian. The calls still have to be in English, and a word it can't translate stays in English. No native speaker has checked these yet, so [tell us](CONTRIBUTING.md) what sounds wrong.

**It knows British calls too.** "Turn over" is rolling, "unit base" is base camp and "lunch at half one" is 1:30.

Use your own crew with `--crew "Dev,Mina" --cast "Nora,Elias"`.

## Use it in your own project

```
npm install github:Abacuzjr/say-again
```

```js
import { sayAgain, explain } from 'say-again';

const radio = sayAgain({ crew: ['Dev', 'Rosa'], cast: ['Nora'] });

radio.hear('Hair needs Nora in 5', { speaker: 'Rosa', at: '9:05' });
// strips: [{ status: 'new', say: 'Bring Nora to hair', minutes: 5, ... }]

radio.board();           // what's open, where people are, what the set is doing
radio.leave();           // step away
radio.back();            // only what you missed
radio.report();          // the day in numbers
explain('martini').means // 'Last shot of the day.'
```

No dependencies, and TypeScript types are included. From any other language, send one call per line and get one line of JSON back:

```
your-program | node bin/say-again.js --json --crew "Dev,Rosa" --cast "Nora"
```

Start a line with a name, like `Rosa: Rolling`, to say who's talking.

## How it works

Plain rules, no AI. It runs on your computer and sends nothing anywhere.

1. [`plainly.js`](src/plainly.js) turns the way people talk into something simpler. "Would you mind grabbing Elias a water when you get a sec" becomes "can you grab elias a water."
2. [`actors.js`](src/actors.js), [`calls.js`](src/calls.js) and [`engine.js`](src/engine.js) match it to a rule, and [`board.js`](src/board.js) updates the board.
3. If nothing fits, [`maybe.js`](src/maybe.js) looks for who, where and what's happening, and makes one guess.

## How good is it?

On 48 new calls it had never seen, it got 33 right and 3 wrong. The rest it missed or marked as a guess. On another 50 it got only 25 right, and some of those misses have been fixed since. The stranger the phrasing, the worse it does. More than 500 calls are [checked on every change](test/calls.txt).

It hasn't been used on a real set yet. Never use it in place of a radio, and get production's OK before you write down what's said on a real one.

## Help out

Tell it what it got wrong. [Here's how](CONTRIBUTING.md), no code needed.

MIT license. Made by [DoctorRigid](https://doctorrigid.com) with Claude. The show, the crew and the motel are made up. The picture at the top was made with AI.
