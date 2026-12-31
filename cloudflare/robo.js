// Versão do robô para o Cloudflare: roda no horário marcado e põe os inscritos no nome da sala.
const CANAL = "UC-D5TqiWuSSzKV_9pRIO-eA"; // @xinagg
const SALA = "1587962106165207183";
const NUMEROS = [..."𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵"];
const montarNome = (total) =>
  `🔴┃𝗫𝗶𝗻𝗮・${[...String(total)].map((d) => NUMEROS[d]).join("")}・𝗶𝗻𝘀𝗰𝗿𝗶𝘁𝗼𝘀`;

// Aceita "993 subscribers", "1K subscribers", "1.01 thousand subscribers"...
const INSCRITOS = /"([\d.,]+) ?(K|M|B|thousand|million|billion)? subscribers?\b/;

export function lerNumero(texto) {
  const m = texto.match(INSCRITOS);
  if (!m) return null;
  const vezes = { K: 1e3, T: 1e3, M: 1e6, B: 1e9 }[(m[2] ?? "").charAt(0).toUpperCase()] ?? 1;
  return Math.round(Number(m[1].replace(/,/g, "")) * vezes);
}

// Pede só o cabeçalho do canal (uns 8 KB em vez de 900 KB), para caber no plano grátis.
async function lerInscritos() {
  const r = await fetch("https://www.youtube.com/youtubei/v1/browse?prettyPrint=false&fields=header", {
    method: "POST",
    headers: { "User-Agent": "Mozilla/5.0", "Content-Type": "application/json" },
    body: JSON.stringify({
      context: { client: { clientName: "WEB", clientVersion: "2.20261201.01.00", hl: "en", gl: "US" } },
      browseId: CANAL,
    }),
  });
  if (!r.ok) throw new Error(`YouTube respondeu ${r.status}`);
  const total = lerNumero(await r.text());
  if (total === null) throw new Error("Não achei o número de inscritos na resposta do YouTube");
  return total;
}

async function discord(token, opcoes = {}) {
  const r = await fetch(`https://discord.com/api/v10/channels/${SALA}`, {
    ...opcoes,
    headers: {
      Authorization: `Bot ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "DiscordBot (https://github.com/ChoCkyTV/robo-inscritos, 1.0)",
    },
  });
  if (!r.ok) throw new Error(`Discord respondeu ${r.status}: ${await r.text()}`);
  return r.json();
}

export async function atualizar(token) {
  if (!token) throw new Error("Falta a chave DISCORD_TOKEN");
  const nome = montarNome(await lerInscritos());
  const sala = await discord(token);
  if (sala.name === nome) return console.log(`O número já está certo: ${nome}`);
  await discord(token, { method: "PATCH", body: JSON.stringify({ name: nome }) });
  console.log(`Sala atualizada: ${sala.name} -> ${nome}`);
}

export default {
  async scheduled(evento, env) {
    await atualizar(env.DISCORD_TOKEN);
  },
};
