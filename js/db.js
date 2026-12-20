// Camada de dados: Supabase (produção) ou localStorage (demonstração)
(function () {
  'use strict';

  function uuid() {
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  const PRODUTOS_INICIAIS = [
    ['Gelo Escama', 'saco'], ['Gelo Escama Lacrado', 'saco'], ['Gelo Cubo 5kg', 'saco'],
    ['Gelo Cubo 10kg', 'saco'], ['Gelo Mini Cubo', 'saco'], ['Galão de Água', 'galão'], ['Carvão', 'saco'], ['Gelo Caixa', 'caixa']
  ];

  const local = {
    key: t => 'gelo_' + t,
    read(t) { try { return JSON.parse(localStorage.getItem(this.key(t)) || '[]'); } catch { return []; } },
    write(t, rows) { localStorage.setItem(this.key(t), JSON.stringify(rows)); }
  };

  const DB = {
    mode: 'local',
    sb: null,

    init() {
      const c = window.APP_CONFIG || {};
      // ?demo no endereço = modo demonstração (dados só neste navegador), mesmo com o Supabase configurado
      const demo = /[?&]demo\b/.test(location.search);
      if (c.SUPABASE_URL && c.SUPABASE_ANON_KEY && !demo) {
        if (!window.supabase) throw new Error('Não foi possível carregar o Supabase. Verifique a internet.');
        this.sb = window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
        this.mode = 'supabase';
      } else {
        this.mode = 'local';
        if (!localStorage.getItem('gelo_iniciado')) {
          local.write('produtos', PRODUTOS_INICIAIS.map(([nome, unidade]) => ({
            id: uuid(), nome, unidade, preco: 0, ativo: true, criado_em: new Date().toISOString()
          })));
          localStorage.setItem('gelo_iniciado', '1');
        }
        const cli = local.read('clientes');
        if (!localStorage.getItem('gelo_v2') && !cli.some(c => String(c.nome).toLowerCase() === 'cliente porta')) {
          cli.push({ id: uuid(), nome: 'Cliente Porta', prazo_dias: 0, precos: {}, ativo: true,
            observacoes: 'Clientes que retiram na hora (balcão). Preço fixo.', criado_em: new Date().toISOString() });
          local.write('clientes', cli);
        }
        localStorage.setItem('gelo_v2', '1');
        if (!localStorage.getItem('gelo_v3')) {
          const prods = local.read('produtos');
          if (!prods.some(p => ['gelo caixa', 'caixa'].includes(String(p.nome).toLowerCase())))
            prods.push({ id: uuid(), nome: 'Gelo Caixa', unidade: 'caixa', preco: 0, ativo: true, criado_em: new Date().toISOString() });
          local.write('produtos', prods);
          localStorage.setItem('gelo_v3', '1');
        }
      }
    },

    // ---------- Autenticação ----------
    async session() {
      if (this.mode === 'local') return { user: { email: 'demonstracao' } };
      const { data } = await this.sb.auth.getSession();
      return data.session;
    },
    async login(usuario, senha) {
      // Supabase exige e-mail: um nome de usuário simples (ex.: "Admin") vira admin@<DOMINIO_LOGIN>
      const u = String(usuario || '').trim();
      const email = u.includes('@') ? u : `${u.toLowerCase()}@${(window.APP_CONFIG || {}).DOMINIO_LOGIN || 'gelovitoria.app'}`;
      const { error } = await this.sb.auth.signInWithPassword({ email, password: senha });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Usuário ou senha incorretos.' : error.message);
    },
    async logout() { if (this.mode === 'supabase') await this.sb.auth.signOut(); },

    // ---------- CRUD ----------
    async all(t) {
      if (this.mode === 'local') return local.read(t);
      const out = [];
      const page = 1000;
      for (let from = 0; ; from += page) {
        const { data, error } = await this.sb.from(t).select('*').range(from, from + page - 1);
        if (error) throw error;
        out.push(...data);
        if (data.length < page) break;
      }
      return out;
    },

    async insert(t, row) {
      row = { id: uuid(), ...row };
      if (this.mode === 'local') {
        row.criado_em = new Date().toISOString();
        const rows = local.read(t);
        if (t === 'pedidos' && row.numero == null) row.numero = rows.reduce((m, r) => Math.max(m, Number(r.numero) || 0), 0) + 1;
        rows.push(row); local.write(t, rows);
        return row;
      }
      const { data, error } = await this.sb.from(t).insert(row).select().single();
      if (error) throw error;
      return data;
    },

    async update(t, id, patch) {
      if (this.mode === 'local') {
        const rows = local.read(t);
        const i = rows.findIndex(r => r.id === id);
        if (i < 0) throw new Error('Registro não encontrado');
        rows[i] = { ...rows[i], ...patch }; local.write(t, rows);
        return rows[i];
      }
      const { data, error } = await this.sb.from(t).update(patch).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },

    async remove(t, id) {
      if (this.mode === 'local') { local.write(t, local.read(t).filter(r => r.id !== id)); return; }
      const { error } = await this.sb.from(t).delete().eq('id', id);
      if (error) throw error;
    },

    // Só no modo demonstração: troca todos os registros da tabela
    replaceLocal(t, rows) {
      if (this.mode !== 'local') throw new Error('Disponível apenas no modo demonstração.');
      local.write(t, rows || []);
    },

    async upsertMany(t, rows) {
      if (!rows.length) return;
      if (this.mode === 'local') {
        const cur = local.read(t);
        const map = new Map(cur.map(r => [r.id, r]));
        rows.forEach(r => map.set(r.id, { ...map.get(r.id), ...r }));
        local.write(t, [...map.values()]);
        return;
      }
      for (let i = 0; i < rows.length; i += 500) {
        const { error } = await this.sb.from(t).upsert(rows.slice(i, i + 500));
        if (error) throw error;
      }
    }
  };

  window.DB = DB;
})();
