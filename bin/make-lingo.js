import { writeFileSync } from 'node:fs';
import { LINGO, terms } from '../src/lingo.js';
const slug = s => s.toLowerCase().replace(/ /g, '-');
writeFileSync(new URL('../LINGO.md', import.meta.url), `# Set radio dictionary

${terms().length} things you'll hear on a film set, in plain English.

${Object.keys(LINGO).map(g => `[${g}](#${slug(g)})`).join(' | ')}

Sets in different cities say things differently. Something wrong or missing? [Tell us](CONTRIBUTING.md), no code needed.

${Object.entries(LINGO).map(([g, list]) => `## ${g}\n\n| You hear | It means |\n| --- | --- |\n${list.map(([t, m]) => `| **${t}** | ${m} |`).join('\n')}`).join('\n\n')}

<sub>This page is made from [src/lingo.js](src/lingo.js).</sub>
`);
