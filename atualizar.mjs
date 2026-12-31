// Lê os inscritos do canal no YouTube e coloca o número no nome da sala do Discord.
const CANAL = "@xinagg";
const SERVIDOR = "BDG";
// Letras especiais: o Discord só deixa letra maiúscula e número "bonito" em sala de texto desse jeito.
const NUMEROS = [..."𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵"];
const montarNome = (total) =>
  `🔴┃𝗫𝗶𝗻𝗮・${[...String(total)].map((d) => NUMEROS[d]).join("")}・𝗶𝗻𝘀𝗰𝗿𝗶𝘁𝗼𝘀`;
// Reconhece a sala pelo nome bonito ou pelos nomes simples usados antes.
const EH_A_SALA = /𝗫𝗶𝗻𝗮.*𝗶𝗻𝘀𝗰𝗿𝗶𝘁𝗼𝘀$|^(inscritos|xina-maluco)-\d+$/u;
const TOKEN = process.env.DISCORD_TOKEN;

// Aceita "993 subscribers", "1K subscribers", "1.01K subscribers" e "1 thousand subscribers".
export function lerNumero(pagina) {
  const m =
    pagina.match(/"subscriberCountText":"([\d.,]+) ?([KMB]?) subscribers?"/) ??
    pagina.match(/"accessibilityLabel":"([\d.,]+) ?(K|M|B|thousand|million|billion)? subscribers?\b/);
  if (!m) throw new Error("Não achei o número de inscritos na página do YouTube");
  const vezes = { K: 1e3, T: 1e3, M: 1e6, B: 1e9 }[(m[2] ?? "").charAt(0).toUpperCase()] ?? 1;
  return Math.round(Number(m[1].replace(/,/g, "")) * vezes);
}

async function lerInscritos() {
  const r = await fetch(`https://www.youtube.com/${CANAL}/about`, {
    headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "en-US,en", Cookie: "SOCS=CAI" },
  });
  if (!r.ok) throw new Error(`YouTube respondeu ${r.status}`);
  return lerNumero(await r.text());
}

async function discord(caminho, opcoes = {}) {
  const r = await fetch(`https://discord.com/api/v10${caminho}`, {
    ...opcoes,
    headers: { Authorization: `Bot ${TOKEN}`, "Content-Type": "application/json" },
  });
  if (!r.ok) throw new Error(`Discord respondeu ${r.status}: ${await r.text()}`);
  return r.json();
}

const total = await lerInscritos();
console.log(`Inscritos agora: ${total}`);

if (!TOKEN) {
  console.log("Sem DISCORD_TOKEN: só testei a leitura, a sala não foi alterada.");
} else {
  const servidores = (await discord("/users/@me/guilds")).filter((s) => s.name.trim() === SERVIDOR);
  if (servidores.length !== 1) throw new Error(`Achei ${servidores.length} servidores chamados ${SERVIDOR}`);
  const salas = (await discord(`/guilds/${servidores[0].id}/channels`)).filter(
    (c) => c.type === 0 && EH_A_SALA.test(c.name),
  );
  if (salas.length !== 1) throw new Error(`Achei ${salas.length} salas de inscritos; precisa ser só uma`);
  const nome = montarNome(total);
  if (salas[0].name === nome) console.log("O número já está certo.");
  else {
    await discord(`/channels/${salas[0].id}`, { method: "PATCH", body: JSON.stringify({ name: nome }) });
    console.log(`Sala atualizada: ${salas[0].name} -> ${nome}`);
  }
}
