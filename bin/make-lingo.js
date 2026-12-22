import { writeFileSync } from 'node:fs';
import { FIRST, LINGO, terms } from '../src/lingo.js';
const slug = s => s.toLowerCase().replace(/ /g, '-');
writeFileSync(new URL('../LINGO.md', import.meta.url), `# Set radio dictionary

${terms().length} things you'll hear on a film set, in plain English.

${Object.keys(LINGO).map(g => `[${g}](#${slug(g)})`).join(' | ')}

Sets in different cities say things differently. Something wrong or missing? [Tell us](CONTRIBUTING.md), no code needed.

${Object.entries(LINGO).map(([g, list]) => `## ${g}\n\n| You hear | It means |\n| --- | --- |\n${list.map(([t, m]) => `| **${t}** | ${m} |`).join('\n')}`).join('\n\n')}

<sub>This page is made from [src/lingo.js](src/lingo.js).</sub>
`);

// The pocket card. Open docs/pocket-card.html and print it to make docs/pocket-card.pdf.
const find = t => terms().find(x => x.term === t) || (() => { throw new Error(`Not in the dictionary: ${t}`); })();
const list = names => `<dl>${names.map(find).map(t => `<div><dt>${t.term}</dt><dd>${t.means}</dd></div>`).join('')}</dl>`;
writeFileSync(new URL('../docs/pocket-card.html', import.meta.url), `<!doctype html><html lang="en"><meta charset="utf-8"><title>Set radio pocket card</title>
<style>
@page{size:letter landscape;margin:0}*{box-sizing:border-box;margin:0}
body{width:11in;height:8.5in;padding:.4in .45in .3in;font:8.6pt/1.27 "Archivo","Helvetica Neue",Arial,sans-serif;color:#000;background:#fff}
header{display:flex;justify-content:space-between;align-items:baseline;border-bottom:3px solid #000;padding-bottom:.07in;margin-bottom:.12in}
h1{font-size:20pt;line-height:1;font-weight:800}header p{font-size:9.5pt}
main{columns:4;column-gap:.26in;height:7.05in;column-fill:auto}
h2{font-size:11pt;font-weight:800;margin:0 0 .04in;break-after:avoid}section{margin-bottom:.13in}
dl div{break-inside:avoid;padding:.022in 0;border-bottom:.5pt solid #bbb}dt{font-weight:700}dd{color:#222}
ol{padding-left:.17in}li{padding:.018in 0}footer{font-size:8pt;margin-top:.06in}
</style>
<header><h1>Set radio pocket card</h1><p>What they say, and what it means.</p></header>
<main><section><h2>How to talk on it</h2><ol><li>Listen first.</li><li>Press, wait a second, then talk.</li><li>Say who you are and who you want.</li><li>Keep it short.</li><li>Heard it? Say "copy."</li><li>Long talk? Go to 2.</li><li>Never talk while they're rolling.</li></ol></section>
${Object.entries(FIRST).map(([h, names]) => `<section><h2>${h}</h2>${list(names)}</section>`).join('\n')}</main>
<footer>Fold it in four. The full list: github.com/Abacuzjr/say-again</footer></html>
`);
