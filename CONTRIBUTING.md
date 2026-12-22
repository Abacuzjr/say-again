# Help out

**The best thing you can send is a call it got wrong.** [Open an issue](https://github.com/Abacuzjr/say-again/issues/new/choose) with what was said and what it should have meant. You don't need to write any code.

Change the names first. Don't share anything from a real production.

## If you do write code

1. Clone the repo. There is nothing to install.
2. Add the call to `test/engine.test.js` with the answer you expect, then run `npm test` and watch it fail.
3. Fix it in `src/engine.js` and run `npm test` again.

**Adding a word to the dictionary:** edit `src/lingo.js`, then run `npm run lingo` to update the page.

**Adding a language:** copy the `en` block in `src/words.js`, translate it, and run `npm test`.

By sending a change, you agree it can be shared under the MIT license.
