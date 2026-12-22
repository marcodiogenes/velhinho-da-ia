// Transforma conteudo/posts.json em imagens JPG 1080x1350 na pasta midia/.
// Uso no Mac: node automacao/gerar-imagens.mjs [id-do-post]
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const mascote = readFileSync(join(raiz, 'marca/mascote.svg'), 'utf8');
const rodar = promisify(execFile);
const tmp = mkdtempSync(join(tmpdir(), 'velhinho-'));
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');

const css = `@import url('https://fonts.googleapis.com/css2?family=Lilita+One&family=Figtree:wght@500;700&display=block');
*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;overflow:hidden;position:relative;font:500 60px/1.34 Figtree,Arial,sans-serif;padding:92px 84px}
h1{font:400 116px/1.02 'Lilita One',Impact,sans-serif;text-wrap:balance}
p{margin-top:42px;max-width:900px}
.x{margin-top:50px;background:#fff;color:#1C1512;border-radius:44px 44px 44px 8px;padding:48px 52px}
svg{position:absolute}footer{position:absolute;left:84px;bottom:66px;font-size:33px;font-weight:700}
.capa{background:#F2452D;color:#fff}.capa h1{font-size:128px;line-height:.98}.capa p{font-size:52px;margin-top:30px}.capa svg{width:690px;right:24px;bottom:0}
.capa.faz{background:#FFD5CC;color:#1C1512}.capa.caixa{background:#FFC533;color:#1C1512}
.claro{background:#fff;color:#1C1512}.claro .x{background:#FFD5CC}.rosa{background:#FFD5CC;color:#1C1512}
.claro svg,.rosa svg{width:430px;right:30px;bottom:0}
.fim{background:#1F3FD6;color:#fff}.fim h1{font-size:116px}.fim div{position:absolute;left:0;right:0;bottom:0;height:730px;background:#F2452D}.fim svg{width:640px;right:40px;bottom:0}`;

function pagina(post, s, i) {
  const n = post.slides.length;
  const tipo = i === 0 ? 'capa' : i === n - 1 ? 'fim' : i % 2 ? 'claro' : 'rosa';
  const rodape = i === 0 ? esc(post.serie) : i === n - 1 ? 'Velhinho da IA' : `${i + 1} de ${n}`;
  return `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><style>${css}</style><body class="${tipo} ${{ 'Faz comigo': 'faz', 'Caixa de ferramentas': 'caixa' }[post.serie] || ''}"><h1>${esc(s.t)}</h1>` +
    (s.b ? `<p>${esc(s.b)}</p>` : '') + (s.x ? `<div class="x">${esc(s.x)}</div>` : '') +
    (tipo === 'fim' ? '<div></div>' : '') + mascote + `<footer>${rodape}</footer></body></html>`;
}

let n = 0;
async function foto(html, saida, w = 1080, h = 1350) {
  const base = join(tmp, String(n++)), f = base + '.html', png = base + '.png';
  writeFileSync(f, html);
  await rodar(CHROME, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', `--user-data-dir=${base}-perfil`,
    `--window-size=${w},${h}`, '--virtual-time-budget=6000', `--screenshot=${png}`, pathToFileURL(f).href], { timeout: 60000 });
  await rodar('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '88', png, '--out', saida]);
  rmSync(base + '-perfil', { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

const so = process.argv[2];
const posts = JSON.parse(readFileSync(join(raiz, 'conteudo/posts.json'), 'utf8')).filter(p => !so || p.id === so);
if (!posts.length) { console.error('Nenhum post com esse id.'); process.exit(1); }
const fila = [];
for (const p of posts) {
  const pasta = join(raiz, 'midia', p.id);
  rmSync(pasta, { recursive: true, force: true }); mkdirSync(pasta, { recursive: true });
  p.slides.forEach((s, i) => fila.push(() => foto(pagina(p, s, i), join(pasta, String(i + 1).padStart(2, '0') + '.jpg'))));
}
if (!so) fila.push(() => foto(`<!DOCTYPE html><meta charset="utf-8"><style>*{margin:0}body{width:1080px;height:1080px;overflow:hidden;background:#F2452D;position:relative}svg{position:absolute;width:900px;left:90px;bottom:0}</style>${mascote}`, join(raiz, 'marca/avatar.jpg'), 1080, 1080));
const total = fila.length;
await Promise.all(Array.from({ length: 6 }, async () => { while (fila.length) await fila.shift()(); }));
console.log(`Pronto: ${total} imagens.`);
rmSync(tmp, { recursive: true, force: true });
