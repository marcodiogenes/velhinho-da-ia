// Publica no Instagram, pela API oficial, o próximo post aprovado cuja hora já chegou.
// node automacao/publicar.mjs            -> ensaio: mostra o que faria, não publica
// node automacao/publicar.mjs --publicar -> publica de verdade
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const valendo = process.argv.includes('--publicar');
const { IG_TOKEN, IG_ID, MIDIA_URL } = process.env;
const API = process.env.IG_API || 'https://graph.instagram.com/v27.0';
const ESPERA = Number(process.env.ESPERA_MS || 15000);
const agora = process.env.AGORA ? new Date(process.env.AGORA) : new Date();
const arqLog = join(raiz, 'conteudo/publicados.json');
const publicados = existsSync(arqLog) ? JSON.parse(readFileSync(arqLog, 'utf8')) : {};
const posts = JSON.parse(readFileSync(join(raiz, 'conteudo/posts.json'), 'utf8'));
const texto = p => `${p.legenda}\n\n${p.tags}`.trim();
const quando = p => new Date(`${p.data}T${p.hora}:00-03:00`); // horário de Brasília

async function api(metodo, caminho, dados = {}) {
  const corpo = new URLSearchParams(dados);
  const url = `${API}/${caminho}` + (metodo === 'GET' && corpo.size ? `?${corpo}` : '');
  const r = await fetch(url, { method: metodo, headers: { Authorization: `Bearer ${IG_TOKEN}` }, ...(metodo === 'POST' ? { body: corpo } : {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`Instagram recusou ${metodo} ${caminho.split('?')[0]}: ${j.error?.message || r.status}`);
  return j;
}
async function pronto(id) {
  for (let i = 0; i < 20; i++) {
    const { status_code: s } = await api('GET', id, { fields: 'status_code' });
    if (s === 'FINISHED') return;
    if (s === 'ERROR' || s === 'EXPIRED') throw new Error(`A mídia ${id} falhou: ${s}`);
    await new Promise(r => setTimeout(r, ESPERA));
  }
  throw new Error('O Instagram demorou demais para processar a mídia.');
}
function validar(p, fotos) {
  if (!fotos.length) throw new Error(`${p.id}: sem imagens. Rode gerar-imagens.mjs.`);
  if (fotos.length > 20) throw new Error(`${p.id}: carrossel aceita até 20 itens.`);
  if (texto(p).length > 2200) throw new Error(`${p.id}: legenda passa de 2.200 caracteres.`);
}

async function principal() {
  const p = posts.filter(p => p.aprovado === true && !publicados[p.id] && quando(p) <= agora).sort((a, b) => quando(a) - quando(b))[0];
  if (!p) return console.log('Nada aprovado para publicar agora.');
  const pasta = join(raiz, 'midia', p.id);
  const fotos = existsSync(pasta) ? readdirSync(pasta).filter(f => f.endsWith('.jpg')).sort() : [];
  validar(p, fotos);
  console.log(`${valendo ? 'Publicando' : 'ENSAIO, publicaria'}: ${p.id} (${fotos.length} imagens)`);
  if (!valendo) return;
  if (!IG_TOKEN || !IG_ID || !MIDIA_URL) throw new Error('Faltam IG_TOKEN, IG_ID ou MIDIA_URL.');

  // Se uma execução anterior publicou e caiu antes de anotar, não publica de novo.
  const recentes = await api('GET', `${IG_ID}/media`, { fields: 'id,caption', limit: '25' });
  const repetido = (recentes.data || []).find(m => (m.caption || '').trim() === texto(p));
  let id = repetido?.id;
  if (!id) {
    const urls = fotos.map(f => `${MIDIA_URL.replace(/\/$/, '')}/${p.id}/${f}`);
    // O rótulo de IA vai só no item principal. Ligue com "feitoComIA": true quando a imagem exigir.
    const rotulo = p.feitoComIA ? { is_ai_generated: 'true' } : {};
    let pai;
    if (urls.length === 1) pai = await api('POST', `${IG_ID}/media`, { image_url: urls[0], caption: texto(p), ...rotulo });
    else {
      const filhos = [];
      for (const u of urls) { const c = await api('POST', `${IG_ID}/media`, { image_url: u, is_carousel_item: 'true' }); await pronto(c.id); filhos.push(c.id); }
      pai = await api('POST', `${IG_ID}/media`, { media_type: 'CAROUSEL', children: filhos.join(','), caption: texto(p), ...rotulo });
    }
    await pronto(pai.id);
    id = (await api('POST', `${IG_ID}/media_publish`, { creation_id: pai.id })).id;
  }
  publicados[p.id] = { id, em: agora.toISOString() };
  writeFileSync(arqLog, JSON.stringify(publicados, null, 1) + '\n');
  console.log(repetido ? 'Já estava no ar, só anotei.' : `No ar: ${id}`);
}
principal().catch(e => { console.error(e.message); process.exit(1); });
