# Say Again

Film set radio chatter, turned into a board anyone can catch up on.

![Say Again showing a set that is moving on, with one open call](docs/screenshot.png)

On a shoot day the radio never stops. Miss one call and you're behind. Say Again listens to calls like this:

> Can I get eyes on talent? Hair needs her in 5, and lunch got pushed to 1:30.

and puts this on the board:

* **Find talent and bring to hair**, by 10:10
* **Lunch moved to 1:30**

Step away, come back, and it tells you only what changed. The board reads in English or Spanish.

## Try it

Open [say-again-dun.vercel.app](https://say-again-dun.vercel.app) and press **Play the day** to run a made up shoot day. Type or say your own call to see what it does with it. **Use a blank board** starts an empty one with your own crew names.

To run it yourself you need [Node](https://nodejs.org):

```
git clone https://github.com/Abacuzjr/say-again
cd say-again
npm start
```

The first start downloads a small web server. There is no build step, and any static host works.

## How it works

* `src/engine.js` reads a call and decides what changed. It uses plain rules, not AI, so it's free, instant and works offline.
* `src/words.js` holds every word the board can say, in each language.
* `src/day.js` is the made up shoot day.
* `src/app.js` draws the page.

Voice uses the speech recognition built into your browser. Some browsers send that audio to their maker to turn it into text. Browsers without it can still type calls.

## What it can't do yet

* **It hasn't been tested on a real radio.** Leaving the mic on next to a speaker, or feeding a radio into your computer's audio input, should work in theory. Radio noise will make it mishear.
* It can't tell who is talking on a live mic, so every live call shows up as "You."
* It only understands calls made in English.
* Everything lives in one browser tab. Reload and the board is gone.

Don't use it for emergencies or in place of a radio. Get production's permission before listening to a real set.

## Help out

The most useful thing you can send is a call it got wrong. Open an issue with what was said and what the board should have shown. Leave out real names and anything from a real production.

To add set talk, edit `src/engine.js` and add a test. To add a language, copy the `en` block in `src/words.js` and translate it. Run the tests with `npm test`.

## License

MIT. The Archivo typeface is under the SIL Open Font License, in `fonts/OFL.txt`.

Made by [DoctorRigid](https://doctorrigid.com), with Claude.
