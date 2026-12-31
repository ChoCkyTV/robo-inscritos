// Versão do robô para o Cloudflare: roda no horário marcado e põe os inscritos no nome da sala.
const PAGINA = "https://www.youtube.com/@xinagg";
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

// Lê a página aos pedaços e para assim que acha o número, para gastar pouco processamento.
async function lerInscritos() {
  const r = await fetch(PAGINA, {
    headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "en-US,en", Cookie: "SOCS=CAI" },
  });
  if (!r.ok) throw new Error(`YouTube respondeu ${r.status}`);
  const leitor = r.body.getReader();
  const decodificador = new TextDecoder();
  let sobra = "";
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) throw new Error("Não achei o número de inscritos na página do YouTube");
    const texto = sobra + decodificador.decode(value, { stream: true });
    const total = lerNumero(texto);
    if (total !== null) {
      await leitor.cancel();
      return total;
    }
    sobra = texto.slice(-100);
  }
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
