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

You need [Node](https://nodejs.org) 20 or newer.

| Do this | Get this |
| --- | --- |
| `npx github:Abacuzjr/say-again` | Watch a made up shoot day |
| `npx github:Abacuzjr/say-again --type` | Type your own calls |
| `npx github:Abacuzjr/say-again screens` | Open a screen for each person, in your browser |
| `npx github:Abacuzjr/say-again what is a stinger` | Look something up |

It doesn't listen to the radio. You type the calls, or send it text from another program.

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
your-program | npx github:Abacuzjr/say-again --json --crew "Dev,Rosa" --cast "Nora"
```

Start a line with a name, like `Rosa: Rolling`, to say who's talking.

## How it works

Plain rules, no AI. It runs on your computer and sends nothing anywhere.

1. [`plainly.js`](src/plainly.js) turns the way people talk into something simpler. "Would you mind grabbing Elias a water when you get a sec" becomes "can you grab elias a water."
2. [`actors.js`](src/actors.js), [`calls.js`](src/calls.js) and [`engine.js`](src/engine.js) match it to a rule, and [`board.js`](src/board.js) updates the board.
3. If nothing fits, [`maybe.js`](src/maybe.js) looks for who, where and what's happening, and makes one guess.

## How good is it?

On 48 new calls it had never seen, it got 33 right and 3 wrong. The rest it missed or marked as a guess. On another 50 it got only 25 right, and some of those misses have been fixed since. The stranger the phrasing, the worse it does. More than 500 calls are [checked on every change](test/calls.txt).

It hasn't been used on a real set yet. Never use it for emergencies or in place of a radio, and get production's OK before you write down what's said on a real one.

## Help out

Tell it what it got wrong. [Here's how](CONTRIBUTING.md), no code needed.

MIT license. Made by [DoctorRigid](https://doctorrigid.com) with Claude. The show, the crew and the motel are made up. The picture at the top was made with AI.
