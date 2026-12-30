/* UNDERZ — CHARACTER MANAGER
 * Cria e mantém todos os personagens: artistas, profissionais, família, amigos,
 * interesses românticos e pessoas conhecidas pelo caminho. Também simula a
 * vida autônoma dos artistas (lançar, crescer, cair, assinar, brigar, sumir).
 *
 * Preparado para artistas reais autorizados: todo personagem tem
 * `kind` ('fictional' | 'real') e `limits` (temas narrativos proibidos).
 * O Event Manager consulta Chars.allows(id, tag) antes de envolver alguém.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  const SKINS = ['#f1c7a5', '#e0a87e', '#c98b5e', '#a86b43', '#8a5232', '#6b3e24', '#4a2a18'];
  const HAIRS = ['#111', '#2b1a10', '#4a2c17', '#7a4a22', '#c9a15a', '#b33', '#ddd', '#5bffb0', '#c45cff', '#ffd23f'];
  const TOPS = ['#111', '#e8e8e8', '#ff6f3c', '#c6ff3d', '#4ad3ff', '#c45cff', '#ffd23f', '#7a1f2b', '#1d4fbf', '#3a3a3a', '#ff4d6d'];
  const VALUES = ['rua', 'comercial', 'consciente', 'festa', 'arte'];

  const Chars = {
    SKINS, HAIRS, TOPS,

    randLook(g) {
      return {
        skin: U.pick(SKINS), hair: U.pick(HAIRS.slice(0, g === 'f' ? 10 : 8)), hs: U.ri(0, g === 'f' ? 5 : 4),
        top: U.pick(TOPS), acc: U.ri(0, 4), g,
      };
    },
    randTraits() {
      return { temper: U.r(), loyalty: U.r(), ambition: U.r(), humor: U.r(), jealousy: U.r(), generosity: U.r() };
    },
    randPerson(g) {
      g = g || U.pick(['m', 'f', 'm', 'f', 'n']);
      const pool = UZ.DATA.names[g === 'n' ? U.pick(['m', 'f', 'n']) : g];
      return { first: U.pick(pool), sur: U.pick(UZ.DATA.names.sur), g };
    },

    /** ninguém repete nome na campanha: o segundo Felipe chega com sobrenome */
    nomeLivre(nome) {
      const x = new Set(Object.values(UZ.S().chars).map((c) => c.nome));
      let t = nome;
      for (let i = 0; i < 80 && x.has(t); i++) t = nome.split(' ')[0] + ' ' + U.pick(UZ.DATA.names.sur) + (i > 40 ? ' ' + U.pick(UZ.DATA.names.sur) : '');
      return t;
    },
    make(o) {
      const S = UZ.S();
      const id = o.id || U.uid('ch');
      const c = Object.assign({
        id, kind: 'fictional', limits: null, nome: '', g: 'm', age: U.ri(19, 34), role: 'local', sub: '', zone: U.pick(Object.keys(UZ.DATA.zones)),
        traits: Chars.randTraits(), values: U.pick(VALUES), romanceable: false, look: null, bio: '', interests: [],
      }, o);
      if (['pessoa', 'contato', 'amigo', 'familia'].includes(c.role)) c.nome = Chars.nomeLivre(c.nome);
      if (c.age < 18) c.romanceable = false; // romance só entre adultos
      if (!c.look) c.look = Chars.randLook(c.g);
      S.chars[id] = c;
      return c;
    },
    get: (id) => UZ.S().chars[id],
    name: (id) => (id === 'player' ? UZ.S().player.artName : (UZ.S().chars[id] || {}).nome || '???'),
    allows(id, tag) {
      const c = Chars.get(id);
      if (!c || c.kind !== 'real') return true;
      return !(c.limits || []).includes(tag);
    },
    artists(filter) {
      const all = Object.values(UZ.S().chars).filter((c) => c.art);
      return filter ? all.filter(filter) : all;
    },
    activeArtists() { return Chars.artists((c) => c.art.status !== 'aposentado'); },
    pros(role) { return Object.values(UZ.S().chars).filter((c) => c.pro && (!role || c.pro.role === role)); },

    artistPop(c) { return UZ.Attr.popFromFans(c.art.fans, c.art.buzz || 0); },
    artistInf(c) {
      const a = c.art;
      return UZ.Attr.influence({ pop: Chars.artistPop(c), resp: a.resp, skill: a.skill, life: a.ls, well: 60 });
    },
    tierName(c) {
      const p = Chars.artistPop(c);
      if (p >= 75) return 'Lenda';
      if (p >= 60) return 'Estrela';
      if (p >= 45) return 'Consolidado';
      if (p >= 30) return 'Em ascensão';
      if (p >= 18) return 'Underground';
      return 'Desconhecido';
    },

    // ---------- geração inicial do mundo ----------
    generateWorld() {
      const S = UZ.S();
      // gravadoras, MOBs e marcas
      UZ.DATA.labels.forEach((l) => { S.orgs[l.id] = Object.assign({ type: 'label', roster: [], npc: true }, U.clone(l)); });
      UZ.DATA.mobs.forEach((m) => { S.orgs[m.id] = Object.assign({ type: 'mob', members: [], leader: null, rep: U.ri(20, 60), npc: true, founded: -U.ri(200, 2000) }, U.clone(m)); });
      UZ.DATA.brands.forEach((b) => { S.orgs[b.id] = Object.assign({ type: 'brand', npc: true }, U.clone(b)); });

      // artistas: hierarquia sorteada por campanha
      const names = U.shuffle(UZ.DATA.artistNames);
      const tiers = [
        { n: 5, fans: [1.2e6, 4e6], resp: [62, 92], skill: [72, 92], ls: [55, 90], act: [70, 130] },
        { n: 12, fans: [2.5e5, 1.2e6], resp: [45, 85], skill: [60, 85], ls: [40, 80], act: [45, 90] },
        { n: 25, fans: [4e4, 2.5e5], resp: [35, 78], skill: [45, 76], ls: [25, 65], act: [35, 75] },
        { n: 35, fans: [4e3, 4e4], resp: [20, 65], skill: [30, 66], ls: [12, 50], act: [30, 70] },
        { n: 37, fans: [300, 4e3], resp: [8, 50], skill: [18, 55], ls: [5, 35], act: [30, 80] },
      ];
      let i = 0;
      tiers.forEach((t, ti) => {
        for (let k = 0; k < t.n && i < names.length; k++, i++) {
          const [nome, g, style] = names[i].split('|');
          const fans = Math.round(Math.exp(U.rf(Math.log(t.fans[0]), Math.log(t.fans[1]))));
          let resp = U.rf(...t.resp);
          if (style === 'boombap') resp += 6;
          if (style === 'funkrap' || style === 'trap') resp -= 4;
          Chars.makeArtist({ nome, g, style, fans, resp: U.clamp(resp, 3, 95), skill: U.rf(...t.skill), ls: U.rf(...t.ls), activity: U.ri(...t.act), tier: ti, age: ti === 0 ? U.ri(28, 44) : ti >= 3 ? U.ri(17, 27) : U.ri(21, 36) });
        }
      });

      // contratos iniciais
      const arts = Chars.artists().sort((a, b) => b.art.fans - a.art.fans);
      arts.forEach((c) => {
        const pop = Chars.artistPop(c);
        const ok = Object.values(S.orgs).filter((o) => o.type === 'label' && pop >= o.req.pop - 8 && c.art.resp >= o.req.resp - 15);
        if (ok.length && U.chance(pop > 50 ? 0.75 : pop > 30 ? 0.45 : 0.18)) {
          const l = U.pick(ok);
          c.art.labelId = l.id; l.roster.push(c.id);
        }
      });
      // MOBs: 3–7 integrantes por coletivo, preferindo zona e vibe
      const free = U.shuffle(arts.filter((c) => c.art.tier >= 1));
      Object.values(S.orgs).filter((o) => o.type === 'mob').forEach((m) => {
        const want = U.ri(3, 7);
        const cand = free.filter((c) => !c.art.mobId && (c.zone === m.zone || U.chance(0.25)) && Chars.artistPop(c) >= m.req.pop - 6);
        cand.slice(0, want).forEach((c) => { c.art.mobId = m.id; m.members.push(c.id); });
        if (m.members.length) {
          m.leader = m.members.slice().sort((a, b) => S.chars[b].art.fans - S.chars[a].art.fans)[0];
        }
      });
      // rivalidades e alianças entre NPCs
      for (let k = 0; k < 14; k++) {
        const a = U.pick(arts), b = U.pick(arts);
        if (a !== b && !a.art.rivals.includes(b.id)) { a.art.rivals.push(b.id); b.art.rivals.push(a.id); }
      }
      for (let k = 0; k < 40; k++) {
        const a = U.pick(arts), b = U.pick(arts);
        if (a !== b && !a.art.allies.includes(b.id) && !a.art.rivals.includes(b.id)) { a.art.allies.push(b.id); b.art.allies.push(a.id); }
      }
      // profissionais
      UZ.DATA.pros.forEach((p) => {
        const real = Chars.randPerson(p.g);
        Chars.make({ nome: p.nome, g: p.g, role: 'pro', sub: p.role, age: U.ri(22, 48), zone: U.pick(['oeste', 'centro', 'sul', 'leste', 'norte']), realName: real.first + ' ' + real.sur, pro: { role: p.role, skill: p.skill, price: p.price, styles: p.styles || [], trait: p.trait, minPop: p.minPop || 0, minResp: p.minResp || 0, busy: 0 } });
      });
      // pessoas para conhecer em rolês (interesses românticos e contatos)
      for (let k = 0; k < 14; k++) Chars.makeRomancePool();
    },

    makeArtist(o) {
      const real = Chars.randPerson(o.g);
      const c = Chars.make({
        nome: o.nome, g: o.g, age: o.age || U.ri(18, 32), role: 'artist', zone: o.zone || U.pick(Object.keys(UZ.DATA.zones)),
        realName: real.first + ' ' + real.sur, values: o.style === 'boombap' ? U.pick(['rua', 'consciente', 'arte']) : o.style === 'experimental' ? 'arte' : U.pick(['comercial', 'festa', 'rua']),
        romanceable: U.chance(0.12),
        art: {
          style: o.style, fans: o.fans, resp: o.resp, skill: o.skill, ls: o.ls, buzz: 0, tier: o.tier, activity: o.activity,
          next: o.next != null ? o.next : U.ri(0, o.activity), labelId: null, mobId: null, songs: 0, catalog: 0, lastRelease: -U.ri(10, 120),
          status: 'ativo', rivals: [], allies: [], battle: o.style === 'boombap' ? U.ri(20, 70) : U.ri(0, 40), wins: 0, awards: [], born: UZ.S().time.day,
        },
      });
      // catálogo pré-existente (para Musicton ter história desde o dia 1)
      const n = o.tier <= 1 ? U.ri(3, 5) : U.ri(1, 3);
      for (let k = 0; k < n; k++) UZ.Music.npcRelease(c, { day: -U.ri(5, 420), silent: true });
      return c;
    },

    /** o personagem combina com o interesse romântico do jogador? */
    likes(c) {
      const pref = (UZ.S().player && UZ.S().player.romPref) || 'a';
      if (!c) return false;
      return pref === 'a' || c.g === pref;
    },
    prefGender() {
      const pref = (UZ.S().player && UZ.S().player.romPref) || 'a';
      return pref === 'a' ? U.pick(['m', 'f', 'm', 'f', 'n']) : pref;
    },
    /** alguém novo (ou ainda não conhecido) que pode virar romance */
    makeCrush() {
      const pool = Object.values(UZ.S().chars).filter((c) => c.role === 'pessoa' && c.romanceable && Chars.likes(c) && !UZ.Rel.get(c.id));
      if (pool.length && U.chance(0.6)) return U.pick(pool);
      return Chars.makeRomancePool();
    },
    makeRomancePool() {
      const per = Chars.randPerson(Chars.prefGender());
      return Chars.make({
        nome: per.first, realName: per.first + ' ' + per.sur, g: per.g, role: 'pessoa', sub: U.pick(['fã da cena', 'fotógrafa(o)', 'estudante', 'produtora(o) de eventos', 'designer', 'dançarina(o)', 'tatuadora(o)', 'DJ iniciante']),
        age: U.ri(19, 33), romanceable: true, met: false,
      });
    },

    // pessoa aleatória conhecida em um rolê
    makeStranger(kind) {
      kind = kind || U.pickW(['pessoa', 'artista', 'encrenca', 'contato'], (k) => ({ pessoa: 4, artista: 3, encrenca: 1, contato: 2 }[k]));
      if (kind === 'artista') {
        const cand = Chars.activeArtists().filter((c) => !UZ.Rel.get(c.id) && Chars.artistPop(c) < UZ.S().player.attrs.pop + 25);
        if (cand.length) return U.pick(cand);
        kind = 'pessoa';
      }
      if (kind === 'pessoa') {
        const pool = Object.values(UZ.S().chars).filter((c) => c.role === 'pessoa' && !UZ.Rel.get(c.id));
        if (pool.length && U.chance(0.7)) return U.pick(pool);
        return Chars.makeRomancePool();
      }
      const per = Chars.randPerson();
      if (kind === 'encrenca') {
        return Chars.make({ nome: per.first + ' "' + U.pick(UZ.DATA.names.apelidos) + '"', g: per.g, role: 'pessoa', sub: 'encrenqueiro(a) do rolê', traits: Object.assign(Chars.randTraits(), { temper: U.rf(0.75, 1) }) });
      }
      return Chars.make({ nome: per.first + ' ' + per.sur, g: per.g, role: 'contato', sub: U.pick(['produtor(a) de eventos', 'dono(a) de bar', 'fotógrafo(a)', 'jornalista de cultura', 'A&R de selo', 'curador(a) de festival']) });
    },

    // novo artista revelação durante a campanha
    spawnNewcomer() {
      const P = UZ.DATA.newcomerParts;
      let nome;
      for (let t = 0; t < 10; t++) {
        nome = [U.pick(P.pre), U.pick(P.core), U.pick(P.post)].filter(Boolean).join(' ');
        if (!Chars.artists().some((c) => c.nome === nome)) break;
      }
      const style = U.pick(Object.keys(UZ.DATA.styles));
      const c = Chars.makeArtist({ nome, g: U.pick(['m', 'f', 'm', 'f', 'n']), style, fans: U.ri(300, 2500), resp: U.rf(10, 40), skill: U.rf(28, 58), ls: U.rf(5, 25), activity: U.ri(25, 55), tier: 4, age: U.ri(16, 23), next: UZ.S().time.day + U.ri(3, 20) });
      return c;
    },

    // ---------- simulação autônoma diária ----------
    tick(day) {
      const S = UZ.S();
      const arts = Chars.activeArtists();
      const isMonday = U.wd(day) === 1;
      arts.forEach((c) => {
        const a = c.art;
        if (a.status === 'hiato') {
          a.fans *= 0.9985;
          if (U.chance(1 / 90)) { a.status = 'ativo'; a.next = day + U.ri(3, 15); UZ.Media.npcNews('retorno', c); }
          return;
        }
        if (day >= a.next) {
          UZ.Music.npcRelease(c, { day });
          a.next = day + Math.round(a.activity * U.rf(0.7, 1.35));
        }
        a.buzz = (a.buzz || 0) * 0.94;
        a.fans = Math.max(80, a.fans * (1 - 0.00042 * (1 + a.fans / UZ.CFG.ATTR.npcChurnSizeScale)));
        if (c.age < 27 && a.skill < 88) a.skill += 0.012;
        if (isMonday) a.fans *= 1 + 0.0015 * (a.tier <= 2 ? 1 : 0.6); // presença ao vivo
      });
      // mensal: contratos, MOBs, hiatos, revelações
      if (U.dom(day) === 1) Chars.monthly(day);
      // brigas entre NPCs
      if (U.chance(0.05)) Chars.npcBeef(day);
      if (U.chance(UZ.CFG.WORLD.newArtistMonthly / 30)) {
        const c = Chars.spawnNewcomer();
        UZ.Media.npcNews('revelacao', c);
      }
    },

    monthly(day) {
      const S = UZ.S();
      const arts = Chars.activeArtists();
      arts.forEach((c) => {
        const a = c.art, pop = Chars.artistPop(c);
        // assinar com gravadora
        if (!a.labelId && U.chance(0.04)) {
          const ok = Object.values(S.orgs).filter((o) => o.type === 'label' && o.npc && pop >= o.req.pop && a.resp >= o.req.resp - 5 && a.skill >= o.req.skill - 5);
          if (ok.length) {
            const l = U.pick(ok); a.labelId = l.id; l.roster.push(c.id);
            UZ.Media.npcNews('assinatura', c, { label: l.nome });
          }
        } else if (a.labelId && U.chance(0.012)) {
          const l = S.orgs[a.labelId];
          if (l && l.npc) { l.roster = l.roster.filter((x) => x !== c.id); a.labelId = null; UZ.Media.npcNews('saiuLabel', c, { label: l.nome }); }
        }
        // entrar/sair de MOB
        if (!a.mobId && U.chance(0.02)) {
          const m = U.pick(Object.values(S.orgs).filter((o) => o.type === 'mob' && !o.disbanded && pop >= o.req.pop && a.resp >= o.req.resp));
          if (m) { a.mobId = m.id; m.members.push(c.id); UZ.Media.npcNews('entrouMob', c, { mob: m.nome }); }
        } else if (a.mobId && U.chance(0.015)) {
          const m = S.orgs[a.mobId];
          if (m && m.leader !== c.id) {
            m.members = m.members.filter((x) => x !== c.id); a.mobId = null;
            UZ.Media.npcNews('saiuMob', c, { mob: m.nome });
            if (m.owner === 'player') UZ.Events.trigger('mob_membro_sai', { npc: c.id });
          }
        }
        // hiato
        if (U.chance(0.006)) { a.status = 'hiato'; UZ.Media.npcNews('hiato', c); }
        // aposentadoria de quem está esquecido há muito
        if (a.fans < 1500 && day - a.lastRelease > 200 && U.chance(a.fans < 400 ? 0.2 : 0.06)) a.status = 'aposentado';
        else if (arts.length > UZ.CFG.WORLD.maxActive && a.fans < 3000 && !(UZ.S().rel[c.id]) && U.chance(0.15)) a.status = 'aposentado';
      });
    },

    npcBeef(day) {
      const arts = Chars.activeArtists().filter((c) => c.art.rivals.length);
      const a = U.pick(arts);
      if (!a) return;
      const b = Chars.get(U.pick(a.art.rivals));
      if (!b || !b.art || b.art.status !== 'ativo') return;
      if (U.chance(0.35)) {
        UZ.Music.npcRelease(a, { day, theme: 'diss', target: b.id });
        UZ.Media.npcNews('diss', a, { alvo: b.nome });
        a.art.buzz = (a.art.buzz || 0) + 6; b.art.buzz = (b.art.buzz || 0) + 4;
      } else {
        UZ.Media.npcFeed('indireta', a, { alvo: b.nome });
        a.art.buzz = (a.art.buzz || 0) + 2;
      }
      if (U.chance(0.15)) { // reconciliação
        a.art.rivals = a.art.rivals.filter((x) => x !== b.id); b.art.rivals = b.art.rivals.filter((x) => x !== a.id);
        UZ.Media.npcNews('paz', a, { alvo: b.nome });
      }
    },

    // ---------- círculo social inicial do jogador ----------
    makeFamily(playerSur) {
      const R = UZ.CFG.REL;
      const out = [];
      const pai = Chars.make({ nome: UZ.U.pick(UZ.DATA.names.m) + ' ' + playerSur, g: 'm', age: U.ri(44, 62), role: 'familia', sub: 'pai', zone: UZ.S().player.zone });
      const mae = Chars.make({ nome: UZ.U.pick(UZ.DATA.names.f) + ' ' + playerSur, g: 'f', age: U.ri(42, 60), role: 'familia', sub: 'mãe', zone: UZ.S().player.zone, traits: Object.assign(Chars.randTraits(), { generosity: U.rf(0.6, 1) }) });
      out.push(pai, mae);
      const nIrm = U.ri(0, 2);
      for (let k = 0; k < nIrm; k++) { const g = U.pick(['m', 'f']); out.push(Chars.make({ nome: U.pick(UZ.DATA.names[g]), g, age: U.ri(12, 30), role: 'familia', sub: g === 'm' ? 'irmão' : 'irmã', zone: UZ.S().player.zone })); }
      const nPrim = U.ri(1, 2);
      for (let k = 0; k < nPrim; k++) { const g = U.pick(['m', 'f']); out.push(Chars.make({ nome: U.pick(UZ.DATA.names[g]) + ' ' + U.pick(UZ.DATA.names.sur), g, age: U.ri(16, 32), role: 'familia', sub: g === 'm' ? 'primo' : 'prima', zone: U.pick(Object.keys(UZ.DATA.zones)) })); }
      out.forEach((c) => UZ.Rel.ensure(c.id, R.startFamily, { silent: true }));
      return out;
    },
    makeFriends(origin) {
      const R = UZ.CFG.REL;
      const n = U.ri(3, 4);
      const subs = U.shuffle(['beatmaker de quarto', 'MC de batalha', 'parceiro(a) de rolê', 'skatista', 'amigo(a) de infância', 'grafiteiro(a)']).slice(0, n);
      if (origin !== 'estudio' && !subs.includes('beatmaker de quarto')) subs[0] = 'beatmaker de quarto';
      const crushIdx = U.ri(0, subs.length - 1);
      const friends = subs.map((sub, i) => {
        const per = Chars.randPerson(i === crushIdx ? Chars.prefGender() : undefined);
        const nick = U.chance(0.5) ? U.pick(UZ.DATA.names.apelidos.filter((a) => !Object.values(UZ.S().chars).some((c) => c.nome === a))) : per.first;
        const c = Chars.make({ nome: nick, realName: per.first + ' ' + per.sur, g: per.g, role: 'amigo', sub, zone: U.chance(0.7) ? UZ.S().player.zone : undefined, age: U.ri(18, 26) });
        if (sub === 'beatmaker de quarto') c.pro = { role: 'beatmaker', skill: U.ri(30, 42), price: 0, styles: [U.pick(Object.keys(UZ.DATA.styles))], trait: 'Seu amigo: faz beat de graça, mas no tempo dele.', minPop: 0, minResp: 0, busy: 0, friend: true };
        if (sub === 'MC de batalha') c.battleFriend = true;
        UZ.Rel.ensure(c.id, R.startFriends, { silent: true });
        return c;
      });
      Chars.romanceFriends(friends);
      return friends;
    },
    /** 1 amigo (às vezes 2) do começo pode virar algo mais */
    romanceFriends(friends) {
      const pool = U.shuffle(friends.filter((c) => !c.romanceable && Chars.likes(c)));
      if (pool[0]) pool[0].romanceable = true;
      if (pool[1] && U.chance(0.4)) pool[1].romanceable = true;
    },
  };

  Chars.LOOK = { SKINS, HAIRS, TOPS };
  UZ.Chars = Chars;
})(typeof window !== 'undefined' ? window : globalThis);
