# Help out

**The best thing you can send is a call it got wrong.** [Open an issue](https://github.com/Abacuzjr/say-again/issues/new/choose) with what was said and what it should have meant. You don't need to write any code.

Change the names first. Don't share anything from a real production.

## If you do write code

1. Clone the repo. There is nothing to install.
2. Add the call to `test/calls.txt` with the answer you expect, then run `npm test` and watch it fail. Put `>` between calls to test a few in a row.
3. Fix it and run `npm test` again. If it's a new way to say something it already knows, add it to `src/plainly.js`. If it's a new kind of call, add it to `src/calls.js`, or `src/actors.js` if it's about an actor.

**Fixing a translation:** the words are in `src/lang/`. If you speak Spanish, French or Italian and work on sets, we'd love your eyes on it. To add a language, copy one of those files and add it to `LANGS` in `src/index.js`.

**Adding a word to the dictionary:** edit `src/lingo.js`, then run `npm run lingo` to update the page. If it's on the pocket card, print `docs/pocket-card.html` to `docs/pocket-card.pdf` too.

By sending a change, you agree it can be shared under the MIT license.
