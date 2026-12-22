![A hand holding a walkie talkie at a motel film set at night. The radio says "Hair needs her in 5." The answer reads "Bring Nora to hair."](docs/header.jpg)

# Say Again

**It understands film set walkie talkie calls and tells you what they mean.**

I work as a PA. On a shoot day the radio never stops, and if you miss one call you're behind. "Say again?" is what you ask when you didn't catch it. This is the answer.

![The tool playing a made up shoot day in a terminal](docs/demo.gif)

## Try it

You need [Node](https://nodejs.org) 20 or newer.

```
npx github:Abacuzjr/say-again
```

That plays a made up shoot day. To type your own calls:

```
npx github:Abacuzjr/say-again --type
```

## What it does

You say:

> Can I get eyes on Nora? Hair needs her in 5, and lunch got pushed to 1:30.

It hears two things:

* **Find Nora and bring to hair**, 5 minutes
* **Lunch moved to 1:30**

It remembers, too. When someone says "I have Nora," it knows who's on it. When she lands in hair, it checks it off. It keeps track of what's open, who has it, where people are and what the camera is doing.

It answers in English or Spanish. Add `--lang es` for Spanish.

New to set? Start with the **[set radio dictionary](LINGO.md)**.

## Use it in your own project

```js
import { sayAgain } from 'say-again';

const radio = sayAgain({ crew: ['Dev', 'Rosa'], cast: ['Nora'] });

radio.hear('Hair needs Nora in 5', { speaker: 'Rosa' });
// strips: [{ status: 'new', say: 'Bring Nora to hair', minutes: 5, departments: ['talent', 'hair and makeup'], ... }]

radio.board();
// everything still open, where people are, and what the set is doing
```

Install it with `npm install github:Abacuzjr/say-again`.

**Connecting a real radio:** this reads words, not sound. Run any speech to text program and send it the lines. One call goes in, one line of JSON comes out.

```
your-transcriber | npx github:Abacuzjr/say-again --json --crew "Dev,Rosa" --cast "Nora"
```

Start a line with a name, like `Rosa: Rolling`, to say who's talking.

## How it works

Plain rules, no AI. It's instant and free, it runs on your computer, and nothing you type is sent anywhere. The rules live in one file, [`src/engine.js`](src/engine.js).

The catch is that it only knows the calls it's been taught. When it doesn't understand, it says nothing instead of guessing.

## What it can't do yet

* It hasn't been tested on a real radio or a real set.
* It only understands English calls.
* It needs to know the crew's names ahead of time.

Never use it for emergencies or in place of a radio, and get production's OK before you transcribe a real set.

## Help out

Tell it what it got wrong. [Here's how](CONTRIBUTING.md), no code needed.

MIT license. Made by [DoctorRigid](https://doctorrigid.com) with Claude. The show, the crew and the motel are made up, and the picture at the top was made with AI.
