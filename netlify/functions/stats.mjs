// Função do Netlify: estatísticas de jogo ao vivo pela API-Football (api-sports.io).
// A chave fica na variável de ambiente APIFOOTBALL_KEY e nunca aparece no navegador.
//
//   /api/stats          -> lista dos jogos do Brasileirão em andamento (id, times, minuto, placar)
//   /api/stats?id=123   -> estatísticas e lances de um jogo (ao vivo ou encerrado)
//   /api/stats?temporada=1 -> códigos de todos os jogos da temporada
//
// O plano grátis permite 100 consultas por dia. Por isso a lista fica guardada
// 5 minutos e cada jogo 4 minutos no Netlify: quem abrir o jogo nesse intervalo
// recebe a cópia guardada sem gastar consulta.

const BASE = "https://v3.football.api-sports.io";
const LEAGUE = "71"; // Brasileirão Série A na API-Football

const json = (obj, status = 200, secs = 0) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
      "netlify-cdn-cache-control": secs ? `public, s-maxage=${secs}` : "no-store",
    },
  });

export default async (req) => {
  const key = Netlify.env.get("APIFOOTBALL_KEY");
  if (!key) return json({ erro: "Falta a variável APIFOOTBALL_KEY no Netlify" }, 500);
  const q = new URL(req.url).searchParams;
  const id = q.get("id");
  const season = Netlify.env.get("TEMPORADA") || "2026";
  const get = async (path) => {
    const r = await fetch(BASE + path, { headers: { "x-apisports-key": key } });
    const d = await r.json().catch(() => ({}));
    const errs = d.errors && (Array.isArray(d.errors) ? d.errors : Object.values(d.errors));
    if (!r.ok || (errs && errs.length)) throw new Error(errs && errs.length ? errs.join(" · ") : `API-Football respondeu ${r.status}`);
    return d.response || [];
  };

  try {
    // jogos de um dia (o plano grátis não aceita buscar pela temporada 2026,
    // mas aceita por data): 1 consulta, guardada 7 dias se o dia já passou
    const dia = q.get("data");
    if (dia && /^\d{4}-\d{2}-\d{2}$/.test(dia)) {
      const L = (await get(`/fixtures?date=${dia}&timezone=UTC`)).filter((f) => String(f.league && f.league.id) === LEAGUE);
      const jogos = L.map((f) => ({ id: f.fixture.id, h: f.teams.home.name, a: f.teams.away.name, st: f.fixture.status.short }));
      const passado = dia < new Date().toISOString().slice(0, 10);
      return json({ at: new Date().toISOString(), jogos }, 200, passado ? 604800 : 600);
    }
    // lista da temporada inteira (só em planos pagos)
    if (q.get("temporada")) {
      const L = await get(`/fixtures?league=${LEAGUE}&season=${season}`);
      const jogos = L.map((f) => ({ id: f.fixture.id, h: f.teams.home.name, a: f.teams.away.name, st: f.fixture.status.short }));
      return json({ at: new Date().toISOString(), jogos }, 200, 86400);
    }
    if (!id) {
      // a API só aceita live=all ou vários ids (id-id); busca todos e filtra o Brasileirão
      const L = (await get(`/fixtures?live=all`)).filter((f) => String(f.league && f.league.id) === LEAGUE);
      const jogos = L.map((f) => ({
        id: f.fixture.id,
        h: f.teams.home.name,
        a: f.teams.away.name,
        min: f.fixture.status.elapsed,
        st: f.fixture.status.short,
        gh: f.goals.home,
        ga: f.goals.away,
      }));
      return json({ at: new Date().toISOString(), jogos }, 200, 300);
    }

    const [f] = await get(`/fixtures?id=${encodeURIComponent(id)}`);
    if (!f) return json({ erro: "Jogo não encontrado" }, 404);
    const homeId = f.teams.home.id;
    const stats = {};
    (f.statistics || []).forEach((t) => {
      const side = t.team.id === homeId ? "h" : "a";
      (t.statistics || []).forEach((s) => {
        stats[s.type] = stats[s.type] || { k: s.type, h: null, a: null };
        stats[s.type][side] = s.value;
      });
    });
    const eventos = (f.events || []).map((e) => ({
      min: e.time.elapsed,
      ext: e.time.extra,
      lado: e.team.id === homeId ? "h" : "a",
      tipo: e.type,
      det: e.detail,
      jog: e.player && e.player.name,
    }));
    return json(
      {
        at: new Date().toISOString(),
        id: f.fixture.id,
        min: f.fixture.status.elapsed,
        st: f.fixture.status.short,
        h: f.teams.home.name,
        a: f.teams.away.name,
        gh: f.goals.home,
        ga: f.goals.away,
        stats: Object.values(stats),
        eventos,
      },
      200,
      // jogo encerrado não muda mais: guarda 7 dias. Ao vivo: 4 minutos.
      ["FT", "AET", "PEN"].includes(f.fixture.status.short) ? 604800 : 240
    );
  } catch (e) {
    return json({ erro: String(e.message || e) }, 502);
  }
};

export const config = { path: "/api/stats" };
