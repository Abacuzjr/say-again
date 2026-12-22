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

**It catches you up.** Type `away` when you step out and `back` when you return. You only see what changed.

**It adds up the day.** First roll, lunch, wrap, how many takes, and what's still open.

**It speaks Spanish.** Add `--lang es` and the answers come back in Spanish.

## The set radio dictionary

**[More than 120 things you'll hear on set, in plain English.](LINGO.md)** Martini, Abby, 10-1, stinger, bogey, honeywagon. If you're new to set, start there. You don't need the tool to use it.

## Listen to a real recording (experimental)

It can also turn radio audio into calls. This part needs [Python](https://python.org) 3.12 or newer and a one time download of about 480 MB. After that, no sound leaves your computer.

```
git clone https://github.com/Abacuzjr/say-again
cd say-again
pip install -r listen/requirements.txt
python listen/listen.py listen/sample.ogg | node bin/say-again.js --radio
```

Use your own recording in place of `listen/sample.ogg`, or `--mic` to listen live.

**How well does it hear?** Not well enough to rely on yet. I tested it on 30 calls it had never heard, read by computer voices and made to sound like a bad radio. It got 17 of 30 right. With more static, 13 of 30. Radios are hard: "Copy" comes out as "Puppy" and "Rolling" as "Really?" It fixes the mistakes it's sure about and skips the rest.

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

Already have speech to text? Send it one call per line and get one line of JSON back:

```
your-transcriber | npx github:Abacuzjr/say-again --json --crew "Dev,Rosa" --cast "Nora"
```

Start a line with a name, like `Rosa: Rolling`, to say who's talking.

## How it works

Reading the calls takes plain rules, no AI. It's instant and free, and the rules live in one file, [`src/engine.js`](src/engine.js). Only the listening part uses a speech model.

The catch is that it only knows the calls it's been taught. If it doesn't recognize one, it stays quiet.

## What it can't do yet

* It hasn't been used on a real radio or a real set, and live `--mic` listening is untested.
* It only understands English calls.
* It needs to know the crew's names ahead of time.
* When it's listening, it can't tell who is talking.

Never use it for emergencies or in place of a radio, and get production's OK before you record or transcribe a real set.

## Help out

Tell it what it got wrong. [Here's how](CONTRIBUTING.md), no code needed.

MIT license. Made by [DoctorRigid](https://doctorrigid.com) with Claude. The show, the crew and the motel are made up. The picture at the top and the voices in the sample were made with AI.
