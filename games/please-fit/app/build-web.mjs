/* Copies the game into www/, with our own JavaScript obfuscated so the shipped
   code is hard to read, copy or mod. Source files stay readable in the repo;
   only the bundled copy is obfuscated. three.min.js is left as-is (already minified). */
import fs from 'fs';
import path from 'path';
import JO from 'javascript-obfuscator';

const SRC = path.resolve('..'), WWW = path.resolve('www');
const COPY = ['index.html', 'style.css', 'icon.png'];
const OBFUSCATE = ['voice.js', 'puzzle.js', 'words.js', 'story.js', 'sound.js', 'gore.js', 'block.js', 'world.js', 'share.js', 'film.js', 'game.js'];

// performance-safe but hard to read: rename locals, hide every string, self-defend, no console
const OPTS = {
  compact: true,
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,            // keep window.Game, World, Block, ... working across files
  transformObjectKeys: false,      // config objects are shared across files; keep keys intact
  controlFlowFlattening: false,    // keep the 60fps loop fast
  deadCodeInjection: false,
  numbersToExpressions: false,
  simplify: true,
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 1,
  splitStrings: true,
  splitStringsChunkLength: 8,
  selfDefending: true,
  disableConsoleOutput: true,
  unicodeEscapeSequence: false
};

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(path.join(WWW, 'js'), { recursive: true });
fs.mkdirSync(path.join(WWW, 'lib'), { recursive: true });

for (const f of COPY) fs.copyFileSync(path.join(SRC, f), path.join(WWW, f));
for (const f of ['three.min.js', 'rubik.woff2', 'rubik-wet-paint.woff2', 'FONTS-OFL.txt']) fs.copyFileSync(path.join(SRC, 'lib', f), path.join(WWW, 'lib', f));

let before = 0, after = 0;
const HOOKS = /\n\s*Object\.assign\(G, \{ start, S: \(\) => S, _: \{[^}]*\} \}\);/;
for (const f of OBFUSCATE) {
  let code = fs.readFileSync(path.join(SRC, 'js', f), 'utf8'); before += code.length;
  if (f === 'game.js' && !process.env.KEEP_HOOKS) { const had = HOOKS.test(code); code = code.replace(HOOKS, ''); console.log('  (stripped test/cheat hooks from game.js: ' + had + ')'); }
  const out = JO.obfuscate(code, { ...OPTS, identifiersPrefix: '_' + f.replace(/\W/g, '') + '_' }).getObfuscatedCode(); after += out.length;
  fs.writeFileSync(path.join(WWW, 'js', f), out);
  console.log(`  ${f}: ${(code.length / 1024).toFixed(0)}K -> ${(out.length / 1024).toFixed(0)}K`);
}
console.log(`obfuscated ${OBFUSCATE.length} files, ${(before / 1024).toFixed(0)}K -> ${(after / 1024).toFixed(0)}K`);
