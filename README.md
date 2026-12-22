![A hand holding a walkie talkie at a motel film set at night. The radio says "Hair needs her in 5." The answer reads "Bring Nora to hair."](docs/header.jpg)

# Say Again

**It understands film set walkie talkie calls and tells you what they mean.**

I work as a PA. On a shoot day the radio never stops, and if you miss one call you're behind. "Say again?" is what you ask when you didn't catch it. This is the answer.

![The tool playing a made up shoot day in a terminal](docs/demo.gif)

## Try it

You need [Node](https://nodejs.org) 20 or newer. There's nothing else to install.

**Watch a made up shoot day:**

```
npx github:Abacuzjr/say-again
```

**Type your own calls:**

```
npx github:Abacuzjr/say-again --type
```

**Test yourself.** Ten calls, four choices each:

```
npx github:Abacuzjr/say-again practice
```

**Look something up:**

```
npx github:Abacuzjr/say-again what is a stinger
```

## What it does

You say:

> Can I get eyes on Nora? Hair needs her in 5, and lunch got pushed to 1:30.

It hears two things:

* **Find Nora and bring to hair**, 5 minutes
* **Lunch moved to 1:30**

**It remembers.** When someone says "I have Nora," it knows who's on it. When she lands in hair, it checks it off. Say "strike that" and it takes it back.

**It does the math.** If lunch is at 1 and someone pushes it 30 minutes, it says 1:30.

**It knows what isn't an order.** "Are we rolling?" and "we're not moving on" don't change anything.

**It shows only what's yours.** Add `--for "hair and makeup"` and the sandbags disappear. Calls for the whole crew still come through.

**It catches you up.** In `--type`, enter `away` when you step out and `back` when you return. You only see what changed.

**It adds up the day.** First roll, lunch, wrap, how many takes, and what's still open.

**It explains the slang.** If a call isn't an order but it's set talk, like "hot points," it tells you what that means.

**It speaks Spanish.** Add `--lang es` and the board comes back in Spanish.

## New to set?

You don't need the tool for these.

* **[The set radio dictionary](LINGO.md).** More than 280 things you'll hear, in plain English.
* **[How to talk on the radio](RADIO.md).** What to say, when to say it, and when to stay quiet.
* **[The pocket card](docs/pocket-card.pdf).** The ones to learn first, on one page. Print it and fold it.

## Listen to a recording (experimental)

It can also turn radio audio into calls. This part needs [Python](https://python.org) 3.12 or newer and a one time download of about 480 MB. After that, no sound leaves your computer.

```
git clone https://github.com/Abacuzjr/say-again
cd say-again
pip install -r listen/requirements.txt
python listen/listen.py listen/sample.ogg --all | node bin/say-again.js --radio --crew "Dev,Mina" --cast "Nora,Elias"
```

Use your own recording in place of `listen/sample.ogg`, or `--mic` to listen live. Put your real crew's names in `--crew` and `--cast`. It helps a lot.

**How it hears.** Radios are rough. "Base camp" comes out as "race camp" and "Rolling" as "Really?" So it listens to each call three ways and keeps the one that makes sense. If none do, it tries set words that sound close. If it still isn't sure, it leaves the call alone.

**How well it works.** On 40 new calls, read by computer voices and made to sound like a radio:

| | Right | Wrong | Missed |
| --- | --- | --- | --- |
| Light static | 34 | 3 | 3 |
| Heavy static | 27 | 5 | 8 |

Those are first try scores, before fixing anything they turned up. It hasn't been tested on a real radio, so expect it to do worse there.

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

// one department at a time
sayAgain({ cast: ['Nora'], department: 'wardrobe' });
```

Already have speech to text? Send it one call per line and get one line of JSON back:

```
your-transcriber | npx github:Abacuzjr/say-again --json --crew "Dev,Rosa" --cast "Nora"
```

Start a line with a name, like `Rosa: Rolling`, to say who's talking.

## How it works

Reading the calls takes plain rules, no AI. It's instant and free, and the rules live in [`src/calls.js`](src/calls.js), [`src/actors.js`](src/actors.js) and [`src/engine.js`](src/engine.js). Only the listening part uses a speech model.

The catch is that it only knows the calls it's been taught. People say the same thing a hundred ways. In the last test, 48 typed calls it had never seen, it got 23 right. Most of the ones it missed got added, and more than 370 calls are now [checked on every change](test/calls.txt).

## What it can't do yet

* It hasn't been used on a real radio or a real set, and live `--mic` listening is untested.
* It only understands English calls.
* It needs to know the crew's names ahead of time.
* When it's listening, it can't tell who is talking.

Never use it for emergencies or in place of a radio, and get production's OK before you record or transcribe a real set.

## Help out

Tell it what it got wrong. [Here's how](CONTRIBUTING.md), no code needed.

MIT license. Made by [DoctorRigid](https://doctorrigid.com) with Claude. The show, the crew and the motel are made up. The picture at the top and the voices in the sample were made with AI.
