/* Gelo Vitória · Gestão - aplicativo */
(function () {
  'use strict';

  // ================= Utilidades =================
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r2 = v => Math.round((Number(v) || 0) * 100) / 100;
  const brl = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const qtdFmt = v => (Number(v) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const hoje = () => ymd(new Date());
  const addDias = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const dt = s => s ? s.split('-').reverse().join('/') : '';
  const diaSemana = s => parse(s).toLocaleDateString('pt-BR', { weekday: 'long' });
  const diasEntre = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const soma = (arr, fn) => r2(arr.reduce((s, x) => s + (Number(fn(x)) || 0), 0));
  const porNome = (a, b) => String(a.nome || a.placa).localeCompare(String(b.nome || b.placa), 'pt-BR');
  const num = v => { if (typeof v === 'number') return v; const s = String(v || '').trim().replace(/\s/g, ''); return Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s) || 0; };
  const moedaInput = v => Number(v) > 0 ? Number(v).toFixed(2).replace('.', ',') : '';

  // 'cartao' = cartão de débito (os lançamentos antigos "Cartão" contam como débito); 'credito' = saldo adiantado do cliente
  const FORMAS = { dinheiro: 'Dinheiro', pix: 'Pix', cartao: 'Cartão débito', cartao_credito: 'Cartão crédito', credito: 'Crédito do cliente', prazo: 'A prazo', bonificacao: 'Bonificação', doacao: 'Doação', cota: 'Cota de produto' };
  const FORMAS_PAG = { dinheiro: 'Dinheiro', pix: 'Pix', cartao: 'Cartão débito', cartao_credito: 'Cartão crédito' };
  const PAY_COR = { dinheiro: 'var(--green)', pix: 'var(--ice)', cartao: 'var(--violet)', cartao_credito: '#b4237a' };
  const zeroFormas = () => ({ ...Object.fromEntries(Object.keys(FORMAS_PAG).map(k => [k, 0])), total: 0 });
  const SEM_COBRANCA = { bonificacao: 'Bonificação', doacao: 'Doação' };
  const gratis = p => !!SEM_COBRANCA[p.forma];
  const TIPOS = { entrega: 'Entrega', retirada: 'Retirada', saldo: 'Dívida anterior', adiantamento: 'Crédito adiantado' };
  const ehVenda = p => p.tipo !== 'saldo' && p.tipo !== 'adiantamento';
  const STATUS = { pago: 'Pago', pendente: 'A pagar', parcial: 'Pago parcial', vencido: 'Em atraso', credito: 'Crédito', bonificacao: 'Bonificação', doacao: 'Doação', cota: 'Cota de produto' };
  const FORMA_LBL = { ...FORMAS_PAG, credito: 'Crédito do cliente' };
  const CAT_SAIDA = ['Energia', 'Combustível', 'Embalagens', 'Salários', 'Manutenção', 'Água', 'Aluguel', 'Impostos', 'Fornecedor', 'Retirada dos sócios', 'Outros'];
  const CAT_ENTRADA = ['Aporte', 'Troco inicial', 'Outros'];
  const TABLES = ['produtos', 'clientes', 'veiculos', 'motoristas', 'pedidos', 'pagamentos', 'lancamentos', 'transferencias', 'carregamentos', 'funcionarios', 'prestacoes'];
  const EMPRESA = () => (window.APP_CONFIG || {}).EMPRESA || 'Gelo Vitória';
  const OUTRA = () => (window.APP_CONFIG || {}).OUTRA_FABRICA || 'Fábrica Mesquita';

  const ICON = {
    fechamento: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    novo: '<path d="M12 5v14M5 12h14"/>',
    pedidos: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    receber: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M6 15h4"/>',
    clientes: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 100-6M22 21c0-3-2-5-5-5.5"/>',
    motoristas: '<path d="M1 4h14v12H1zM15 8h4l4 4v4h-8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
    caixa: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>',
    produtos: '<path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8"/>',
    mais: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    backup: '<path d="M4 16v4h16v-4M12 3v12M7 10l5 5 5-5"/>',
    sair: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>',
    cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 002 1.6h9.7a2 2 0 002-1.6L23 6H6"/>',
    check: '<path d="M22 11.1V12a10 10 0 11-5.9-9.1"/><path d="M22 4L12 14l-3-3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    down: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L2 12V2h10l8.6 8.6a2 2 0 010 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
    chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
    fabricas: '<path d="M2 20V9l6 4V9l6 4V5h4l2 15z"/><path d="M2 20h20"/>',
    funcionarios: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/><path d="M16 3.5l1.5 1.5L20 2.5"/>',
    carregamento: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    cotas: '<path d="M3 9a2 2 0 002-2V5h14v2a2 2 0 000 4v2a2 2 0 000 4v2H5v-2a2 2 0 00-2-2z"/><path d="M9 9h6M9 13h6"/>'
  };
  const ico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const cardHead = (icon, titulo, extra = '') => `<div class="card-head"><h2><span class="ic">${ico(icon)}</span>${titulo}</h2>${extra}</div>`;

  // ================= Estado =================
  const S = {}; TABLES.forEach(t => S[t] = []);
  let pagos = new Map(), pagsPorPedido = new Map();
  function indexar() {
    pagos = new Map(); pagsPorPedido = new Map();
    S.pagamentos.forEach(p => {
      pagos.set(p.pedido_id, r2((pagos.get(p.pedido_id) || 0) + Number(p.valor)));
      if (!pagsPorPedido.has(p.pedido_id)) pagsPorPedido.set(p.pedido_id, []);
      pagsPorPedido.get(p.pedido_id).push(p);
    });
  }
  const pagoDe = p => pagos.get(p.id) || 0;
  const saldoDe = p => gratis(p) ? r2(-pagoDe(p)) : r2(Number(p.total) - pagoDe(p));
  function statusDe(p) {
    if (gratis(p) && pagoDe(p) <= 0) return p.forma;
    if (p.forma === 'cota' && pagoDe(p) <= 0) return 'cota';
    const s = saldoDe(p);
    if (s < 0) return 'credito';
    if (s === 0) return 'pago';
    if (p.vencimento && p.vencimento < hoje()) return 'vencido';
    return pagoDe(p) > 0 ? 'parcial' : 'pendente';
  }
  const badge = st => `<span class="badge b-${st}">${STATUS[st]}</span>`;
  const formasPagas = p => [...new Set((pagsPorPedido.get(p.id) || []).filter(g => Number(g.valor) > 0).map(g => g.forma))];
  function tagsPedido(p) {
    const st = statusDe(p);
    let h = st === 'credito' ? `<span class="badge b-credito">Crédito ${brl(-saldoDe(p))}</span>` : badge(st);
    const nCota = soma((p.itens || []).filter(i => i.cota), i => i.qtd);
    if (nCota > 0 && st !== 'cota') h += `<span class="badge b-cota">🎟️ ${qtdFmt(nCota)} na cota</span>`;
    if (st !== 'pendente' && st !== 'vencido' && st !== 'cota' && !SEM_COBRANCA[st]) h += formasPagas(p).map(f => `<span class="badge f-${f}">${FORMA_LBL[f] || f}</span>`).join('');
    h += [...new Set((pagsPorPedido.get(p.id) || []).filter(g => Number(g.valor) > 0).map(quemRecebeu).filter(Boolean))].map(n => `<span class="badge b-quem" title="Quem recebeu">👤 ${esc(n)}</span>`).join('');
    return `<span class="tags">${h}</span>`;
  }
  const pedidosCli = id => S.pedidos.filter(p => p.cliente_id === id);
  const creditoCliente = id => soma(pedidosCli(id), p => Math.max(0, -saldoDe(p)));
  function infoCliente(id) {
    const ps = pedidosCli(id);
    const ult = ps.filter(ehVenda).reduce((m, p) => p.data > m ? p.data : m, '');
    const deve = soma(ps, p => Math.max(0, saldoDe(p)));
    const vencido = soma(ps.filter(p => statusDe(p) === 'vencido'), saldoDe);
    return {
      deve, vencido, noPrazo: r2(deve - vencido), credito: soma(ps, p => Math.max(0, -saldoDe(p))),
      atraso: vencido > 0, ult, dias: ult ? Math.max(0, diasEntre(ult, hoje())) : null
    };
  }
  function tagDias(i) {
    if (i.dias == null) return '<span class="badge b-gray">Nunca pediu</span>';
    if (i.dias === 0) return '<span class="badge b-pago">Pediu hoje</span>';
    const cls = i.dias <= 7 ? 'b-pago' : i.dias <= 30 ? 'b-pendente' : 'b-vencido';
    return `<span class="badge ${cls}">${i.dias} dia(s) sem pedir</span>`;
  }
  function tagsCliente(i) {
    let h = '';
    if (i.vencido > 0) h += `<span class="badge b-vencido">Inadimplente ${brl(i.vencido)}</span>`;
    if (i.noPrazo > 0) h += `<span class="badge b-pendente">Em aberto ${brl(i.noPrazo)}</span>`;
    if (i.credito > 0) h += `<span class="badge b-credito">Crédito ${brl(i.credito)}</span>`;
    if (!i.deve && !i.credito && i.dias != null) h += '<span class="badge b-pago">Em dia</span>';
    return `<span class="tags">${h}${tagDias(i)}</span>`;
  }
  // Usa crédito do cliente (pagamentos a mais em pedidos antigos) para pagar um pedido
  async function usarCredito(cid, pedidoId, valor, data) {
    let resta = r2(valor);
    const fontes = pedidosCli(cid).filter(p => saldoDe(p) < 0 && p.id !== pedidoId).sort((a, b) => a.data.localeCompare(b.data));
    for (const f of fontes) {
      if (resta <= 0) break;
      const x = r2(Math.min(resta, -saldoDe(f)));
      await add('pagamentos', { pedido_id: f.id, data, valor: -x, forma: 'credito', observacoes: 'credito_para:' + pedidoId });
      resta = r2(resta - x);
    }
    const usado = r2(valor - resta);
    if (usado > 0) await add('pagamentos', { pedido_id: pedidoId, data, valor: usado, forma: 'credito' });
    return usado;
  }
  async function devolverCredito(pedidoId) {
    for (const g of S.pagamentos.filter(x => x.observacoes === 'credito_para:' + pedidoId)) await del('pagamentos', g.id);
  }
  const clienteDe = id => S.clientes.find(c => c.id === id);
  const motoristaDe = id => S.motoristas.find(m => m.id === id);
  const funcionarioDe = id => S.funcionarios.find(f => f.id === id);
  const funcsAtivos = sel => S.funcionarios.filter(f => f.ativo !== false || f.id === sel).sort(porNome);
  const recebedorPadrao = () => { const id = localStorage.getItem('gelo_receb'); return funcionarioDe(id) && funcionarioDe(id).ativo !== false ? id : ''; };
  function recebedorHTML(sel = recebedorPadrao(), id = '') {
    const fs = funcsAtivos(sel);
    return `<label ${id ? `id="${id}"` : ''}>Recebido por${fs.length ? ' *' : ''} <select name="recebedor"><option value="">${fs.length ? '— Quem recebeu? —' : '— Cadastre em Menu → Funcionários —'}</option>${fs.map(f => `<option value="${f.id}" ${f.id === sel ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}</select></label>`;
  }
  // devolve o id de quem recebeu, null se não houver funcionários cadastrados, ou false (com aviso) se faltou escolher
  function lerRecebedor(form) {
    const v = form.recebedor?.value || '';
    if (!v && S.funcionarios.some(f => f.ativo !== false)) { toast('Escolha quem recebeu o pagamento.', true); form.recebedor?.focus(); return false; }
    if (v) localStorage.setItem('gelo_receb', v);
    return v || null;
  }
  const quemRecebeu = g => g.recebido_por ? funcionarioDe(g.recebido_por)?.nome || '' : '';
  const veiculoDe = id => S.veiculos.find(v => v.id === id);
  const clientePorta = () => S.clientes.find(c => String(c.nome).trim().toLowerCase() === 'cliente porta');
  const nomeCliente = p => clienteDe(p.cliente_id)?.nome || p.cliente_nome || 'Sem cliente';
  const nomeVeiculo = v => v ? [v.placa, v.descricao].filter(Boolean).join(' · ') : '';
  const transporte = p => p.tipo !== 'entrega' ? '' : [motoristaDe(p.motorista_id)?.nome, veiculoDe(p.veiculo_id)?.placa].filter(Boolean).join(' · ');
  const ordPedidos = (a, b) => (b.data || '').localeCompare(a.data || '') || String(b.criado_em || '').localeCompare(String(a.criado_em || ''));
  const numPedido = p => p.numero != null ? String(p.numero).padStart(5, '0') : String(p.id).slice(0, 6).toUpperCase();
  // junta as linhas do mesmo produto (a parte da cota e a parte cobrada viram uma linha só)
  function itensAgrupados(p) {
    const m = new Map();
    (p.itens || []).forEach(i => { const k = i.produto_id || i.nome; const g = m.get(k) || { nome: i.nome, qtd: 0, cota: 0 }; g.qtd = r2(g.qtd + Number(i.qtd)); if (i.cota) g.cota = r2(g.cota + Number(i.qtd)); m.set(k, g); });
    return [...m.values()];
  }
  const resumoItens = p => p.tipo === 'adiantamento' ? 'Crédito adiantado (pagou antes)' : itensAgrupados(p).map(i => `${qtdFmt(i.qtd)} ${i.nome}${i.cota ? ` (${i.cota === i.qtd ? 'cota' : qtdFmt(i.cota) + ' na cota'})` : ''}`).join(', ');
  function precoCliente(c, prod) {
    const v = Number((c?.precos || {})[prod.id]);
    if (v > 0) return { v, origem: 'cliente' };
    if (Number(prod.preco) > 0) return { v: Number(prod.preco), origem: 'padrao' };
    return { v: 0, origem: 'nenhum' };
  }

  // últimos preços diferentes cobrados no Cliente Porta para um produto (mais recente primeiro)
  function precosPorta(pid, ignorar) {
    const pt = clientePorta(); if (!pt || !pid) return [];
    const vs = [];
    S.pedidos.filter(p => p.cliente_id === pt.id && p.id !== ignorar).sort(ordPedidos).some(p => {
      (p.itens || []).forEach(i => { const v = Number(i.preco); if (i.produto_id === pid && !i.cota && v > 0 && !vs.includes(v)) vs.push(v); });
      return vs.length >= 6;
    });
    return vs;
  }

  // ================= COTA DE PRODUTO =================
  // Cliente com cota: tem direito a X unidades por dia/semana/mês e/ou a um crédito em unidades que vai sendo gasto.
  // O que sai pela cota entra no pedido com preço 0 e marcado {cota: true}: conta na quantidade (carregamento), não no financeiro.
  // O que passar da cota é cobrado pelo preço do excedente (ou pelo preço normal do cliente).
  const PER_COTA = { dia: 'por dia', semana: 'por semana', mes: 'por mês' };
  const PER_NESTE = { dia: 'hoje', semana: 'nesta semana', mes: 'neste mês' };
  const cotasDe = c => (c?.cotas || []).filter(q => q && q.produto_id);
  const cotaDoProduto = (c, pid) => cotasDe(c).find(q => q.produto_id === pid);
  const nomeProduto = id => S.produtos.find(p => p.id === id)?.nome || 'Produto';
  function fimDoMes(data) {
    const [y, m] = data.split('-').map(Number);
    return addDias(m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`, -1);
  }
  function periodoCota(per, data) {
    if (per === 'dia') return [data, data];
    if (per === 'semana') { const ini = addDias(data, -((parse(data).getDay() + 6) % 7)); return [ini, addDias(ini, 6)]; } // segunda a domingo
    if (per === 'mes') return [data.slice(0, 8) + '01', fimDoMes(data)];
    return null;
  }
  const creditoCotaTotal = q => soma(q.recargas || [], r => r.qtd);
  const inicioCredito = q => (q.recargas || []).map(r => r.data).sort()[0] || '0000-01-01';
  const usoCota = (cid, pid, ini, fim, ignorar) => soma(S.pedidos.filter(p => p.cliente_id === cid && p.id !== ignorar && p.data >= ini && p.data <= fim),
    p => soma((p.itens || []).filter(i => i.cota && i.produto_id === pid), i => i.qtd));
  // quanto o cliente ainda pode tirar pela cota numa data (ignorar = pedido que está sendo editado)
  function estadoCota(cid, q, data, ignorar) {
    const per = periodoCota(q.periodo, data);
    const usadoPer = per ? usoCota(cid, q.produto_id, per[0], per[1], ignorar) : 0;
    const restPer = per ? r2(Number(q.limite) - usadoPer) : Infinity;
    const usadoCred = q.credito ? usoCota(cid, q.produto_id, inicioCredito(q), '9999-12-31', ignorar) : 0;
    const restCred = q.credito ? r2(creditoCotaTotal(q) - usadoCred) : Infinity;
    const d = Math.min(restPer, restCred);
    return { per, usadoPer, restPer, usadoCred, restCred, disp: d === Infinity ? 0 : Math.max(0, d) };
  }
  const precoExcedente = (q, precoNormal) => Number(q?.preco_extra) > 0 ? Number(q.preco_extra) : precoNormal;
  function regraCota(q) {
    return [q.periodo ? `${qtdFmt(q.limite)} ${PER_COTA[q.periodo]}` : '',
      q.credito ? `crédito de ${qtdFmt(creditoCotaTotal(q))}` : '',
      Number(q.preco_extra) > 0 ? `passou, ${brl(q.preco_extra)}/un` : 'passou, preço do cliente'].filter(Boolean).join(' · ');
  }
  function textoCota(cid, q, data, ignorar) {
    const e = estadoCota(cid, q, data, ignorar);
    return [q.periodo ? `restam ${qtdFmt(Math.max(0, e.restPer))} de ${qtdFmt(q.limite)} ${PER_NESTE[q.periodo]}` : '',
      q.credito ? `crédito restante ${qtdFmt(Math.max(0, e.restCred))} de ${qtdFmt(creditoCotaTotal(q))}` : ''].filter(Boolean).join(' · ');
  }

  // ids gravados por ESTE aparelho (para não avisar a gente mesmo do que acabou de lançar)
  const meus = new Set();
  const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  async function add(t, row) { row = { id: row.id || novoId(), ...row }; meus.add(row.id); const r = await DB.insert(t, row); S[t].push(r); if (t === 'pagamentos') indexar(); return r; }
  async function upd(t, id, patch) {
    meus.add(id);
    const r = await DB.update(t, id, patch);
    const i = S[t].findIndex(x => x.id === id); if (i >= 0) S[t][i] = { ...S[t][i], ...r };
    if (t === 'pagamentos') indexar(); return r;
  }
  async function del(t, id) { meus.add(id); await DB.remove(t, id); S[t] = S[t].filter(x => x.id !== id); if (t === 'pagamentos') indexar(); }
  async function carregar() {
    // carrega tudo em paralelo; a tabela nova (carregamentos) não derruba o app se ainda não existir no banco
    const r = await Promise.all(TABLES.map(t => DB.all(t).catch(e => { if (t === 'carregamentos' || t === 'funcionarios' || t === 'prestacoes') { console.warn(t + ' indisponível', e); return S[t] || []; } throw e; })));
    TABLES.forEach((t, i) => S[t] = r[i]); indexar();
  }

  // ================= TEMPO REAL =================
  // O que um aparelho lança aparece nos outros em ~1 segundo, sem recarregar a página.
  let rtTimer = null, rtPendente = false, rtAvisos = [];
  // Formulário de pedido com algo digitado/escolhido e ainda não salvo: não pode ser redesenhado
  let formSujo = false;
  const ROTAS_FORM = ['novo', 'pedido'];
  const telaOcupada = () => {
    const a = document.activeElement;
    if ($('#modal-root')?.children.length) return true;                       // modal aberto
    if (ROTAS_FORM.includes(rota().r) && formSujo) return true;                // pedido em preenchimento
    return rota().r === 'pedido' || (a && $('#main').contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'search');
  };
  async function sincronizar() {
    try { await carregar(); } catch (e) { console.error(e); return; }
    const avisos = rtAvisos.splice(0).map(montarAviso).filter(Boolean);
    if (telaOcupada()) rtPendente = true; else { rtPendente = false; render(true); }
    if (avisos.length) {
      toast(avisos.length === 1 ? avisos[0].corpo : `${avisos.length} novidades lançadas no outro aparelho.`);
      avisos.slice(-3).forEach(notificar);
    }
  }
  function montarAviso({ table, row }) {
    if (table === 'pagamentos' && Number(row.valor) > 0 && FORMAS_PAG[row.forma]) {
      const p = S.pedidos.find(x => x.id === row.pedido_id);
      return { titulo: '💰 Pagamento recebido', corpo: `${p ? nomeCliente(p) : 'Cliente'} pagou ${brl(row.valor)} (${FORMAS_PAG[row.forma]})${quemRecebeu(row) ? ` · recebido por ${quemRecebeu(row)}` : ''}` };
    }
    if (table === 'pedidos' && ehVenda(row))
      return { titulo: `🧊 Novo pedido nº ${numPedido(row)}`, corpo: `${nomeCliente(row)} · ${brl(row.total)} · ${FORMAS[row.forma] || ''}` };
    if (table === 'lancamentos' && row.tipo === 'sangria')
      return { titulo: '💵 Sangria da gaveta', corpo: `${row.responsavel ? row.responsavel + ' retirou ' : ''}${brl(row.valor)} · ${row.categoria || ''}` };
    if (table === 'lancamentos')
      return { titulo: row.tipo === 'saida' ? '📤 Despesa lançada' : '📥 Entrada lançada', corpo: `${row.descricao || row.categoria || ''} · ${brl(row.valor)}` };
    if (table === 'carregamentos')
      return { titulo: row.tipo === 'retorno' ? '↩️ Sobra voltou para a câmara' : '📦 Carregamento', corpo: `${row.funcionario || ''}: ${(row.itens || []).map(i => `${qtdFmt(i.qtd)} ${i.nome}`).join(', ')}` };
    if (table === 'prestacoes')
      return { titulo: '🧾 Prestação de contas', corpo: `${funcionarioDe(row.funcionario_id)?.nome || 'Funcionário'} entregou ${brl(row.total)}` };
    if (table === 'transferencias')
      return { titulo: '🏭 Entre fábricas', corpo: `${row.sentido === 'envio' ? 'Carga enviada para' : 'Recebido de'} ${OUTRA()}` };
    return null;
  }
  async function notificar(a) {
    if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
    try {
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      const op = { body: a.corpo, icon: 'img/icon-192.png', badge: 'img/favicon.png', tag: 'gelo-' + Date.now() };
      reg ? reg.showNotification(a.titulo, op) : new Notification(a.titulo, op);
    } catch (e) { console.warn(e); }
  }
  function agendarSync(evt) {
    if (evt) rtAvisos.push(evt);
    clearTimeout(rtTimer); rtTimer = setTimeout(sincronizar, 700);
  }
  function iniciarTempoReal() {
    // marca o pedido como "em preenchimento" quando a pessoa mexe nele (digita, escolhe, toca tipo/forma)
    const marcaSujo = e => { if (ROTAS_FORM.includes(rota().r) && e.target.closest && e.target.closest('#main')) formSujo = true; };
    document.addEventListener('input', marcaSujo);
    document.addEventListener('change', marcaSujo);
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#main [data-v]')) marcaSujo(e); });
    if (DB.mode !== 'supabase') return;
    const ch = DB.sb.channel('gelo-mudancas');
    TABLES.forEach(t => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, pl => {
      const row = pl.new && Object.keys(pl.new).length ? pl.new : pl.old || {};
      if (meus.has(row.id)) return;                         // fui eu que lancei
      agendarSync(pl.eventType === 'INSERT' ? { table: t, row } : null);
    }));
    ch.subscribe(st => { const d = $('#side-foot .dot'); d && d.classList.toggle('off', st !== 'SUBSCRIBED'); });
    // celular "acorda" o app: puxa tudo de novo (a conexão pode ter caído em segundo plano)
    document.addEventListener('visibilitychange', () => { if (!document.hidden) agendarSync(); });
    window.addEventListener('online', () => agendarSync());
    // terminou de digitar / saiu do formulário: aplica o que chegou
    setInterval(() => { if (rtPendente && !telaOcupada()) { rtPendente = false; render(true); } }, 1500);
  }

  // ================= SERVICE WORKER (app instalado / atualizações) =================
  function registrarSW() {
    if (!('serviceWorker' in navigator) || !/^https:|^http:\/\/(localhost|127\.0\.0\.1)/.test(location.href)) return;
    const tinhaControle = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(reg => {
      setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);   // procura versão nova a cada 30 min
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(e => console.warn('SW', e));
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!tinhaControle || $('#upd-bar')) return;
      const b = document.createElement('button');
      b.id = 'upd-bar'; b.className = 'upd-bar'; b.textContent = '✨ Nova versão do app disponível — toque para atualizar';
      b.onclick = () => location.reload();
      document.body.appendChild(b);
    });
  }
  registrarSW();

  // ================= UI base =================
  let toastT;
  function toast(msg, erro) {
    const el = $('#toast'); el.textContent = msg; el.className = 'toast show' + (erro ? ' erro' : '');
    clearTimeout(toastT); toastT = setTimeout(() => el.className = 'toast', 3200);
  }
  async function seguro(fn, btn) {
    if (btn) btn.disabled = true;
    try { return await fn(); }
    catch (e) { console.error(e); toast('Erro: ' + (e.message || e), true); }
    finally { if (btn) btn.disabled = false; }
  }
  function modal(titulo, corpo, rodape = '', wide = false) {
    fecharModal();
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
      <div class="modal-head"><h2>${esc(titulo)}</h2><button class="x" data-close aria-label="Fechar">×</button></div>
      <div class="modal-body">${corpo}</div>${rodape ? `<div class="modal-foot">${rodape}</div>` : ''}</div>`;
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) fecharModal(); });
    $('#modal-root').appendChild(ov);
    const f = $('input:not([type=hidden]),select,textarea', ov); if (f && innerWidth > 760) f.focus();
    return ov;
  }
  function fecharModal() { $('#modal-root').innerHTML = ''; }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharModal(); });

  function baixarArquivo(nome, conteudo, tipo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function csv(nome, cab, linhas) {
    const q = v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const nfmt = v => typeof v === 'number' ? String(v).replace('.', ',') : v;
    baixarArquivo(nome, '﻿' + [cab, ...linhas].map(l => l.map(v => q(nfmt(v))).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  }
  function buscaComFoco(input, f, campo) {
    input.oninput = () => {
      f[campo] = input.value; clearTimeout(input._t);
      input._t = setTimeout(() => { refresh(); const n = $('#' + input.id); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 300);
    };
  }

  // ================= Períodos =================
  function periodo(k) {
    const h = hoje(), d = parse(h);
    switch (k) {
      case 'ontem': { const o = addDias(h, -1); return [o, o]; }
      case 'semana': { const ini = addDias(h, -((d.getDay() + 6) % 7)); return [ini, addDias(ini, 6)]; }
      case 'mes': return [ymd(new Date(d.getFullYear(), d.getMonth(), 1)), ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
      case 'mespassado': return [ymd(new Date(d.getFullYear(), d.getMonth() - 1, 1)), ymd(new Date(d.getFullYear(), d.getMonth(), 0))];
      default: return [h, h];
    }
  }
  const mkF = a => { const [ini, fim] = periodo(a); return { atalho: a, ini, fim }; };
  const F = {
    fech: mkF('hoje'),
    ped: { ...mkF('hoje'), cliente: '', status: '', tipo: '', forma: '', motorista: '', q: '' },
    caixa: { ...mkF('mes'), tipo: '' },
    mot: mkF('mes'),
    fab: { ...mkF('mes'), sentido: '' },
    carr: { ...mkF('hoje'), tipo: '' },
    func: mkF('mes'),
    rec: { ...mkF('mes'), q: '', so: '' },
    pend: { q: '', so: '' },
    cli: { ...mkF('mes'), q: '', inativos: false, sit: '' },
  };
  const ATALHOS = [['hoje', 'Hoje'], ['ontem', 'Ontem'], ['semana', 'Semana'], ['mes', 'Mês'], ['mespassado', 'Mês passado']];
  const periodoHTML = f => `<div class="periodo">
      <div class="chips">${ATALHOS.map(([k, l]) => `<button type="button" class="chip ${f.atalho === k ? 'on' : ''}" data-at="${k}">${l}</button>`).join('')}</div>
      <div class="datas"><input type="date" data-pi value="${f.ini}" aria-label="Data inicial"> até <input type="date" data-pf value="${f.fim}" aria-label="Data final"></div></div>`;
  function bindPeriodo(el, f) {
    $$('[data-at]', el).forEach(b => b.onclick = () => { f.atalho = b.dataset.at; [f.ini, f.fim] = periodo(f.atalho); refresh(); });
    $('[data-pi]', el).onchange = e => { if (!e.target.value) return; f.ini = e.target.value; f.atalho = ''; if (f.fim < f.ini) f.fim = f.ini; refresh(); };
    $('[data-pf]', el).onchange = e => { if (!e.target.value) return; f.fim = e.target.value; f.atalho = ''; if (f.fim < f.ini) f.ini = f.fim; refresh(); };
  }
  const descPeriodo = f => f.ini === f.fim ? `${diaSemana(f.ini)}, ${dt(f.ini)}` : `${dt(f.ini)} a ${dt(f.fim)}`;
  const banner = () => DB.mode === 'local'
    ? `<div class="demo-banner"><b>Modo demonstração:</b> os dados ficam salvos só neste navegador. Para usar no computador e no celular juntos, configure o Supabase (veja o LEIA-ME).</div>` : '';

  // ================= Navegação =================
  const NAV = [
    ['fechamento', 'Fechamento'], ['novo', 'Novo pedido'], ['pedidos', 'Pedidos'], ['receber', 'A receber'], ['pendencias', 'Pendências'],
    ['clientes', 'Clientes'], ['motoristas', 'Motoristas e veículos'], ['carregamento', 'Carregamento'], ['funcionarios', 'Funcionários'], ['cotas', 'Cotas de produto'], ['fabricas', 'Entre fábricas'], ['caixa', 'Caixa e despesas'], ['produtos', 'Produtos'], ['mais', 'Backup e ajustes']
  ];
  const BOTTOM = [['fechamento', 'Fechamento'], ['pedidos', 'Pedidos'], ['novo', 'Novo'], ['receber', 'Receber'], ['mais', 'Menu']];
  function montarNav() {
    $('#side-nav').innerHTML = NAV.map(([k, l]) => `<a href="#/${k}" data-nav="${k}">${ico({ mais: 'backup', pendencias: 'clock' }[k] || k)}<span>${l}</span></a>`).join('');
    $('#bottom-nav').innerHTML = BOTTOM.map(([k, l]) => `<a href="#/${k}" data-nav="${k}" class="${k === 'novo' ? 'mais-novo' : ''}">${ico(k)}<span>${l}</span></a>`).join('');
  }
  const ROUTES = {};
  function rota() { const p = location.hash.replace(/^#\/?/, '').split('/'); return { r: p[0] || 'fechamento', arg: p[1] }; }
  function render(manterScroll) {
    formSujo = false;                  // a tela é refeita do zero: o que estava não salvo já foi salvo ou descartado
    const { r, arg } = rota();
    const view = ROUTES[r] ? r : 'fechamento';
    let navKey = view === 'pedido' ? 'pedidos' : view;
    if (innerWidth <= 760 && ['clientes', 'motoristas', 'fabricas', 'caixa', 'produtos'].includes(view)) navKey = 'mais';
    $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === navKey));
    const y = scrollY;
    const main = $('#main'); main.innerHTML = '';
    ROUTES[view](main, arg);
    scrollTo(0, manterScroll ? y : 0);
  }
  const refresh = () => render(true);
  const go = h => { if (location.hash === '#/' + h) render(); else location.hash = '#/' + h; };

  // ================= FECHAMENTO =================
  const rankHTML = (rows, cls = '') => {
    const mx = Math.max(1, ...rows.map(r => r.v));
    return `<div class="rank">${rows.map(r => `<div class="rank-row ${r.cls || cls}">
      <div class="n" title="${esc(r.n)}">${esc(r.n)}${r.s ? `<small>${esc(r.s)}</small>` : ''}</div><div class="v">${brl(r.v)}</div>
      <div class="bar"><i style="width:${Math.max(2, r.v / mx * 100)}%"></i></div></div>`).join('')}</div>`;
  };

  ROUTES.fechamento = el => {
    const f = F.fech, inR = s => s >= f.ini && s <= f.fim;
    const todosPed = S.pedidos.filter(p => ehVenda(p) && inR(p.data));
    const vendas = todosPed.filter(p => !gratis(p)), bonif = todosPed.filter(gratis);
    const totV = soma(vendas, p => p.total), totBon = soma(bonif, p => p.total);
    const vista = soma(vendas.filter(p => p.forma !== 'prazo'), p => p.total);
    const prazo = r2(totV - vista);
    const ent = todosPed.filter(p => p.tipo === 'entrega'), ret = todosPed.filter(p => p.tipo === 'retirada');
    const pedMap = new Map(S.pedidos.map(p => [p.id, p]));
    const pags = S.pagamentos.filter(p => inR(p.data) && p.forma !== 'credito');
    const totR = soma(pags, p => p.valor);
    const recAnt = soma(pags.filter(p => { const o = pedMap.get(p.pedido_id); return o && p.observacoes !== 'Pago a mais (crédito)' && (o.data < f.ini || o.tipo === 'saldo'); }), p => p.valor);
    const lanc = S.lancamentos.filter(l => inR(l.data));
    const entradas = soma(lanc.filter(l => l.tipo === 'entrada'), l => l.valor);
    const saidasL = lanc.filter(l => l.tipo === 'saida');
    const saidas = soma(saidasL, l => l.valor);
    const saldo = r2(totR + entradas - saidas);
    const sangriasL = lanc.filter(l => l.tipo === 'sangria');
    const sangrias = soma(sangriasL, l => l.valor);
    const formas = Object.keys(FORMAS_PAG).map(fm => {
      const r = soma(pags.filter(p => (p.forma || 'dinheiro') === fm), p => p.valor);
      const e = soma(lanc.filter(l => l.tipo === 'entrada' && (l.forma || 'dinheiro') === fm), l => l.valor);
      const s = soma(saidasL.filter(l => (l.forma || 'dinheiro') === fm), l => l.valor);
      const sg = soma(sangriasL.filter(l => (l.forma || 'dinheiro') === fm), l => l.valor);
      return { fm, r, e, s, sg, t: r2(r + e - s - sg) };
    });
    const gaveta = formas[0].t;

    const prod = {};
    vendas.forEach(p => (p.itens || []).forEach(it => {
      const k = it.nome; prod[k] = prod[k] || { q: 0, v: 0 };
      prod[k].q += Number(it.qtd) || 0; prod[k].v += (Number(it.qtd) || 0) * (Number(it.preco) || 0);
    }));
    const prodRows = Object.entries(prod).sort((a, b) => b[1].v - a[1].v).map(([n, x]) => ({ n, s: `× ${qtdFmt(x.q)}`, v: r2(x.v) }));

    const cats = {};
    saidasL.forEach(l => { const c = l.categoria || 'Outros'; cats[c] = r2((cats[c] || 0) + Number(l.valor)); });
    const catRows = Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([n, v]) => ({ n, v }));

    const mot = {};
    ent.forEach(p => {
      const k = p.motorista_id || '_';
      mot[k] = mot[k] || { n: motoristaDe(p.motorista_id)?.nome || 'Sem motorista', c: 0, v: 0, placas: new Set() };
      mot[k].c++; mot[k].v += Number(p.total);
      const pl = veiculoDe(p.veiculo_id)?.placa; if (pl) mot[k].placas.add(pl);
    });
    const motRows = Object.values(mot).sort((a, b) => b.v - a.v)
      .map(m => ({ n: m.n, s: `${m.c} entrega(s)${m.placas.size ? ' · ' + [...m.placas].join(', ') : ''}`, v: r2(m.v) }));

    const abertos = S.pedidos.filter(p => saldoDe(p) > 0);
    const totAberto = soma(abertos, saldoDe), totVenc = soma(abertos.filter(p => statusDe(p) === 'vencido'), saldoDe);
    const dev = new Map();
    abertos.forEach(p => { const k = p.cliente_id || '_'; const g = dev.get(k) || { n: nomeCliente(p), v: 0, venc: 0 }; g.v += saldoDe(p); if (statusDe(p) === 'vencido') g.venc += saldoDe(p); dev.set(k, g); });
    const devRows = [...dev.values()].sort((a, b) => b.venc - a.venc || b.v - a.v).slice(0, 5)
      .map(g => ({ n: g.n, s: g.venc > 0 ? `${brl(g.venc)} vencido` : 'em dia', v: r2(g.v), cls: g.venc > 0 ? 'red' : '' }));

    const nDias = diasEntre(f.ini, f.fim) + 1;
    let blocoFinal;
    if (nDias > 1 && nDias <= 62) {
      const dias = []; for (let i = 0; i < nDias; i++) dias.push(addDias(f.ini, i));
      const vd = dias.map(d => soma(vendas.filter(p => p.data === d), p => p.total));
      const rd = dias.map(d => soma(pags.filter(p => p.data === d), p => p.valor));
      const mx = Math.max(1, ...vd, ...rd);
      blocoFinal = `<div class="card">${cardHead('chart', 'Vendas x recebido por dia', `<div class="legenda"><span><i style="background:var(--primary)"></i>Vendas</span><span><i style="background:var(--ice)"></i>Recebido</span></div>`)}
        <div class="chart">${dias.map((d, i) => `<div class="dia" title="${dt(d)} — Vendas ${brl(vd[i])} · Recebido ${brl(rd[i])}">
          <div class="bars"><div class="bar b1" style="height:${vd[i] / mx * 100}%"></div><div class="bar b2" style="height:${rd[i] / mx * 100}%"></div></div>
          <span class="lbl">${d.slice(8)}</span></div>`).join('')}</div></div>`;
    } else {
      const ult = [...todosPed].sort(ordPedidos).slice(0, 6);
      blocoFinal = `<div class="card">${cardHead('pedidos', 'Últimos pedidos', '<a class="btn sm no-print" href="#/pedidos">Ver todos</a>')}
        ${ult.length ? `<div class="linhas">${ult.map(p => `<div class="linha"><span><b>${esc(nomeCliente(p))}</b> <span class="muted small">· ${TIPOS[p.tipo]} · ${FORMAS[p.forma]}</span></span><span class="num">${brl(p.total)}</span></div>`).join('')}</div>`
          : '<p class="vazio">Nenhum pedido no período.</p>'}</div>`;
    }

    el.innerHTML = `${banner()}
      <div class="page-head"><div class="dash-brand"><img src="img/logo.png" alt="Logo ${esc(EMPRESA())}" onerror="this.remove()"><div><h1>Fechamento de caixa</h1><div class="sub">${esc(EMPRESA())} · ${descPeriodo(f)}</div></div></div>
        <div class="actions"><button class="btn" id="resumo">💬 Resumo WhatsApp</button><button class="btn" id="imp">Imprimir</button><a class="btn primary" href="#/novo">+ Novo pedido</a></div></div>
      ${periodoHTML(f)}

      <section class="hero">
        <img class="hero-logo" src="img/logo.png" alt="" aria-hidden="true" onerror="this.remove()">
        <div style="position:relative;z-index:1">
          <div class="lbl">Saldo do caixa</div>
          <div class="big">${brl(saldo)}</div>
          <div class="formula">
            <span class="pill">Recebido <b>+ ${brl(totR)}</b></span>
            <span class="pill">Entradas <b>+ ${brl(entradas)}</b></span>
            <span class="pill">Despesas <b>− ${brl(saidas)}</b></span>
          </div>
        </div>
        <div class="gaveta">
          <div class="lbl">Dinheiro na gaveta</div>
          <div class="v">${brl(gaveta)}</div>
          ${sangrias > 0 ? `<div class="s">Já descontadas ${brl(sangrias)} em sangria (${sangriasL.length})</div>` : ''}
          <div class="s">Confira com o dinheiro em espécie. Pix ${brl(formas[1].t)} · Débito ${brl(formas[2].t)} · Crédito ${brl(formas[3].t)}</div>
          <button class="btn sm no-print btn-sangria" id="sangria">💵 Sangria / retirada</button>
        </div>
      </section>

      <div class="stats">
        <div class="stat t-blue"><div class="ic">${ico('cart')}</div><div><div class="lbl">Vendas</div><div class="val">${brl(totV)}</div>
          <div class="sub">${vendas.length} pedido(s)${vendas.length ? ` · média ${brl(totV / vendas.length)}` : ''}${bonif.length ? `<br>+ ${brl(totBon)} em bonificação/doação (${bonif.length})` : ''}</div></div></div>
        <div class="stat t-green"><div class="ic">${ico('check')}</div><div><div class="lbl">Recebido</div><div class="val">${brl(totR)}</div>
          <div class="sub">${recAnt > 0 ? `${brl(recAnt)} de fiado antigo` : 'à vista + pagamentos'}</div></div></div>
        <div class="stat t-amber"><div class="ic">${ico('clock')}</div><div><div class="lbl">Vendido a prazo</div><div class="val">${brl(prazo)}</div>
          <div class="sub">fiado novo no período</div></div></div>
        <div class="stat t-red"><div class="ic">${ico('down')}</div><div><div class="lbl">Despesas</div><div class="val">${brl(saidas)}</div>
          <div class="sub">${saidasL.length} lançamento(s)</div></div></div>
      </div>

      <div class="grid cols-2">
        <div class="card">${cardHead('caixa', 'Conferência por forma de pagamento')}
          <div class="pays">${formas.map(x => `<div class="pay" style="--c:${PAY_COR[x.fm]}">
            <div class="nm">${FORMAS_PAG[x.fm]}<span>saldo</span></div><div class="v">${brl(x.t)}</div>
            <div class="r"><span>Recebido</span><span>${brl(x.r)}</span></div>
            <div class="r"><span>Entradas</span><span>${brl(x.e)}</span></div>
            <div class="r"><span>Saídas</span><span>− ${brl(x.s)}</span></div>${x.sg > 0 ? `
            <div class="r"><span>Sangrias</span><span>− ${brl(x.sg)}</span></div>` : ''}</div>`).join('')}</div></div>
        <div class="card">${cardHead('receber', 'Contas a receber', '<a class="btn sm no-print" href="#/receber">Ver todas</a>')}
          <div class="split"><div><div class="l">Total em aberto</div><div class="v">${brl(totAberto)}</div></div>
            <div><div class="l">Inadimplência</div><div class="v ${totVenc > 0 ? 'neg' : ''}">${brl(totVenc)}</div></div></div>
          ${devRows.length ? rankHTML(devRows) : '<p class="vazio">Ninguém devendo. 🎉</p>'}</div>
      </div>

      <div class="grid cols-2 mt">
        <div class="card">${cardHead('produtos', 'Produtos vendidos')}
          ${prodRows.length ? rankHTML(prodRows) : '<p class="vazio">Nenhuma venda no período.</p>'}</div>
        <div class="card">${cardHead('motoristas', 'Entregas e retiradas')}
          <div class="split"><div><div class="l">Entregas (${ent.length})</div><div class="v">${brl(soma(ent, p => p.total))}</div></div>
            <div><div class="l">Retiradas (${ret.length})</div><div class="v">${brl(soma(ret, p => p.total))}</div></div></div>
          <h3 style="margin-bottom:10px">Por motorista</h3>
          ${motRows.length ? rankHTML(motRows, 'violet') : '<p class="vazio">Nenhuma entrega no período.</p>'}</div>
      </div>

      ${quadroQtd(todosPed, f)}

      <div class="grid cols-2 mt">
        <div class="card">${cardHead('down', 'Despesas por categoria', '<a class="btn sm no-print" href="#/caixa">Lançar despesa</a>')}
          ${catRows.length ? rankHTML(catRows, 'red') : '<p class="vazio">Nenhuma despesa no período.</p>'}</div>
        ${blocoFinal}
      </div>`;
    bindPeriodo(el, f);
    $('#imp', el).onclick = () => print();
    $('#resumo', el).onclick = () => modalResumo(f.ini, f.fim);
    $('#sangria', el).onclick = () => formSangria(null, gaveta);
    $$('[data-agr]', el).forEach(b => b.onclick = () => { f.agrupar = b.dataset.agr; refresh(); });
    $('#qtd-exp', el) && ($('#qtd-exp', el).onclick = () => { const t = tabelaQtd(todosPed, f); csv(`quantidades_${f.ini}_a_${f.fim}.csv`, t.cab, [...t.linhas, ...t.tot]); });
  };

  // Quantidade de cada produto que saiu (vendido + bonificação/doação), por dia, semana ou total
  const inicioSemana = d => addDias(d, -((parse(d).getDay() + 6) % 7));
  // Cargas enviadas à outra fábrica no período, só com itens que são produtos cadastrados
  function cargasOutra(ini, fim) {
    const nomes = new Set(S.produtos.map(p => chaveItem(p.nome)));
    const oficial = new Map(S.produtos.map(p => [chaveItem(p.nome), p.nome]));
    return S.transferencias.filter(t => t.sentido === 'envio' && t.data >= ini && t.data <= fim)
      .map(t => ({ data: t.data, _carga: true, itens: (t.itens || []).filter(i => nomes.has(chaveItem(i.nome))).map(i => ({ nome: oficial.get(chaveItem(i.nome)), qtd: Number(i.qtd) })) }))
      .filter(t => t.itens.length);
  }
  function tabelaQtd(pedsVenda, f) {
    const modo = f.agrupar || 'total';
    const peds = [...pedsVenda, ...cargasOutra(f.ini, f.fim)];
    const ordem = S.produtos.slice().sort(porNome).map(p => p.nome);
    const nomes = [...new Set([...ordem, ...peds.flatMap(p => (p.itens || []).map(i => i.nome))])]
      .filter(n => peds.some(p => (p.itens || []).some(i => i.nome === n)));
    const q = (lista, n) => r2(lista.reduce((s, p) => s + soma((p.itens || []).filter(i => i.nome === n), i => i.qtd), 0));
    let cols;
    if (modo === 'dia') {
      cols = []; for (let d = f.ini; d <= f.fim; d = addDias(d, 1)) { const dd = d; cols.push({ l: dt(dd).slice(0, 5), filtro: p => p.data === dd }); }
    } else if (modo === 'semana') {
      cols = []; for (let s = inicioSemana(f.ini); s <= f.fim; s = addDias(s, 7)) {
        const a = s < f.ini ? f.ini : s, b = addDias(s, 6) > f.fim ? f.fim : addDias(s, 6);
        cols.push({ l: `${dt(a).slice(0, 5)} a ${dt(b).slice(0, 5)}`, filtro: p => p.data >= a && p.data <= b });
      }
    } else {
      cols = [
        { l: 'Entregas', filtro: p => p.tipo === 'entrega' && !gratis(p) },
        { l: 'Retiradas', filtro: p => p.tipo === 'retirada' && !gratis(p) },
        { l: 'Bonif./Doação', filtro: gratis }];
      if (peds.some(p => p._carga)) cols.push({ l: `Carga p/ ${OUTRA().replace(/^Fábrica\s+/i, '')}`, filtro: p => p._carga });
    }
    const linha = n => [n, ...cols.map(c => q(peds.filter(c.filtro), n)), q(peds, n)];
    const somaLinhas = (rot, ns) => [rot, ...cols.map(c => r2(ns.reduce((s, n) => s + q(peds.filter(c.filtro), n), 0))), r2(ns.reduce((s, n) => s + q(peds, n), 0))];
    const gelos = nomes.filter(n => /gelo/i.test(n));
    const tot = [];
    if (gelos.length) tot.push(somaLinhas('Total de gelos', gelos));
    if (gelos.length !== nomes.length) tot.push(somaLinhas('Total geral', nomes));
    return { cab: ['Produto', ...cols.map(c => c.l), 'Total'], linhas: nomes.map(linha), tot };
  }
  function quadroQtd(peds, f) {
    const nDias = diasEntre(f.ini, f.fim) + 1;
    const opcoes = [['total', 'Resumo'], ...(nDias > 1 && nDias <= 62 ? [['dia', 'Por dia']] : []), ...(nDias > 7 ? [['semana', 'Por semana']] : [])];
    if (!opcoes.some(o => o[0] === (f.agrupar || 'total'))) f.agrupar = 'total';
    const t = tabelaQtd(peds, f);
    const cel = v => typeof v === 'number' ? `<td class="num ${v ? '' : 'z'}">${v ? qtdFmt(v) : '–'}</td>` : `<td class="prod">${esc(v)}</td>`;
    return `<div class="card mt">${cardHead('produtos', 'Quantidade de cada produto que saiu',
      `<div class="actions no-print">${opcoes.length > 1 ? `<div class="seg">${opcoes.map(([k, l]) => `<button type="button" class="btn sm ${(f.agrupar || 'total') === k ? 'on' : ''}" data-agr="${k}">${l}</button>`).join('')}</div>` : ''}<button class="btn sm" id="qtd-exp">Excel</button></div>`)}
      ${t.linhas.length ? `<div class="tbl-wrap"><table class="tbl qtd-tbl"><thead><tr>${t.cab.map((c, i) => `<th class="${i ? 'num' : 'prod'}">${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${t.linhas.map(l => `<tr>${l.map(cel).join('')}</tr>`).join('')}${t.tot.map(l => `<tr class="tot">${l.map(cel).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="small muted" style="margin:10px 0 0">Tudo que saiu da fábrica no período (${descPeriodo(f)}): vendas por entrega e retirada, bonificações, doações e cargas enviadas para ${esc(OUTRA())} (aba Entre fábricas).</p>`
      : '<p class="vazio">Nenhum produto saiu no período.</p>'}</div>`;
  }

  // ================= NOVO / EDITAR PEDIDO =================
  function vPedidoForm(el, id) {
    const ed = id ? S.pedidos.find(p => p.id === id) : null;
    if (id && !ed) { el.innerHTML = '<p class="vazio">Pedido não encontrado.</p>'; return; }
    const prods = S.produtos.filter(p => p.ativo !== false).sort(porNome);
    const linhas = prods.map(p => ({ produto_id: p.id, nome: p.nome, unidade: p.unidade, preco: 0, origem: 'nenhum', qtd: 0 }));
    const st = {
      data: ed?.data || hoje(), tipo: ed?.tipo || 'entrega',
      cliente_id: ed ? (ed.cliente_id || '') : (clientePorta()?.id || ''),
      forma: ed?.forma === 'cota' ? (clienteDe(ed.cliente_id)?.forma_padrao || 'dinheiro') : (ed?.forma || 'dinheiro'), vencimento: ed?.vencimento || '', obs: ed?.observacoes || '',
      motorista_id: ed?.motorista_id || '', veiculo_id: ed?.veiculo_id || ''
    };
    // Cliente Porta: o preço muda quase sempre, então cada produto tem o preço editável no próprio pedido
    const ehPorta = () => { const pt = clientePorta(); return !!pt && st.cliente_id === pt.id; };
    const precificar = () => {
      const c = clienteDe(st.cliente_id), porta = ehPorta();
      linhas.forEach(l => {
        const p = S.produtos.find(x => x.id === l.produto_id); if (!p) return; const r = precoCliente(c, p); l.preco = r.v; l.origem = r.origem;
        if (porta && !(l.preco > 0)) { const u = precosPorta(l.produto_id)[0]; if (u) { l.preco = u; l.origem = 'ultimo'; } }
      });
    };
    if (ed) {
      (ed.itens || []).forEach(it => {
        let l = it.produto_id && linhas.find(x => x.produto_id === it.produto_id);
        if (!l) { l = { produto_id: it.produto_id || null, nome: it.nome, unidade: '', qtd: 0, preco: 0 }; linhas.push(l); }
        if (l.origem !== 'pedido') { l.qtd = 0; l.origem = 'pedido'; }
        l.qtd = r2(l.qtd + (Number(it.qtd) || 0));
        if (!it.cota) l.preco = Number(it.preco) || 0; // a parte da cota tem preço 0; o preço vem da parte cobrada
      });
      linhas.filter(l => l.origem === 'nenhum' || (l.origem === 'pedido' && !(l.preco > 0))).forEach(l => { const p = S.produtos.find(x => x.id === l.produto_id); const r = precoCliente(clienteDe(st.cliente_id), p); l.preco = r.v; l.origem = r.origem; });
    } else precificar();

    const clientes = S.clientes.filter(c => c.ativo !== false || c.id === st.cliente_id).sort((a, b) => (b === clientePorta()) - (a === clientePorta()) || porNome(a, b));
    const motoristas = S.motoristas.filter(m => m.ativo !== false || m.id === st.motorista_id).sort(porNome);
    const veiculos = S.veiculos.filter(v => v.ativo !== false || v.id === st.veiculo_id).sort(porNome);
    const tiposVis = st.tipo === 'saldo' ? ['saldo'] : ['entrega', 'retirada'];

    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>${ed ? 'Editar pedido' : 'Novo pedido'}</h1><div class="sub" id="sub-preco">O preço vem do cadastro de cada cliente.</div></div>
        ${ed ? '<div class="actions"><a class="btn" href="#/pedidos">Voltar</a></div>' : ''}</div>
      <form id="fp" autocomplete="off">
        <div class="card">
          <div class="form-grid">
            <label>Data <input type="date" name="data" value="${st.data}" required></label>
            <label>Cliente
              <div class="field-row"><select name="cliente" required>${clientes.length ? '' : '<option value="">Cadastre um cliente</option>'}
                ${clientes.map(c => `<option value="${c.id}" ${c.id === st.cliente_id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>
                <button type="button" class="btn" id="novo-cli" title="Cadastrar cliente" aria-label="Cadastrar cliente">+</button></div>
              <button type="button" class="link small" id="ed-precos" style="align-self:flex-start">Ver / editar preços deste cliente</button></label>
            <div class="full"><label>Tipo</label><div class="seg" id="seg-tipo">${tiposVis.map(t => `<button type="button" class="btn ${st.tipo === t ? 'on' : ''}" data-v="${t}">${TIPOS[t]}</button>`).join('')}</div></div>
          </div>
          <div class="form-grid" id="entrega-box" style="margin-top:14px">
            <label>Motorista <select name="motorista"><option value="">— Selecione —</option>${motoristas.map(m => `<option value="${m.id}" ${m.id === st.motorista_id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></label>
            <label>Veículo <select name="veiculo"><option value="">— Selecione —</option>${veiculos.map(v => `<option value="${v.id}" ${v.id === st.veiculo_id ? 'selected' : ''}>${esc(nomeVeiculo(v))}</option>`).join('')}</select></label>
            ${!motoristas.length ? '<p class="full small muted" style="margin:0">Nenhum motorista cadastrado. <a href="#/motoristas">Cadastrar motoristas e veículos</a></p>' : ''}
          </div>
        </div>

        <div class="card">${cardHead('produtos', 'Produtos')}<div class="itens" id="itens"></div></div>

        <div class="card">
          <label>Forma de pagamento</label>
          <div id="cota-aviso" class="aviso-credito" hidden></div>
          <div id="credito-box"></div>
          <div class="seg" id="seg-forma" style="margin-top:6px">${Object.entries(FORMAS).filter(([k]) => k !== 'cota').map(([k, v]) => `<button type="button" class="btn ${st.forma === k ? 'on' : ''}" data-v="${k}">${v}</button>`).join('')}</div>
          <div class="form-grid" style="margin-top:14px">
            ${recebedorHTML(ed ? (S.pagamentos.find(g => g.pedido_id === ed.id && g.recebido_por)?.recebido_por || recebedorPadrao()) : recebedorPadrao(), 'receb-wrap')}
            <label id="venc-wrap">Vencimento <input type="date" name="vencimento" value="${st.vencimento}"><small id="venc-hint" class="muted" style="font-weight:500"></small></label>
            <label class="full">Observações <textarea name="obs" placeholder="Opcional">${esc(st.obs)}</textarea></label>
            ${ed ? '' : `<label class="check full"><input type="checkbox" id="auto-imp" ${localStorage.getItem('gelo_autoimp') === '1' ? 'checked' : ''}> Imprimir comprovante na impressora térmica ao salvar</label>`}
          </div>
        </div>

        <div class="sticky-total"><div class="t"><small>Total do pedido</small><b id="tot">R$ 0,00</b></div>
          <button class="btn primary big" type="submit" id="salvar">${ed ? 'Salvar alterações' : 'Salvar pedido'}</button></div>
      </form>`;

    const form = $('#fp', el);
    // cota de produto do cliente escolhido, na data do pedido
    const aplicarCota = () => {
      const c = clienteDe(st.cliente_id), d = form.data.value || hoje();
      linhas.forEach(l => { l.cq = c ? cotaDoProduto(c, l.produto_id) : null; l.est = l.cq ? estadoCota(c.id, l.cq, d, ed?.id) : null; });
    };
    const naCota = l => l.est ? Math.min(l.qtd, l.est.disp) : 0;
    const precoCobrado = l => l.cq ? precoExcedente(l.cq, l.preco) : l.preco;
    const valorLinha = l => r2((l.qtd - naCota(l)) * precoCobrado(l));
    const total = () => r2(linhas.reduce((s, l) => s + valorLinha(l), 0));
    const atualizar = () => {
      $('#tot', el).textContent = brl(total());
      linhas.forEach((l, i) => {
        $(`.item[data-i="${i}"]`, el)?.classList.toggle('tem', l.qtd > 0);
        const sub = $(`[data-sub="${i}"]`, el), nc = naCota(l);
        if (sub) sub.textContent = !(l.qtd > 0) ? '' : nc > 0 ? `🎟️ ${qtdFmt(nc)} na cota${l.qtd > nc ? ` + ${qtdFmt(r2(l.qtd - nc))} = ${brl(valorLinha(l))}` : ''}` : brl(valorLinha(l));
      });
      const tc = linhas.reduce((s2, l) => s2 + naCota(l), 0), soC = tc > 0 && total() === 0;
      const av = $('#cota-aviso', el);
      av.hidden = !(tc > 0);
      av.innerHTML = soC ? `🎟️ <b>Tudo pela cota</b> (${qtdFmt(r2(tc))} un.): este pedido <b>não gera cobrança</b>, conta só na quantidade e no carregamento.`
        : `🎟️ ${qtdFmt(r2(tc))} un. saem pela cota (sem cobrança). Só o que passou entra na forma de pagamento abaixo.`;
      $('#venc-wrap', el).hidden = st.forma !== 'prazo' || soC;
      $('#receb-wrap', el).hidden = !FORMAS_PAG[st.forma] || soC;
      if (st.forma === 'credito' && $('#credito-box', el)) renderCredito();
      $('#entrega-box', el).hidden = st.tipo !== 'entrega';
    };
    const renderItens = () => {
      aplicarCota();
      const porta = ehPorta();
      $('#sub-preco', el).textContent = porta ? 'Cliente Porta: digite o preço de cada produto nesta venda.' : 'O preço vem do cadastro de cada cliente.';
      $('#itens', el).innerHTML = linhas.map((l, i) => {
        const sem = l.preco <= 0 && !l.cq && !porta;
        const rec = porta ? precosPorta(l.produto_id, ed?.id).filter(v => v !== l.preco).slice(0, 4) : [];
        const info = porta ? `<span class="preco-porta"><span class="pp-lbl">Preço desta venda</span>
            <span class="pp-in">R$ <input inputmode="decimal" data-pr="${i}" value="${l.preco > 0 ? l.preco.toFixed(2).replace('.', ',') : ''}" placeholder="0,00" aria-label="Preço de ${esc(l.nome)} nesta venda"> / ${esc(l.unidade || 'un')}</span>
            ${rec.length ? `<span class="pp-rec">Últimos: ${rec.map(v => `<button type="button" class="pp-chip" data-ch="${i}" data-v="${v}">${brl(v)}</button>`).join('')}</span>` : ''}</span>`
          : (l.cq ? `<small class="cota-info">🎟️ Cota: ${esc(textoCota(st.cliente_id, l.cq, form.data.value || hoje(), ed?.id))} · passou: ${precoCobrado(l) > 0 ? brl(precoCobrado(l)) + '/un' : 'sem preço'}</small>`
          : sem ? '<small class="alerta">Sem preço para este cliente</small>'
          : `<small>${brl(l.preco)} / ${esc(l.unidade || 'un')}${l.origem === 'padrao' ? ' · preço padrão' : ''}</small>`);
        return `<div class="item ${sem ? 'sem-preco' : ''}" data-i="${i}">
          <div class="nome">${esc(l.nome)}${info}</div><div class="sub" data-sub="${i}"></div>
          <div class="stepper"><button type="button" class="btn" data-m="${i}" aria-label="Diminuir" ${sem ? 'disabled' : ''}>−</button>
            <input inputmode="decimal" data-q="${i}" value="${l.qtd || ''}" placeholder="0" aria-label="Quantidade de ${esc(l.nome)}" ${sem ? 'disabled' : ''}>
            <button type="button" class="btn" data-p="${i}" aria-label="Aumentar" ${sem ? 'disabled' : ''}>+</button></div></div>`;
      }).join('') || '<p class="vazio">Nenhum produto ativo. Cadastre em Produtos.</p>';
      $$('[data-m]', el).forEach(b => b.onclick = () => { const i = +b.dataset.m; linhas[i].qtd = Math.max(0, r2(linhas[i].qtd - 1)); $(`[data-q="${i}"]`, el).value = linhas[i].qtd || ''; atualizar(); });
      $$('[data-p]', el).forEach(b => b.onclick = () => { const i = +b.dataset.p; linhas[i].qtd = r2(linhas[i].qtd + 1); $(`[data-q="${i}"]`, el).value = linhas[i].qtd; atualizar(); });
      $$('[data-q]', el).forEach(inp => inp.oninput = () => { linhas[+inp.dataset.q].qtd = Math.max(0, num(inp.value)); atualizar(); });
      $$('[data-pr]', el).forEach(inp => inp.oninput = () => { const l = linhas[+inp.dataset.pr]; l.preco = Math.max(0, r2(num(inp.value))); l.origem = 'manual'; atualizar(); });
      $$('[data-ch]', el).forEach(b => b.onclick = () => {
        const i = +b.dataset.ch, l = linhas[i]; l.preco = Number(b.dataset.v); l.origem = 'manual';
        const inp = $(`[data-pr="${i}"]`, el); if (inp) inp.value = l.preco.toFixed(2).replace('.', ',');
        atualizar();
      });
      atualizar();
    };
    const sugerirVenc = () => {
      if (st.forma !== 'prazo') return;
      const pz = Number(clienteDe(st.cliente_id)?.prazo_dias) || 0;
      form.vencimento.value = addDias(form.data.value || hoje(), pz);
      $('#venc-hint', el).textContent = `Prazo do cliente: ${pz} dia(s)`;
    };
    const ajustarForma = () => {
      if (ed) return;
      st.forma = clienteDe(st.cliente_id)?.forma_padrao || 'dinheiro';
      $$('#seg-forma button', el).forEach(x => x.classList.toggle('on', x.dataset.v === st.forma));
    };
    const ajustarTipo = () => {
      if (ed || st.tipo === 'saldo') return;
      st.tipo = clienteDe(st.cliente_id) === clientePorta() ? 'retirada' : 'entrega';
      $$('#seg-tipo button', el).forEach(x => x.classList.toggle('on', x.dataset.v === st.tipo));
    };
    const renderCredito = () => {
      const box = $('#credito-box', el);
      const c = creditoCliente(st.cliente_id) + (ed ? soma(S.pagamentos.filter(g => g.pedido_id === ed.id && g.forma === 'credito'), g => g.valor) : 0);
      const bc = $('#seg-forma [data-v="credito"]', el); if (bc) bc.hidden = !(c > 0 || st.forma === 'credito');
      if (st.forma === 'credito') {
        const falta = r2(total() - c);
        box.innerHTML = c > 0 ? `<div class="aviso-credito">Saldo de crédito do cliente: <b>${brl(c)}</b>. ${falta > 0 ? `O crédito não cobre tudo: faltam <b>${brl(falta)}</b>, que ficam em aberto (a prazo).` : 'Este pedido será pago com o crédito.'}</div>`
          : '<div class="aviso-divida">Este cliente <b>não tem crédito</b>. Lance um adiantamento em Clientes → cliente → <b>Adicionar crédito</b>, ou escolha outra forma.</div>';
        return;
      }
      if (ed) { box.innerHTML = ''; return; }
      const marcado = $('#usar-cred', el) ? $('#usar-cred', el).checked : false;
      const i = st.cliente_id ? infoCliente(st.cliente_id) : null;
      box.innerHTML = (c > 0 && FORMAS_PAG[st.forma] ? `<label class="check aviso-credito"><input type="checkbox" id="usar-cred" ${marcado ? 'checked' : ''}> Descontar do crédito do cliente (saldo <b>${brl(c)}</b>) e cobrar só o resto</label>` : '')
        + (i && i.vencido > 0 ? `<div class="aviso-divida">Atenção: cliente <b>inadimplente</b>, com <b>${brl(i.vencido)}</b> vencido${i.noPrazo > 0 ? ` e ${brl(i.noPrazo)} em aberto` : ''}.</div>`
          : i && i.deve > 0 ? `<div class="aviso-divida" style="background:var(--amber-50);color:var(--amber)">Cliente com <b>${brl(i.deve)}</b> em aberto (ainda no prazo).</div>` : '');
    };
    const trocarCliente = () => { ajustarTipo(); ajustarForma(); precificar(); renderItens(); sugerirVenc(); renderCredito(); atualizar(); };

    $$('#seg-tipo button', el).forEach(b => b.onclick = () => { st.tipo = b.dataset.v; $$('#seg-tipo button', el).forEach(x => x.classList.toggle('on', x === b)); atualizar(); });
    $$('#seg-forma button', el).forEach(b => b.onclick = () => {
      st.forma = b.dataset.v; $$('#seg-forma button', el).forEach(x => x.classList.toggle('on', x === b));
      if (st.forma === 'prazo' && !form.vencimento.value) sugerirVenc();
      renderCredito(); atualizar();
    });
    form.cliente.onchange = () => { st.cliente_id = form.cliente.value; trocarCliente(); };
    form.data.onchange = () => { sugerirVenc(); renderItens(); };
    form.motorista.onchange = () => {
      st.motorista_id = form.motorista.value;
      const v = motoristaDe(st.motorista_id)?.veiculo_id;
      if (v && veiculoDe(v)) { form.veiculo.value = v; st.veiculo_id = v; }
    };
    form.veiculo.onchange = () => { st.veiculo_id = form.veiculo.value; };
    $('#novo-cli', el).onclick = () => formCliente(null, c => {
      const o = document.createElement('option'); o.value = c.id; o.textContent = c.nome;
      form.cliente.appendChild(o); form.cliente.value = c.id; st.cliente_id = c.id; trocarCliente();
    });
    $('#ed-precos', el).onclick = () => { if (st.cliente_id) formCliente(st.cliente_id, () => { precificar(); renderItens(); }); };
    const autoImp = $('#auto-imp', el);
    if (autoImp) autoImp.onchange = () => localStorage.setItem('gelo_autoimp', autoImp.checked ? '1' : '0');
    ajustarTipo();
    ajustarForma();
    renderItens();
    if (!ed) sugerirVenc();
    renderCredito();
    atualizar();

    form.onsubmit = e => {
      e.preventDefault();
      aplicarCota();
      const itens = [];
      linhas.filter(l => l.qtd > 0).forEach(l => {
        const nc = naCota(l), resto = r2(l.qtd - nc);
        if (nc > 0) itens.push({ produto_id: l.produto_id, nome: l.nome, qtd: nc, preco: 0, cota: true });
        if (resto > 0) itens.push({ produto_id: l.produto_id, nome: l.nome, qtd: resto, preco: precoCobrado(l) });
      });
      const tot = total();
      const soCota = itens.length > 0 && tot === 0 && itens.every(i => i.cota);
      const cli = clienteDe(st.cliente_id);
      if (!cli) return toast('Escolha o cliente.', true);
      if (!itens.length) return toast('Informe a quantidade de pelo menos um produto.', true);
      if (ehPorta()) { const sp = itens.find(i => !i.cota && !(i.preco > 0)); if (sp) return toast(`Informe o preço de ${sp.nome} nesta venda.`, true); }
      if (itens.some(i => !i.cota && !(i.preco > 0))) return toast('Há produto sem preço para este cliente (ou a cota acabou e não há preço do excedente). Cadastre o preço no cliente.', true);
      if (!soCota && st.forma === 'prazo' && !form.vencimento.value) return toast('Informe o vencimento.', true);
      const receb = FORMAS_PAG[st.forma] && !soCota ? lerRecebedor(form) : null;
      if (receb === false) return;
      const credDisp = creditoCliente(cli.id) + (ed ? soma(S.pagamentos.filter(g => g.pedido_id === ed.id && g.forma === 'credito'), g => g.valor) : 0);
      if (!soCota && st.forma === 'credito' && credDisp <= 0) return toast('Este cliente não tem crédito. Lance um adiantamento em Clientes ou escolha outra forma.', true);
      const entrega = st.tipo === 'entrega';
      const row = {
        data: form.data.value, cliente_id: cli.id, cliente_nome: cli.nome, tipo: st.tipo, itens, total: tot, forma: soCota ? 'cota' : st.forma,
        vencimento: soCota ? null : st.forma === 'prazo' ? form.vencimento.value
          : st.forma === 'credito' && tot > credDisp ? addDias(form.data.value, Number(cli.prazo_dias) || 0) : null, observacoes: form.obs.value.trim() || null,
        motorista_id: entrega ? (st.motorista_id || null) : null, veiculo_id: entrega ? (st.veiculo_id || null) : null
      };
      seguro(async () => {
        if (ed) {
          await upd('pedidos', ed.id, row);
          if (gratis(row) || row.forma === 'cota') {
            await devolverCredito(ed.id);
            for (const pg of S.pagamentos.filter(p => p.pedido_id === ed.id)) await del('pagamentos', pg.id);
          } else if (row.forma === 'credito') {
            await devolverCredito(ed.id);
            for (const pg of S.pagamentos.filter(p => p.pedido_id === ed.id)) await del('pagamentos', pg.id);
            await usarCredito(cli.id, ed.id, Math.min(creditoCliente(cli.id), tot), row.data);
          } else if (FORMAS_PAG[row.forma]) {
            const doCred = soma(S.pagamentos.filter(p => p.pedido_id === ed.id && p.forma === 'credito'), p => p.valor);
            for (const pg of S.pagamentos.filter(p => p.pedido_id === ed.id && p.forma !== 'credito')) await del('pagamentos', pg.id);
            const resto = r2(tot - doCred);
            if (resto > 0) await add('pagamentos', { pedido_id: ed.id, data: row.data, valor: resto, forma: row.forma, recebido_por: receb });
          }
          toast('Pedido atualizado.'); go('pedidos');
        } else {
          const ped = await add('pedidos', row);
          const querCred = row.forma === 'credito' || (FORMAS_PAG[row.forma] && $('#usar-cred', el)?.checked);
          const usado = querCred ? await usarCredito(cli.id, ped.id, Math.min(creditoCliente(cli.id), tot), row.data) : 0;
          const resto = r2(tot - usado);
          if (FORMAS_PAG[row.forma] && resto > 0) await add('pagamentos', { pedido_id: ped.id, data: row.data, valor: resto, forma: row.forma, recebido_por: receb });
          toast(`Pedido nº ${numPedido(ped)} salvo: ${brl(tot)} — ${cli.nome}${soCota ? ' (tudo pela cota)' : itens.some(i => i.cota) ? ' (parte pela cota)' : ''}${usado > 0 ? ` (usou ${brl(usado)} de crédito)` : ''}${row.forma === 'credito' && resto > 0 ? ` · ${brl(resto)} ficou em aberto` : ''}`);
          if ($('#auto-imp', el)?.checked) imprimirCupom(ped.id);
          ultimoSalvo = ped.id;
          const dataUsada = row.data;
          render();
          const f2 = $('#fp'); if (f2) f2.data.value = dataUsada;
        }
      }, $('#salvar', el));
    };
  }
  let ultimoSalvo = null;
  ROUTES.novo = el => {
    vPedidoForm(el, null);
    const u = ultimoSalvo && S.pedidos.find(p => p.id === ultimoSalvo);
    if (!u) return;
    el.querySelector('.page-head')?.insertAdjacentHTML('afterend', `<div class="ultimo-salvo">✅ Último pedido salvo: <b>nº ${numPedido(u)} · ${esc(nomeCliente(u))} · ${brl(u.total)}</b>
      <span class="acoes"><a class="btn sm" href="#/pedido/${u.id}">✏️ Editar</a><button type="button" class="btn sm" id="us-ver">Ver</button><button type="button" class="btn sm" id="us-x" aria-label="Fechar aviso">×</button></span></div>`);
    $('#us-ver', el).onclick = () => verPedido(u.id);
    $('#us-x', el).onclick = () => { ultimoSalvo = null; const b = $('.ultimo-salvo', el); if (b) b.outerHTML = ''; };
  };
  ROUTES.pedido = (el, id) => vPedidoForm(el, id);

  // ================= PEDIDOS =================
  ROUTES.pedidos = el => {
    const f = F.ped, q = f.q.trim().toLowerCase();
    const lista = S.pedidos.filter(p => p.data >= f.ini && p.data <= f.fim
      && (!f.cliente || p.cliente_id === f.cliente) && (!f.tipo || p.tipo === f.tipo)
      && (!f.forma || p.forma === f.forma) && (!f.status || statusDe(p) === f.status)
      && (!f.motorista || p.motorista_id === f.motorista)
      && (!q || (numPedido(p) + ' ' + nomeCliente(p) + ' ' + resumoItens(p) + ' ' + transporte(p) + ' ' + (p.observacoes || '')).toLowerCase().includes(q))
    ).sort(ordPedidos);
    const sel = (name, opts, val, todos) => `<select data-f="${name}" aria-label="${todos}"><option value="">${todos}</option>${opts.map(([k, v]) => `<option value="${k}" ${val === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;

    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>Pedidos</h1><div class="sub">${descPeriodo(f)} · ${lista.length} pedido(s)</div></div>
        <div class="actions"><button class="btn" id="rota">🖨 Relatório de rota</button><button class="btn" id="exp">Exportar Excel</button><a class="btn primary" href="#/novo">+ Novo pedido</a></div></div>
      ${periodoHTML(f)}
      <div class="filtros">
        <input type="search" id="q-ped" placeholder="Buscar cliente, produto, placa…" value="${esc(f.q)}">
        ${sel('cliente', [...S.clientes].sort(porNome).map(c => [c.id, c.nome]), f.cliente, 'Todos os clientes')}
        ${sel('motorista', [...S.motoristas].sort(porNome).map(m => [m.id, m.nome]), f.motorista, 'Todos os motoristas')}
        ${sel('status', Object.entries(STATUS), f.status, 'Todos os status')}
        ${sel('tipo', Object.entries(TIPOS), f.tipo, 'Todos os tipos')}
        ${sel('forma', Object.entries(FORMAS), f.forma, 'Todas as formas')}
      </div>
      <div class="card tbl-wrap"><table class="tbl cards"><thead><tr><th>Data</th><th>Cliente</th><th>Itens</th><th>Tipo</th><th>Motorista / veículo</th><th>Forma</th><th class="num">Total</th><th class="num">Em aberto</th><th>Status</th><th></th></tr></thead>
        <tbody>${lista.map(p => `<tr class="click" data-id="${p.id}">
          <td data-label="Data">${dt(p.data)}<div class="small muted">nº ${numPedido(p)}</div></td><td data-label="Cliente"><b>${esc(nomeCliente(p))}</b></td>
          <td data-label="Itens" class="small">${esc(resumoItens(p))}</td><td data-label="Tipo">${TIPOS[p.tipo] || ''}</td>
          <td data-label="Motorista" class="small">${esc(transporte(p) || '—')}</td>
          <td data-label="Forma">${FORMAS[p.forma] || ''}</td><td data-label="Total" class="num"><b>${brl(p.total)}</b></td>
          <td data-label="Em aberto" class="num">${saldoDe(p) > 0 ? brl(saldoDe(p)) : '—'}</td><td data-label="Status">${tagsPedido(p)}</td>
          <td data-label="">${p.tipo === 'adiantamento' ? '' : `<a class="btn sm" href="#/pedido/${p.id}" data-editar>✏️ Editar</a>`}</td></tr>`).join('')
        || '<tr><td colspan="10" class="vazio">Nenhum pedido encontrado com esses filtros.</td></tr>'}</tbody>
        ${lista.length ? `<tfoot><tr><td colspan="6" data-label="">Total</td><td class="num" data-label="Total">${brl(soma(lista, p => p.total))}</td><td class="num" data-label="Em aberto">${brl(soma(lista, p => Math.max(0, saldoDe(p))))}</td><td></td><td></td></tr></tfoot>` : ''}
      </table></div>`;
    bindPeriodo(el, f);
    buscaComFoco($('#q-ped', el), f, 'q');
    $('#rota', el).onclick = () => modalRota(f.ini, f.motorista, f.fim);
    $$('select[data-f]', el).forEach(i => i.onchange = () => { f[i.dataset.f] = i.value; refresh(); });
    $$('tr[data-id]', el).forEach(tr => tr.onclick = e => { if (!e.target.closest('[data-editar]')) verPedido(tr.dataset.id); });
    $('#exp', el).onclick = () => csv(`pedidos_${f.ini}_a_${f.fim}.csv`,
      ['Data', 'Cliente', 'Tipo', 'Itens', 'Motorista', 'Veículo', 'Forma', 'Vencimento', 'Total', 'Pago', 'Em aberto', 'Status', 'Observações'],
      lista.map(p => [dt(p.data) + ' nº ' + numPedido(p), nomeCliente(p), TIPOS[p.tipo], resumoItens(p), motoristaDe(p.motorista_id)?.nome || '', nomeVeiculo(veiculoDe(p.veiculo_id)),
        FORMAS[p.forma], dt(p.vencimento), Number(p.total), pagoDe(p), Math.max(0, saldoDe(p)), STATUS[statusDe(p)], p.observacoes || '']));
  };

  function verPedido(id) {
    const p = S.pedidos.find(x => x.id === id); if (!p) return;
    const pgs = S.pagamentos.filter(x => x.pedido_id === id).sort((a, b) => a.data.localeCompare(b.data));
    const ov = modal(`Pedido nº ${numPedido(p)} — ${nomeCliente(p)}`, `
      <div class="linhas">
        <div class="linha"><span>Data</span><b>${dt(p.data)}</b></div>
        <div class="linha"><span>Tipo</span><span>${TIPOS[p.tipo]}</span></div>
        ${p.tipo === 'entrega' ? `<div class="linha"><span>Motorista</span><span>${esc(motoristaDe(p.motorista_id)?.nome || '—')}</span></div>
        <div class="linha"><span>Veículo</span><span>${esc(nomeVeiculo(veiculoDe(p.veiculo_id)) || '—')}</span></div>` : ''}
        <div class="linha"><span>Forma</span><span>${FORMAS[p.forma]}${p.vencimento ? ` · vence ${dt(p.vencimento)}` : ''}</span></div>
        <div class="linha"><span>Status</span>${tagsPedido(p)}</div>
      </div>
      <h3 style="margin:18px 0 6px">Itens</h3>
      <div class="linhas">${(p.itens || []).map(i => `<div class="linha"><span>${qtdFmt(i.qtd)} × ${esc(i.nome)} <span class="muted">(${i.cota ? '🎟️ cota' : brl(i.preco)})</span></span><span class="num">${brl(i.qtd * i.preco)}</span></div>`).join('')}
        <div class="linha total"><span>Total</span><span class="num">${brl(p.total)}</span></div></div>
      <h3 style="margin:18px 0 6px">Pagamentos</h3>
      <div class="linhas">${pgs.map(g => Number(g.valor) < 0
        ? `<div class="linha"><span>${dt(g.data)} · <span class="badge f-credito">Crédito usado em outro pedido</span></span><span class="num">− ${brl(-g.valor)}</span></div>`
        : `<div class="linha"><span>${dt(g.data)} · <span class="badge f-${g.forma}">${FORMA_LBL[g.forma] || g.forma}</span>${quemRecebeu(g) ? ` <span class="badge b-quem">👤 ${esc(quemRecebeu(g))}</span>` : ''}</span><span class="num">${brl(g.valor)} <button class="btn sm danger" data-estornar="${g.id}">Estornar</button></span></div>`).join('') || '<p class="muted small">Nenhum pagamento.</p>'}
        <div class="linha total"><span>Em aberto</span><span class="num">${brl(Math.max(0, saldoDe(p)))}</span></div></div>
      ${p.observacoes ? `<p class="small"><b>Obs.:</b> ${esc(p.observacoes)}</p>` : ''}`,
      `<button class="btn danger" id="exc">Excluir</button><button class="btn" id="imp-cupom">Imprimir comprovante</button>${p.tipo === 'adiantamento' ? '' : `<a class="btn primary" href="#/pedido/${p.id}" id="edt">✏️ Editar pedido</a>`}${saldoDe(p) > 0 ? '<button class="btn success" id="rec">Receber</button>' : ''}`);
    $('#edt', ov) && ($('#edt', ov).onclick = () => fecharModal());
    $('#imp-cupom', ov).onclick = () => imprimirCupom(id);
    $('#rec', ov) && ($('#rec', ov).onclick = () => receberPedido(id));
    $('#exc', ov).onclick = () => {
      if (pgs.some(g => Number(g.valor) < 0)) return toast('O crédito deste pedido já foi usado em outro pedido. Exclua ou estorne aquele primeiro.', true);
      if (!confirm('Excluir este pedido e seus pagamentos? Não dá para desfazer.')) return;
      seguro(async () => {
        await devolverCredito(id);
        for (const g of S.pagamentos.filter(x => x.pedido_id === id)) await del('pagamentos', g.id);
        await del('pedidos', id); fecharModal(); toast('Pedido excluído.'); refresh();
      });
    };
    $$('[data-estornar]', ov).forEach(b => b.onclick = () => {
      if (!confirm('Estornar (apagar) este pagamento?')) return;
      seguro(async () => {
        const g = S.pagamentos.find(x => x.id === b.dataset.estornar);
        if (g && g.forma === 'credito') await devolverCredito(id);
        await del('pagamentos', b.dataset.estornar); toast('Pagamento estornado.'); refresh(); verPedido(id);
      });
    });
  }

  const formaPagHTML = (sel = 'dinheiro') => `<select name="forma">${Object.entries(FORMAS_PAG).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${v}</option>`).join('')}</select>`;

  function receberPedido(id) {
    const p = S.pedidos.find(x => x.id === id); const saldo = saldoDe(p);
    const ov = modal('Receber pagamento', `<form id="fr" class="form-grid">
        <p class="full" style="margin:0">${esc(nomeCliente(p))} · pedido de ${dt(p.data)} · em aberto <b>${brl(saldo)}</b></p>
        <label>Valor recebido <input name="valor" inputmode="decimal" value="${moedaInput(saldo)}" required></label>
        <label>Data <input type="date" name="data" value="${hoje()}" required></label>
        <label>Forma ${formaPagHTML()}</label>${recebedorHTML()}</form>`,
      '<button class="btn" data-close>Cancelar</button><button class="btn success" id="ok">Confirmar recebimento</button>');
    $('#ok', ov).onclick = () => {
      const fr = $('#fr', ov), v = r2(num(fr.valor.value));
      if (v <= 0) return toast('Valor inválido.', true);
      const receb = lerRecebedor(fr); if (receb === false) return;
      if (v > saldo && !confirm(`O valor (${brl(v)}) é maior que o saldo (${brl(saldo)}). A diferença de ${brl(v - saldo)} ficará como CRÉDITO do cliente. Continuar?`)) return;
      seguro(async () => {
        await add('pagamentos', { pedido_id: id, data: fr.data.value, valor: v, forma: fr.forma.value, recebido_por: receb });
        fecharModal(); toast('Recebimento registrado.'); refresh();
      }, $('#ok', ov));
    };
  }

  // ================= A RECEBER =================
  // Dinheiro que entrou de cada cliente no período, por forma (Dinheiro, Pix, cartões)
  function recebidosPorCliente(ini, fim) {
    const ped = new Map(S.pedidos.map(p => [p.id, p]));
    const m = new Map();
    S.pagamentos.filter(g => g.data >= ini && g.data <= fim && FORMAS_PAG[g.forma] && Number(g.valor) > 0).forEach(g => {
      const p = ped.get(g.pedido_id); if (!p) return;
      const k = p.cliente_id || '_' + nomeCliente(p);
      const r = m.get(k) || { id: p.cliente_id, nome: nomeCliente(p), ...zeroFormas(), antigo: 0 };
      r[g.forma] = r2(r[g.forma] + Number(g.valor)); r.total = r2(r.total + Number(g.valor));
      if ((p.data < ini || p.tipo === 'saldo') && g.observacoes !== 'Pago a mais (crédito)') r.antigo = r2(r.antigo + Number(g.valor));
      m.set(k, r);
    });
    return m;
  }
  // Prestação de contas: tudo que o funcionário recebeu menos tudo que ele já entregou, por forma
  function contasFuncionario(fid, ignorar = null) {
    const rec = zeroFormas(), pre = zeroFormas(), pend = zeroFormas();
    S.pagamentos.forEach(g => { if (g.recebido_por === fid && FORMAS_PAG[g.forma]) { rec[g.forma] = r2(rec[g.forma] + Number(g.valor)); rec.total = r2(rec.total + Number(g.valor)); } });
    S.prestacoes.forEach(x => { if (x.funcionario_id === fid && x.id !== ignorar) Object.keys(FORMAS_PAG).forEach(k => { const v = Number(x.valores?.[k]) || 0; pre[k] = r2(pre[k] + v); pre.total = r2(pre.total + v); }); });
    Object.keys(FORMAS_PAG).forEach(k => { pend[k] = r2(rec[k] - pre[k]); pend.total = r2(pend.total + pend[k]); });
    return { rec, pre, pend };
  }
  const pendBadge = v => Math.abs(v) < 0.005 ? '<span class="badge b-pago">Em dia ✓</span>'
    : v > 0 ? `<span class="badge b-vencido">Falta prestar ${brl(v)}</span>` : `<span class="badge b-credito">Entregou ${brl(-v)} a mais</span>`;

  // Quanto cada funcionário recebeu no período, por forma (para conferir o dinheiro de cada um)
  function recebidosPorFuncionario(ini, fim) {
    const m = new Map();
    S.pagamentos.filter(g => g.data >= ini && g.data <= fim && FORMAS_PAG[g.forma] && Number(g.valor) > 0).forEach(g => {
      const k = g.recebido_por || '_';
      const r = m.get(k) || { id: g.recebido_por || null, nome: quemRecebeu(g) || 'Não informado', ...zeroFormas(), n: 0 };
      r[g.forma] = r2(r[g.forma] + Number(g.valor)); r.total = r2(r.total + Number(g.valor)); r.n++;
      m.set(k, r);
    });
    return [...m.values()].sort((a, b) => (a.id ? 0 : 1) - (b.id ? 0 : 1) || b.total - a.total);
  }
  const quebraFormas = r => Object.keys(FORMAS_PAG).filter(k => r[k] > 0).map(k => `<span class="badge f-${k}">${FORMAS_PAG[k]} ${brl(r[k])}</span>`).join('') || '<span class="muted">—</span>';

  function dividasPorCliente() {
    const m = new Map();
    S.pedidos.filter(p => saldoDe(p) > 0).forEach(p => {
      const k = p.cliente_id || '_';
      if (!m.has(k)) m.set(k, { id: p.cliente_id, nome: nomeCliente(p), pedidos: [], total: 0, vencido: 0, maisAntigo: null });
      const g = m.get(k); const s = saldoDe(p);
      g.pedidos.push(p); g.total = r2(g.total + s);
      if (statusDe(p) === 'vencido') { g.vencido = r2(g.vencido + s); if (!g.maisAntigo || p.vencimento < g.maisAntigo) g.maisAntigo = p.vencimento; }
    });
    return [...m.values()];
  }
  function linkWhats(c, g) {
    const tel = String(c?.telefone || '').replace(/\D/g, '');
    if (!tel) return '';
    const fone = tel.length <= 11 ? '55' + tel : tel;
    const linhas = [...g.pedidos].sort((a, b) => a.data.localeCompare(b.data)).map(p => `• ${dt(p.data)} — ${brl(saldoDe(p))}${p.vencimento ? ` (venc. ${dt(p.vencimento)})` : ''}`).join('\n');
    const msg = `Olá ${c.nome}, tudo bem? Aqui é da ${EMPRESA()}.\nSegue o resumo dos valores em aberto:\n${linhas}\n*Total: ${brl(g.total)}*\nPodemos combinar o pagamento? Obrigado!`;
    return `https://wa.me/${fone}?text=${encodeURIComponent(msg)}`;
  }

  ROUTES.receber = el => {
    const f = F.rec, q = f.q.trim().toLowerCase();
    const todos = dividasPorCliente();
    const totGeral = soma(todos, g => g.total), totVenc = soma(todos, g => g.vencido);
    const nVenc = todos.filter(g => g.vencido > 0).length;
    const grupos = todos.filter(g => (!q || g.nome.toLowerCase().includes(q)) && (f.so !== 'vencidos' || g.vencido > 0))
      .sort((a, b) => b.vencido - a.vencido || b.total - a.total);
    const recs = [...recebidosPorCliente(f.ini, f.fim).values()].sort((a, b) => b.total - a.total);
    const tf = k => soma(recs, r => r[k]);
    const totRec = tf('total'), totAnt = tf('antigo');
    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>A receber e recebimentos</h1><div class="sub">Quanto entrou (Dinheiro, Pix, cartões), quem está devendo e quem está atrasado</div></div><div class="actions"><button class="btn" id="exp-rec">Excel dos recebimentos</button><button class="btn" id="exp">Excel do que falta receber</button></div></div>

      <div class="card">${cardHead('check', 'Recebido no período')}
        ${periodoHTML(f)}
        <div class="pays">${[...Object.keys(FORMAS_PAG).map(k => `<div class="pay" style="--c:${PAY_COR[k]}"><div class="nm">${FORMAS_PAG[k]}<span>${recs.filter(r => r[k] > 0).length} cliente(s)</span></div><div class="v">${brl(tf(k))}</div></div>`),
          `<div class="pay" style="--c:var(--primary)"><div class="nm">Total recebido<span>${descPeriodo(f)}</span></div><div class="v">${brl(totRec)}</div>
            <div class="r"><span>Fiado antigo recebido</span><span>${brl(totAnt)}</span></div></div>`].join('')}</div>
        ${recs.length ? `<details class="mt"><summary class="btn sm">Ver quanto cada cliente pagou (${recs.length})</summary>
          <div class="tbl-wrap" style="margin-top:10px"><table class="tbl cards"><thead><tr><th>Cliente</th>${Object.values(FORMAS_PAG).map(l => `<th class="num">${l}</th>`).join('')}<th class="num">Total</th></tr></thead>
          <tbody>${recs.map(r => `<tr><td data-label="Cliente"><b>${esc(r.nome)}</b>${r.antigo > 0 ? `<div class="small muted">${brl(r.antigo)} de fiado antigo</div>` : ''}</td>
            ${Object.keys(FORMAS_PAG).map(k => `<td data-label="${FORMAS_PAG[k]}" class="num ${r[k] ? '' : 'muted'}">${r[k] ? brl(r[k]) : '—'}</td>`).join('')}<td data-label="Total" class="num"><b>${brl(r.total)}</b></td></tr>`).join('')}</tbody>
          <tfoot><tr><td>Total</td>${Object.keys(FORMAS_PAG).map(k => `<td class="num">${brl(tf(k))}</td>`).join('')}<td class="num">${brl(totRec)}</td></tr></tfoot></table></div></details>`
          : '<p class="vazio">Nenhum recebimento no período.</p>'}
        ${(() => { const pf = recebidosPorFuncionario(f.ini, f.fim); return pf.length ? `<h3 class="mt" style="margin:16px 0 8px">Quem recebeu</h3>
          <div class="linhas">${pf.map(r => `<div class="linha"><span><b>👤 ${esc(r.nome)}</b> <span class="muted small">· ${r.n} pagamento(s)</span><span class="tags" style="margin-top:4px">${quebraFormas(r)}${r.id ? pendBadge(contasFuncionario(r.id).pend.total) : ''}</span></span><span class="num"><b>${brl(r.total)}</b></span></div>`).join('')}</div>` : ''; })()}</div>

      <h2 class="mt" style="margin-bottom:10px">Quem está devendo (hoje)</h2>
      <div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))">
        <div class="stat t-blue"><div class="ic">${ico('receber')}</div><div><div class="lbl">Total a receber</div><div class="val">${brl(totGeral)}</div><div class="sub">${todos.length} cliente(s)</div></div></div>
        <div class="stat t-red"><div class="ic">${ico('clock')}</div><div><div class="lbl">Inadimplência</div><div class="val">${brl(totVenc)}</div><div class="sub">${nVenc} cliente(s) com prazo vencido</div></div></div>
        <div class="stat t-green"><div class="ic">${ico('check')}</div><div><div class="lbl">Em aberto (no prazo)</div><div class="val">${brl(r2(totGeral - totVenc))}</div><div class="sub">ainda dentro do prazo</div></div></div>
        <div class="stat t-orange"><div class="ic">${ico('tag')}</div><div><div class="lbl">Créditos de clientes</div><div class="val">${brl(soma(S.clientes, c => creditoCliente(c.id)))}</div><div class="sub">${S.clientes.filter(c => creditoCliente(c.id) > 0).length} cliente(s) pagaram a mais</div></div></div>
      </div>
      <div class="filtros"><input type="search" id="q-rec" placeholder="Buscar cliente…" value="${esc(f.q)}">
        <div class="seg"><button class="btn ${f.so !== 'vencidos' ? 'on' : ''}" data-so="">Todos</button><button class="btn ${f.so === 'vencidos' ? 'on' : ''}" data-so="vencidos">Só inadimplentes</button></div></div>
      <div class="card tbl-wrap"><table class="tbl cards"><thead><tr><th>Cliente</th><th class="num">Pedidos</th><th class="num">Em aberto</th><th class="num">Vencido</th><th>Atraso</th><th></th></tr></thead>
        <tbody>${grupos.map(g => {
          const c = clienteDe(g.id); const w = linkWhats(c, g);
          const atraso = g.maisAntigo ? diasEntre(g.maisAntigo, hoje()) : 0;
          return `<tr><td data-label="Cliente"><b>${esc(g.nome)}</b>${c?.telefone ? `<div class="small muted">${esc(c.telefone)}</div>` : ''}</td>
            <td data-label="Pedidos" class="num">${g.pedidos.length}</td><td data-label="Em aberto" class="num"><b>${brl(g.total)}</b></td>
            <td data-label="Vencido" class="num ${g.vencido > 0 ? 'neg' : ''}">${brl(g.vencido)}</td>
            <td data-label="Atraso"><span class="tags">${atraso > 0 ? `<span class="badge b-vencido">${atraso} dia(s) de atraso</span>` : '<span class="badge b-pendente">no prazo</span>'}${g.id && creditoCliente(g.id) > 0 ? `<span class="badge b-credito">Crédito ${brl(creditoCliente(g.id))}</span>` : ''}</span></td>
            <td data-label=""><div class="actions">${g.id ? `<button class="btn sm success" data-rec="${g.id}">Receber</button><button class="btn sm" data-ver="${g.id}">Extrato</button>` : ''}
              ${w ? `<a class="btn sm" href="${w}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div></td></tr>`;
        }).join('') || '<tr><td colspan="6" class="vazio">Nenhuma conta em aberto. 🎉</td></tr>'}</tbody></table></div>`;
    buscaComFoco($('#q-rec', el), f, 'q');
    bindPeriodo(el, f);
    $('#exp-rec', el).onclick = () => {
      const ped = new Map(S.pedidos.map(p => [p.id, p]));
      const pg = S.pagamentos.filter(g => g.data >= f.ini && g.data <= f.fim && FORMAS_PAG[g.forma] && Number(g.valor) > 0).sort((a, b) => a.data.localeCompare(b.data));
      csv(`recebimentos_${f.ini}_a_${f.fim}.csv`, ['Data do pagamento', 'Cliente', 'Pedido nº', 'Data do pedido', 'Forma', 'Valor', 'Recebido por', 'Observação'],
        pg.map(g => { const p = ped.get(g.pedido_id); return [dt(g.data), p ? nomeCliente(p) : '', p ? numPedido(p) : '', p ? dt(p.data) : '', FORMAS_PAG[g.forma], Number(g.valor), quemRecebeu(g), g.observacoes || '']; }));
    };
    $$('[data-so]', el).forEach(b => b.onclick = () => { f.so = b.dataset.so; refresh(); });
    $$('[data-rec]', el).forEach(b => b.onclick = () => receberCliente(b.dataset.rec));
    $$('[data-ver]', el).forEach(b => b.onclick = () => verCliente(b.dataset.ver));
    $('#exp', el).onclick = () => csv(`a_receber_${hoje()}.csv`, ['Cliente', 'Telefone', 'Data pedido', 'Vencimento', 'Total pedido', 'Em aberto', 'Status'],
      todos.flatMap(g => g.pedidos.map(p => [g.nome, clienteDe(g.id)?.telefone || '', dt(p.data), dt(p.vencimento), Number(p.total), saldoDe(p), STATUS[statusDe(p)]])));
  };

  // ================= PENDÊNCIAS: por cliente, com relatório para enviar =================
  const ordenaAbertos = (a, b) => (a.vencimento || a.data).localeCompare(b.vencimento || b.data) || a.data.localeCompare(b.data);
  const foneWhats = c => { const t = String(c?.telefone || '').replace(/\D/g, ''); return t ? (t.length <= 11 ? '55' + t : t) : ''; };
  function textoPendencias(c, g) {
    const linhas = [...g.pedidos].sort(ordenaAbertos).map(p => `• ${dt(p.data)} · pedido nº ${numPedido(p)}${p.vencimento ? ` · venc. ${dt(p.vencimento)}` : ''} — ${brl(saldoDe(p))}`).join('\n');
    const cred = g.id ? creditoCliente(g.id) : 0;
    return `Olá ${c?.nome || g.nome}, tudo bem? Aqui é da ${EMPRESA()}.\nSegue o relatório das pendências em aberto:\n${linhas}\n*Total em aberto: ${brl(g.total)}*${g.vencido > 0 ? `\nVencido: ${brl(g.vencido)}` : ''}${cred > 0 ? `\nCrédito disponível: ${brl(cred)} (abatido nos próximos pedidos)` : ''}\nPodemos combinar o pagamento? Obrigado!`;
  }
  const CSS_PEND = `@page{size:A4;margin:12mm}*{box-sizing:border-box}
    body{margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111}
    header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0a2540;padding-bottom:10px;margin-bottom:14px}
    .marca{display:flex;gap:10px;align-items:center}.marca img{width:56px;height:56px;object-fit:contain}
    .emp{font-size:20px;font-weight:800;color:#0a2540}.muted{color:#666}.info{text-align:right;line-height:1.5}
    h1{font-size:15px;margin:0 0 10px;color:#0a2540;letter-spacing:.04em}
    table{width:100%;border-collapse:collapse}th,td{border:1px solid #9aa7b5;padding:6px;text-align:left;vertical-align:top}
    th{background:#0a2540;color:#fff;font-size:11px;text-transform:uppercase}td.n,th.n{text-align:right;white-space:nowrap}
    tfoot td{font-weight:700;background:#eef3f8}
    .total{margin-top:14px;padding:10px 12px;background:#eef3f8;border-radius:6px;font-size:15px;display:flex;justify-content:space-between}
    .obs{margin-top:12px;line-height:1.5}.rodape{margin-top:28px;font-size:11px;color:#666}`;
  function relatorioCliente(cid) {
    const g = dividasPorCliente().find(x => x.id === cid);
    if (!g) return toast('Este cliente não tem nada em aberto.');
    const c = clienteDe(cid);
    const cred = creditoCliente(cid);
    const linhas = [...g.pedidos].sort(ordenaAbertos);
    const txt = textoPendencias(c, g);
    const fone = foneWhats(c);
    const wa = fone ? `https://wa.me/${fone}?text=${encodeURIComponent(txt)}` : '';
    const ov = modal(`Relatório: ${g.nome}`, `
      <textarea id="pd-txt" class="resumo-txt" readonly aria-label="Texto do relatório">${esc(txt)}</textarea>
      <p class="small muted" style="margin:8px 0 0">Imprima ou salve em PDF pelo botão, ou copie o texto para enviar no WhatsApp.${fone ? '' : ' Cadastre o telefone do cliente para abrir direto no WhatsApp.'}</p>`,
      `<button class="btn" id="pd-copiar">Copiar texto</button>${wa ? `<a class="btn" id="pd-wa" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<button class="btn primary" id="pd-print">Imprimir / PDF</button>`, true);
    $('#pd-copiar', ov).onclick = async () => toast(await copiarTexto($('#pd-txt', ov).value) ? 'Relatório copiado! Cole no WhatsApp.' : 'Não foi possível copiar. Selecione o texto e copie.', false);
    $('#pd-print', ov).onclick = () => {
      const corpo = linhas.map(p => `<tr><td>${dt(p.data)}</td><td>nº ${numPedido(p)}</td><td>${p.vencimento ? dt(p.vencimento) : '—'}</td><td class="n">${brl(p.total)}</td><td class="n">${brl(pagoDe(p))}</td><td class="n"><b>${brl(saldoDe(p))}</b></td></tr>`).join('');
      const html = `<header><div class="marca"><img src="img/logo.png" alt=""><div><div class="emp">${esc(EMPRESA())}</div><div class="muted">Relatório de pendências</div></div></div>
        <div class="info"><div><b>${esc(g.nome)}</b></div>${c?.telefone ? `<div>${esc(c.telefone)}</div>` : ''}<div class="muted">Emitido em ${agoraTxt()}</div></div></header>
        <h1>PENDÊNCIAS EM ABERTO</h1>
        <table><thead><tr><th>Data</th><th>Pedido</th><th>Vencimento</th><th class="n">Valor</th><th class="n">Pago</th><th class="n">Em aberto</th></tr></thead>
          <tbody>${corpo}</tbody>
          <tfoot><tr><td colspan="5">Total em aberto</td><td class="n">${brl(g.total)}</td></tr></tfoot></table>
        <div class="total"><span>TOTAL A PAGAR</span><span>${brl(g.total)}</span></div>
        ${g.vencido > 0 ? `<div class="obs"><b>Vencido:</b> ${brl(g.vencido)}</div>` : ''}
        ${cred > 0 ? `<div class="obs"><b>Crédito disponível:</b> ${brl(cred)} (será abatido nos próximos pedidos)</div>` : ''}
        <div class="rodape">${esc(EMPRESA())} · Obrigado pela preferência.</div>`;
      imprimir(html, CSS_PEND, `Pendências ${g.nome}`);
    };
  }

  ROUTES.pendencias = el => {
    const f = F.pend, q = f.q.trim().toLowerCase();
    const todos = dividasPorCliente();
    const totGeral = soma(todos, g => g.total), totVenc = soma(todos, g => g.vencido);
    const nVenc = todos.filter(g => g.vencido > 0).length;
    const grupos = todos.filter(g => (!q || g.nome.toLowerCase().includes(q)) && (f.so !== 'vencidos' || g.vencido > 0))
      .sort((a, b) => b.vencido - a.vencido || b.total - a.total);
    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>Pendências</h1><div class="sub">Quem tem conta em aberto, pedido por pedido. Gere o relatório para enviar ao cliente.</div></div></div>
      <div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))">
        <div class="stat t-blue"><div class="ic">${ico('receber')}</div><div><div class="lbl">Total em aberto</div><div class="val">${brl(totGeral)}</div><div class="sub">${todos.length} cliente(s)</div></div></div>
        <div class="stat t-red"><div class="ic">${ico('clock')}</div><div><div class="lbl">Vencido</div><div class="val">${brl(totVenc)}</div><div class="sub">${nVenc} cliente(s) com prazo vencido</div></div></div>
      </div>
      <div class="filtros"><input type="search" id="q-pend" placeholder="Buscar cliente…" value="${esc(f.q)}">
        <div class="seg"><button class="btn ${f.so !== 'vencidos' ? 'on' : ''}" data-so="">Todos</button><button class="btn ${f.so === 'vencidos' ? 'on' : ''}" data-so="vencidos">Só vencidos</button></div></div>
      ${grupos.map(g => {
        const c = clienteDe(g.id);
        const cred = g.id ? creditoCliente(g.id) : 0;
        const abertos = [...g.pedidos].sort(ordenaAbertos);
        return `<div class="card" style="margin-bottom:14px">
          <div class="card-head"><h2>${esc(g.nome)}</h2><span class="tags">${g.vencido > 0 ? `<span class="badge b-vencido">Vencido ${brl(g.vencido)}</span>` : '<span class="badge b-pendente">no prazo</span>'}</span></div>
          ${c?.telefone ? `<div class="small muted" style="margin-bottom:8px">${esc(c.telefone)}</div>` : ''}
          <div class="tbl-wrap"><table class="tbl cards"><thead><tr><th>Data</th><th>Pedido</th><th>Vencimento</th><th class="num">Valor</th><th class="num">Pago</th><th class="num">Em aberto</th><th>Situação</th></tr></thead>
            <tbody>${abertos.map(p => `<tr><td data-label="Data">${dt(p.data)}</td><td data-label="Pedido">nº ${numPedido(p)}</td><td data-label="Vencimento">${p.vencimento ? dt(p.vencimento) : '—'}</td>
              <td data-label="Valor" class="num">${brl(p.total)}</td><td data-label="Pago" class="num">${brl(pagoDe(p))}</td><td data-label="Em aberto" class="num"><b>${brl(saldoDe(p))}</b></td><td data-label="Situação">${badge(statusDe(p))}</td></tr>`).join('')}</tbody>
            <tfoot><tr><td colspan="5">Total em aberto${cred > 0 ? ` · crédito de ${brl(cred)}` : ''}</td><td class="num"><b>${brl(g.total)}</b></td><td></td></tr></tfoot></table></div>
          <div class="actions" style="margin-top:10px">${g.id ? `<button class="btn sm primary" data-rel="${g.id}">📄 Gerar relatório</button><button class="btn sm success" data-rec="${g.id}">Receber</button><button class="btn sm" data-ver="${g.id}">Extrato</button>` : ''}</div>
        </div>`;
      }).join('') || '<p class="vazio">Nenhuma pendência. 🎉</p>'}`;
    buscaComFoco($('#q-pend', el), f, 'q');
    $$('[data-so]', el).forEach(b => b.onclick = () => { f.so = b.dataset.so; refresh(); });
    $$('[data-rel]', el).forEach(b => b.onclick = () => relatorioCliente(b.dataset.rel));
    $$('[data-rec]', el).forEach(b => b.onclick = () => receberCliente(b.dataset.rec));
    $$('[data-ver]', el).forEach(b => b.onclick = () => verCliente(b.dataset.ver));
  };

  function receberCliente(cid) {
    const c = clienteDe(cid);
    const abertos = S.pedidos.filter(p => p.cliente_id === cid && saldoDe(p) > 0)
      .sort((a, b) => (a.vencimento || a.data).localeCompare(b.vencimento || b.data) || a.data.localeCompare(b.data));
    const tot = soma(abertos, saldoDe);
    const ordenados = [...pedidosCli(cid)].sort(ordPedidos);
    const recente = ordenados.find(ehVenda) || ordenados[0];
    if (!recente) return toast('Este cliente ainda não tem pedidos.');
    const ov = modal(`Receber de ${c.nome}`, `<form id="fr" class="form-grid">
        <p class="full" style="margin:0">${tot > 0 ? `Total em aberto: <b>${brl(tot)}</b> em ${abertos.length} pedido(s). O valor é abatido dos mais antigos primeiro.` : 'Este cliente não deve nada.'}
          Se pagar a mais, a diferença fica como <b>crédito</b> para os próximos pedidos.</p>
        <label>Valor recebido <input name="valor" inputmode="decimal" value="${moedaInput(tot)}" required></label>
        <label>Data <input type="date" name="data" value="${hoje()}" required></label>
        <label>Forma ${formaPagHTML()}</label>${recebedorHTML()}</form>`,
      '<button class="btn" data-close>Cancelar</button><button class="btn success" id="ok">Confirmar recebimento</button>');
    $('#ok', ov).onclick = () => {
      const fr = $('#fr', ov); let v = r2(num(fr.valor.value));
      if (v <= 0) return toast('Valor inválido.', true);
      const receb = lerRecebedor(fr); if (receb === false) return;
      if (v > tot && !confirm(`O valor passa da dívida em ${brl(v - tot)}. Essa diferença ficará como CRÉDITO do cliente. Continuar?`)) return;
      seguro(async () => {
        let resta = v;
        for (const p of abertos) {
          if (resta <= 0) break;
          const parte = r2(Math.min(resta, saldoDe(p)));
          await add('pagamentos', { pedido_id: p.id, data: fr.data.value, valor: parte, forma: fr.forma.value, recebido_por: receb });
          resta = r2(resta - parte);
        }
        if (resta > 0) await add('pagamentos', { pedido_id: recente.id, data: fr.data.value, valor: resta, forma: fr.forma.value, recebido_por: receb, observacoes: 'Pago a mais (crédito)' });
        fecharModal(); toast(`Recebido ${brl(v)} de ${c.nome}.${resta > 0 ? ` Crédito: ${brl(resta)}.` : ''}`); refresh();
      }, $('#ok', ov));
    };
  }

  // ================= CLIENTES =================
  ROUTES.clientes = el => {
    const f = F.cli, q = f.q.trim().toLowerCase();
    const ativos = S.produtos.filter(p => p.ativo !== false);
    const info = new Map(S.clientes.map(c => [c.id, infoCliente(c.id)]));
    const recs = recebidosPorCliente(f.ini, f.fim);
    const comprou = new Map();
    S.pedidos.filter(p => ehVenda(p) && !gratis(p) && p.data >= f.ini && p.data <= f.fim)
      .forEach(p => comprou.set(p.cliente_id, r2((comprou.get(p.cliente_id) || 0) + Number(p.total))));
    const vazio = zeroFormas();
    const base = S.clientes.filter(c => (f.inativos || c.ativo !== false) && (!q || (c.nome + ' ' + (c.telefone || '') + ' ' + (c.endereco || '')).toLowerCase().includes(q)));
    const SIT = [['', 'Todos'], ['inad', 'Inadimplentes'], ['aberto', 'Em aberto (no prazo)'], ['credito', 'Com crédito'], ['sumidos', 'Sem pedir há 15+ dias']];
    const passa = c => { const i = info.get(c.id); switch (f.sit) {
      case 'inad': return i.vencido > 0; case 'aberto': return i.deve > 0 && !i.atraso; case 'credito': return i.credito > 0;
      case 'sumidos': return i.dias == null || i.dias >= 15; default: return true; } };
    const conta = k => base.filter(c => { const s = f.sit; f.sit = k; const r = passa(c); f.sit = s; return r; }).length;
    const lista = base.filter(passa).sort((a, b) => f.sit === 'sumidos'
      ? ((info.get(b.id).dias ?? 9999) - (info.get(a.id).dias ?? 9999))
      : ((b === clientePorta()) - (a === clientePorta()) || porNome(a, b)));
    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>Clientes</h1><div class="sub">${lista.length} cliente(s) · cada cliente tem sua própria tabela de preços</div></div>
        <div class="actions"><button class="btn" id="exp">Exportar Excel</button><button class="btn primary" id="novo">+ Novo cliente</button></div></div>
      <div class="periodo"><div class="chips">${SIT.map(([k, l]) => `<button type="button" class="chip ${(f.sit || '') === k ? 'on' : ''}" data-sit="${k}">${l} <span class="cnt">${conta(k)}</span></button>`).join('')}</div></div>
      <div class="filtros"><input type="search" id="q-cli" placeholder="Buscar nome, telefone, endereço…" value="${esc(f.q)}">
        <label class="check"><input type="checkbox" id="inat" ${f.inativos ? 'checked' : ''}> Mostrar inativos</label></div>
      <p class="small muted" style="margin:0 0 6px">Período das colunas <b>Comprou</b> e <b>Pagou</b>:</p>
      ${periodoHTML(f)}
      <div class="card tbl-wrap"><table class="tbl cards"><thead><tr><th>Nome</th><th>Último pedido</th><th>Situação</th><th class="num">Comprou</th><th>Pagou (por forma)</th><th class="num">Em aberto</th><th>Preços</th><th></th></tr></thead>
        <tbody>${lista.map(c => {
          const i = info.get(c.id);
          const nP = ativos.filter(p => Number((c.precos || {})[p.id]) > 0).length;
          return `<tr class="click" data-id="${c.id}"><td data-label="Nome"><b>${esc(c.nome)}</b>${c.ativo === false ? ' <span class="badge b-gray">inativo</span>' : ''}${c === clientePorta() ? ' <span class="badge b-info">balcão</span>' : ''}${cotasDe(c).length ? ' <span class="badge b-cota">🎟️ cota</span>' : ''}${c.telefone || c.endereco ? `<div class="small muted">${esc([c.telefone, c.endereco].filter(Boolean).join(' · '))}</div>` : ''}</td>
          <td data-label="Último pedido">${i.ult ? dt(i.ult) : '—'}</td>
          <td data-label="Situação">${tagsCliente(i)}</td>
          <td data-label="Comprou" class="num">${comprou.get(c.id) ? brl(comprou.get(c.id)) : '—'}</td>
          <td data-label="Pagou"><span class="tags">${quebraFormas(recs.get(c.id) || vazio)}</span>${(recs.get(c.id)?.total || 0) > 0 ? `<div class="small"><b>${brl(recs.get(c.id).total)}</b></div>` : ''}</td>
          <td data-label="Em aberto" class="num ${i.deve > 0 ? 'neg' : ''}">${brl(i.deve)}</td>
          <td data-label="Preços"><span class="badge ${nP === ativos.length ? 'b-pago' : nP ? 'b-pendente' : 'b-vencido'}">${nP}/${ativos.length}</span></td>
          <td data-label=""><button class="btn sm" data-edit="${c.id}">Editar / preços</button></td></tr>`;
        }).join('') || '<tr><td colspan="8" class="vazio">Nenhum cliente encontrado.</td></tr>'}</tbody></table></div>`;
    bindPeriodo(el, f);
    $('#novo', el).onclick = () => formCliente(null, () => refresh());
    buscaComFoco($('#q-cli', el), f, 'q');
    $$('[data-sit]', el).forEach(b => b.onclick = () => { f.sit = b.dataset.sit; refresh(); });
    $('#inat', el).onchange = e => { f.inativos = e.target.checked; refresh(); };
    $$('[data-edit]', el).forEach(b => b.onclick = e => { e.stopPropagation(); formCliente(b.dataset.edit, () => refresh()); });
    $$('tr[data-id]', el).forEach(tr => tr.onclick = () => verCliente(tr.dataset.id));
    $('#exp', el).onclick = () => csv(`clientes_${f.ini}_a_${f.fim}.csv`, ['Nome', 'Telefone', 'Endereço', 'CPF/CNPJ', 'Prazo (dias)', 'Último pedido', 'Dias sem pedir', 'Comprou no período', ...Object.values(FORMAS_PAG).map(l => 'Pagou ' + l), 'Pagou total', 'Total devendo', 'Em aberto (no prazo)', 'Inadimplência (vencido)', 'Crédito', 'Ativo', ...ativos.map(p => 'Preço ' + p.nome)],
      lista.map(c => { const i = info.get(c.id), r = recs.get(c.id) || vazio; return [c.nome, c.telefone || '', c.endereco || '', c.documento || '', Number(c.prazo_dias) || 0, dt(i.ult), i.dias ?? '', comprou.get(c.id) || 0, ...Object.keys(FORMAS_PAG).map(k => r[k]), r.total, i.deve, i.noPrazo, i.vencido, i.credito, c.ativo === false ? 'Não' : 'Sim',
        ...ativos.map(p => Number((c.precos || {})[p.id]) || 0)]; }));
  };

  function formCliente(id, depois) {
    const c = id ? clienteDe(id) : { precos: {} };
    const prods = S.produtos.filter(p => p.ativo !== false).sort(porNome);
    const precoIni = p => id ? (c.precos || {})[p.id] : p.preco;
    const ov = modal(id ? `Cliente — ${c.nome}` : 'Novo cliente', `<form id="fc">
        <div class="form-grid">
          <label class="full">Nome * <input name="nome" value="${esc(c.nome || '')}" required></label>
          <label>Telefone / WhatsApp <input name="telefone" inputmode="tel" value="${esc(c.telefone || '')}" placeholder="(00) 00000-0000"></label>
          <label>Pagamento padrão <select name="formapad">${Object.entries(FORMAS).filter(([k]) => k !== 'cota').map(([k, v]) => `<option value="${k}" ${(c.forma_padrao || 'dinheiro') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          <label>Prazo para pagar (dias) <input name="prazo" type="number" min="0" value="${Number(c.prazo_dias) || 0}"></label>
          <p class="full small muted" style="margin:-4px 0 0">Cada pedido deste cliente já vem com essa forma de pagamento. Se for <b>A prazo</b>, o vencimento é calculado sozinho: data do pedido + prazo.</p>
          <label class="full">Endereço <input name="endereco" value="${esc(c.endereco || '')}"></label>
          <label>CPF / CNPJ <input name="documento" value="${esc(c.documento || '')}"></label>
          <label class="check" style="align-self:end"><input type="checkbox" name="ativo" ${c.ativo === false ? '' : 'checked'}> Cliente ativo</label>
        </div>
        <div class="card-head" style="margin:22px 0 8px"><h2><span class="ic">${ico('tag')}</span>Preços deste cliente</h2>
          <button type="button" class="btn sm" id="padrao">Preencher vazios com preço padrão</button></div>
        <table class="tbl precos-tbl"><thead><tr><th>Produto</th><th class="num">Padrão</th><th class="num">Preço do cliente (R$)</th></tr></thead>
          <tbody>${prods.map(p => `<tr><td><b>${esc(p.nome)}</b> <span class="muted small">/ ${esc(p.unidade || 'un')}</span></td>
            <td class="num muted">${Number(p.preco) ? brl(p.preco) : '—'}</td>
            <td class="num"><input inputmode="decimal" data-preco="${p.id}" value="${moedaInput(precoIni(p))}" placeholder="0,00" aria-label="Preço de ${esc(p.nome)}"></td></tr>`).join('')}</tbody></table>
        <div class="card-head" style="margin:22px 0 8px"><h2><span class="ic">${ico('cotas')}</span>Cota de produto</h2>
          <button type="button" class="btn sm" id="add-cota">+ Adicionar cota</button></div>
        <p class="small muted" style="margin:0 0 8px">Para clientes que têm direito a uma quantidade de produto (por dia, semana ou mês) e/ou um crédito em sacos. O que sai pela cota <b>não entra no financeiro</b>, só na quantidade e no carregamento. O que passar é cobrado.</p>
        <div id="cotas-box" class="cotas-box"></div>
        <label style="margin-top:16px">Observações <textarea name="obs">${esc(c.observacoes || '')}</textarea></label></form>`,
      `${id ? '<button class="btn danger" id="exc">Excluir</button>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Salvar</button>`, true);
    // cotas em edição (cópia)
    const cotas = cotasDe(c).map(q => ({ ...q, recargas: [...(q.recargas || [])] }));
    const lerCotasDoForm = () => $$('.cota-ed', ov).forEach(b => {
      const q = cotas[+b.dataset.k]; if (!q) return;
      q.produto_id = $('[data-c="produto"]', b).value; q.periodo = $('[data-c="periodo"]', b).value;
      q.limite = r2(num($('[data-c="limite"]', b).value)); q.preco_extra = r2(num($('[data-c="extra"]', b).value));
      q.credito = $('[data-c="credito"]', b).checked; const ini = $('[data-c="inicial"]', b); q._inicial = ini ? r2(num(ini.value)) : 0;
    });
    const renderCotas = () => {
      $('#cotas-box', ov).innerHTML = cotas.map((q, k) => {
        const est = id && q.credito && (q.recargas || []).length ? estadoCota(id, q, hoje()) : null;
        return `<div class="cota-ed" data-k="${k}">
          <div class="form-grid">
            <label>Produto <select data-c="produto"><option value="">— Escolha —</option>${S.produtos.filter(p => p.ativo !== false || p.id === q.produto_id).sort(porNome).map(p => `<option value="${p.id}" ${p.id === q.produto_id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select></label>
            <label>Direito a (quantidade) <div class="field-row"><input data-c="limite" inputmode="decimal" value="${Number(q.limite) || ''}" placeholder="Ex.: 600">
              <select data-c="periodo"><option value="" ${!q.periodo ? 'selected' : ''}>sem limite por período</option>${Object.entries(PER_COTA).map(([k2, l]) => `<option value="${k2}" ${q.periodo === k2 ? 'selected' : ''}>${l}</option>`).join('')}</select></div></label>
            <label>Se passar, cobrar (R$ por unidade) <input data-c="extra" inputmode="decimal" value="${moedaInput(q.preco_extra)}" placeholder="vazio = preço do cliente"></label>
            <label class="check" style="align-self:end"><input type="checkbox" data-c="credito" ${q.credito ? 'checked' : ''}> Tem crédito em unidades (vai descontando)</label>
            ${q.credito ? (est ? `<p class="full small" style="margin:0">Crédito: <b>restam ${qtdFmt(Math.max(0, est.restCred))}</b> de ${qtdFmt(creditoCotaTotal(q))} (já usou ${qtdFmt(est.usadoCred)}). Para somar mais, use <b>Recarregar crédito</b> na ficha do cliente ou em Menu → Cotas.</p>`
              : `<label>Crédito inicial (unidades) <input data-c="inicial" inputmode="decimal" value="${q._inicial || ''}" placeholder="Ex.: 2200"></label>`) : ''}
          </div>
          <button type="button" class="btn sm danger" data-rm-cota="${k}">Remover cota</button></div>`;
      }).join('') || '<p class="vazio" style="margin:0">Este cliente não tem cota de produto.</p>';
      $$('[data-rm-cota]', ov).forEach(b => b.onclick = () => { lerCotasDoForm(); cotas.splice(+b.dataset.rmCota, 1); renderCotas(); });
      $$('[data-c="credito"]', ov).forEach(b => b.onchange = () => { lerCotasDoForm(); renderCotas(); });
    };
    renderCotas();
    $('#add-cota', ov).onclick = () => {
      lerCotasDoForm();
      const usados = new Set(cotas.map(q => q.produto_id));
      const sug = S.produtos.filter(p => p.ativo !== false && !usados.has(p.id)).sort((a, b) => (/escama/i.test(b.nome) - /escama/i.test(a.nome)) || porNome(a, b))[0];
      cotas.push({ id: novoId(), produto_id: sug?.id || '', periodo: 'semana', limite: 0, preco_extra: 0, credito: false, recargas: [] });
      renderCotas();
    };
    $('#padrao', ov).onclick = () => $$('[data-preco]', ov).forEach(inp => {
      const p = S.produtos.find(x => x.id === inp.dataset.preco);
      if (!num(inp.value) && Number(p.preco) > 0) inp.value = moedaInput(p.preco);
    });
    $('#ok', ov).onclick = () => {
      const fc = $('#fc', ov);
      if (!fc.nome.value.trim()) return toast('Informe o nome.', true);
      const precos = { ...(c.precos || {}) };
      $$('[data-preco]', ov).forEach(inp => { const v = r2(num(inp.value)); if (v > 0) precos[inp.dataset.preco] = v; else delete precos[inp.dataset.preco]; });
      lerCotasDoForm();
      for (const q of cotas) {
        if (!q.produto_id) return toast('Escolha o produto da cota.', true);
        if (cotas.filter(x => x.produto_id === q.produto_id).length > 1) return toast('Há duas cotas para o mesmo produto. Deixe só uma.', true);
        if (q.periodo && !(q.limite > 0)) return toast(`Informe a quantidade da cota (${nomeProduto(q.produto_id)}).`, true);
        if (!q.periodo && !q.credito) return toast(`A cota de ${nomeProduto(q.produto_id)} precisa de um limite por período ou de um crédito em unidades.`, true);
        if (q.credito && !(q.recargas || []).length && !(q._inicial > 0)) return toast(`Informe o crédito inicial em unidades (${nomeProduto(q.produto_id)}).`, true);
      }
      const cotasRow = cotas.map(({ _inicial, ...q }) => ({ ...q, limite: q.periodo ? q.limite : 0,
        recargas: q.credito && !(q.recargas || []).length ? [{ id: novoId(), data: hoje(), qtd: _inicial, obs: 'Crédito inicial' }] : (q.recargas || []) }));
      const row = { cotas: cotasRow,
        nome: fc.nome.value.trim(), telefone: fc.telefone.value.trim() || null, prazo_dias: Math.max(0, parseInt(fc.prazo.value) || 0), forma_padrao: fc.formapad.value,
        endereco: fc.endereco.value.trim() || null, documento: fc.documento.value.trim() || null,
        ativo: fc.ativo.checked, observacoes: fc.obs.value.trim() || null, precos
      };
      seguro(async () => {
        const r = id ? await upd('clientes', id, row) : await add('clientes', row);
        fecharModal(); toast('Cliente salvo.'); depois && depois(r);
      }, $('#ok', ov));
    };
    $('#exc', ov) && ($('#exc', ov).onclick = () => {
      if (S.pedidos.some(p => p.cliente_id === id)) return toast('Este cliente tem pedidos. Desmarque “Cliente ativo” em vez de excluir.', true);
      if (!confirm('Excluir este cliente?')) return;
      seguro(async () => { await del('clientes', id); fecharModal(); toast('Cliente excluído.'); refresh(); });
    });
  }

  function verCliente(id) {
    const c = clienteDe(id); if (!c) return;
    const info = infoCliente(id);
    const peds = S.pedidos.filter(p => p.cliente_id === id).sort(ordPedidos);
    const aberto = soma(peds, p => Math.max(0, saldoDe(p)));
    const comprado = soma(peds.filter(p => ehVenda(p) && !gratis(p)), p => p.total);
    const pago = recebidosPorCliente('0000-01-01', '9999-12-31').get(id) || zeroFormas();
    const w = aberto > 0 ? linkWhats(c, { pedidos: peds.filter(p => saldoDe(p) > 0), total: aberto }) : '';
    const ov = modal(c.nome, `
      <div style="margin-bottom:12px">${tagsCliente(info)}</div>
      <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">
        <div class="kpi"><div class="lbl">Em aberto</div><div class="val ${aberto > 0 ? 'neg' : ''}">${brl(aberto)}</div></div>
        <div class="kpi"><div class="lbl">Crédito</div><div class="val" style="color:var(--orange)">${brl(info.credito)}</div></div>
        <div class="kpi"><div class="lbl">Total comprado</div><div class="val">${brl(comprado)}</div></div>
        <div class="kpi"><div class="lbl">Último pedido</div><div class="val">${info.ult ? `há ${info.dias}d` : '—'}</div>
          <div class="sub">${info.ult ? `em ${dt(info.ult)} · prazo ${Number(c.prazo_dias) || 0}d` : 'nunca pediu'}</div></div></div>
      <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-top:10px">
        ${Object.keys(FORMAS_PAG).map(k => `<div class="kpi"><div class="lbl">Pagou em ${FORMAS_PAG[k]}</div><div class="val" style="color:${PAY_COR[k]}">${brl(pago[k])}</div></div>`).join('')}
        <div class="kpi"><div class="lbl">Total pago</div><div class="val">${brl(pago.total)}</div><div class="sub">desde o início</div></div></div>
      ${cotasDe(c).length ? `<div class="cota-resumo">${cotasDe(c).map(q => cotaCardHTML(c, q)).join('')}</div>` : ''}
      <p class="small muted">${esc([c.telefone, c.endereco, c.documento].filter(Boolean).join(' · '))}${c.observacoes ? `<br>${esc(c.observacoes)}` : ''}</p>
      <div class="tbl-wrap"><table class="tbl cards"><thead><tr><th>Data</th><th>Itens</th><th class="num">Total</th><th class="num">Aberto</th><th>Status</th></tr></thead>
      <tbody>${peds.map(p => `<tr class="click" data-id="${p.id}"><td data-label="Data">${dt(p.data)}</td><td data-label="Itens" class="small">${esc(resumoItens(p))}</td>
        <td data-label="Total" class="num">${brl(p.total)}</td><td data-label="Aberto" class="num">${saldoDe(p) > 0 ? brl(saldoDe(p)) : '—'}</td><td data-label="Status">${tagsPedido(p)}</td></tr>`).join('')
        || '<tr><td colspan="5" class="vazio">Sem pedidos.</td></tr>'}</tbody></table></div>`,
      `<button class="btn" id="div">Lançar dívida antiga</button><button class="btn" id="adi">+ Adicionar crédito</button><button class="btn" id="edt">Editar / preços</button>${w ? `<a class="btn" href="${w}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${peds.length ? '<button class="btn success" id="rec">Receber</button>' : ''}`, true);
    $$('tr[data-id]', ov).forEach(tr => tr.onclick = () => verPedido(tr.dataset.id));
    $('#edt', ov).onclick = () => formCliente(id, () => refresh());
    $('#div', ov).onclick = () => dividaAntiga(id);
    $('#adi', ov).onclick = () => adiantamento(id);
    $$('[data-recarga]', ov).forEach(b => b.onclick = () => recargaCota(id, b.dataset.recarga, () => verCliente(id)));
    $$('[data-hist]', ov).forEach(b => b.onclick = () => { const [ci, pi] = b.dataset.hist.split('|'); historicoCota(ci, pi, () => verCliente(id)); });
    $('#rec', ov) && ($('#rec', ov).onclick = () => receberCliente(id));
  }

  // Quadro da cota de um produto: regra, quanto usou no período e quanto resta do crédito
  function cotaCardHTML(c, q, data = hoje()) {
    const e = estadoCota(c.id, q, data);
    const barra = (usado, tot) => `<div class="bar"><i style="width:${Math.min(100, tot > 0 ? usado / tot * 100 : 0)}%"></i></div>`;
    const passou = e.per && e.restPer < 0;
    return `<div class="cota-card ${e.disp <= 0 ? 'esgotada' : ''}">
      <div class="cota-top"><b>🎟️ ${esc(nomeProduto(q.produto_id))}</b><span class="small muted">${esc(regraCota(q))}</span></div>
      ${e.per ? `<div class="cota-lin"><span>${e.per[0] === e.per[1] ? 'Hoje' : `${dt(e.per[0])} a ${dt(e.per[1])}`}: usou <b>${qtdFmt(e.usadoPer)}</b> de ${qtdFmt(q.limite)}</span><span class="${passou || e.restPer <= 0 ? 'neg' : 'pos'}"><b>${e.restPer > 0 ? `restam ${qtdFmt(e.restPer)}` : 'esgotada'}</b></span></div>${barra(e.usadoPer, q.limite)}` : ''}
      ${q.credito ? `<div class="cota-lin"><span>Crédito: usou <b>${qtdFmt(e.usadoCred)}</b> de ${qtdFmt(creditoCotaTotal(q))}</span><span class="${e.restCred <= 0 ? 'neg' : 'pos'}"><b>${e.restCred > 0 ? `restam ${qtdFmt(e.restCred)}` : 'acabou'}</b></span></div>${barra(e.usadoCred, creditoCotaTotal(q))}
        <button type="button" class="btn sm" data-recarga="${q.id}">+ Recarregar crédito</button>` : ''}
      <button type="button" class="btn sm" data-hist="${c.id}|${q.produto_id}">📊 Quanto já pegou</button>
    </div>`;
  }
  // Quanto o cliente já pegou de um produto com cota: por dia, semana (seg–dom), mês e total desde a 1ª carga
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function retiradasCota(cid, pid) {
    return S.pedidos.filter(p => p.cliente_id === cid && p.tipo !== 'saldo' && p.tipo !== 'adiantamento').map(p => {
      const its = (p.itens || []).filter(i => i.produto_id === pid);
      const cota = soma(its.filter(i => i.cota), i => i.qtd), qtd = soma(its, i => i.qtd);
      return { data: p.data, qtd, cota, extra: r2(qtd - cota), valor: soma(its.filter(i => !i.cota), i => Number(i.qtd) * Number(i.preco)) };
    }).filter(r => r.qtd > 0).sort((a, b) => b.data.localeCompare(a.data));
  }
  function agruparRetiradas(rs, modo) {
    const m = new Map();
    rs.forEach(r => {
      const k = modo === 'dia' ? r.data : modo === 'semana' ? periodoCota('semana', r.data)[0] : r.data.slice(0, 7);
      const g = m.get(k) || { k, n: 0, qtd: 0, cota: 0, extra: 0, valor: 0 };
      g.n++; g.qtd = r2(g.qtd + r.qtd); g.cota = r2(g.cota + r.cota); g.extra = r2(g.extra + r.extra); g.valor = r2(g.valor + r.valor); m.set(k, g);
    });
    return [...m.values()].sort((a, b) => b.k.localeCompare(a.k));
  }
  const rotuloPeriodo = (k, modo) => modo === 'dia' ? `${dt(k)} · ${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][parse(k).getDay()]}`
    : modo === 'semana' ? `${dt(k).slice(0, 5)} a ${dt(addDias(k, 6)).slice(0, 5)}/${addDias(k, 6).slice(2, 4)}` : `${MESES[+k.slice(5, 7) - 1]}/${k.slice(0, 4)}`;
  function historicoCota(cid, pid, voltar) {
    const c = clienteDe(cid), q = cotaDoProduto(c, pid), rs = retiradasCota(cid, pid), hj = hoje();
    const prim = rs.length ? rs[rs.length - 1].data : null;
    const tot = (ini, fim) => { const x = rs.filter(r => r.data >= ini && r.data <= fim); return { qtd: soma(x, r => r.qtd), cota: soma(x, r => r.cota), extra: soma(x, r => r.extra) }; };
    const sem = periodoCota('semana', hj), mes = periodoCota('mes', hj);
    const kp = [['Hoje', tot(hj, hj), dt(hj)], ['Esta semana', tot(sem[0], sem[1]), `${dt(sem[0]).slice(0, 5)} a ${dt(sem[1]).slice(0, 5)}`],
      ['Este mês', tot(mes[0], mes[1]), rotuloPeriodo(hj.slice(0, 7), 'mes')], ['Total', tot('0000-01-01', '9999-12-31'), prim ? `desde a 1ª carga (${dt(prim)})` : 'nenhuma carga']];
    const un = S.produtos.find(p => p.id === pid)?.unidade || 'un';
    let modo = 'semana';
    const tabela = () => {
      const gs = agruparRetiradas(rs, modo), lim = q && q.periodo === modo ? Number(q.limite) : 0;
      return `<div class="tbl-wrap"><table class="tbl cards"><thead><tr><th>${modo === 'dia' ? 'Dia' : modo === 'semana' ? 'Semana (seg a dom)' : 'Mês'}</th><th class="num">Retiradas</th><th class="num">Pegou</th><th class="num">Pela cota</th><th class="num">Passou</th><th class="num">Cobrado</th></tr></thead>
        <tbody>${gs.map(g => `<tr><td data-label="Período"><b>${rotuloPeriodo(g.k, modo)}</b>${lim ? ` <span class="small muted">de ${qtdFmt(lim)}</span>` : ''}</td>
          <td data-label="Retiradas" class="num">${g.n}</td><td data-label="Pegou" class="num"><b>${qtdFmt(g.qtd)}</b></td><td data-label="Pela cota" class="num">${qtdFmt(g.cota)}</td>
          <td data-label="Passou" class="num ${g.extra > 0 ? 'neg' : ''}">${g.extra > 0 ? qtdFmt(g.extra) : '—'}</td><td data-label="Cobrado" class="num">${g.valor > 0 ? brl(g.valor) : '—'}</td></tr>`).join('')
          || '<tr><td colspan="6" class="vazio">Nenhuma retirada.</td></tr>'}</tbody></table></div>`;
    };
    const ov = modal(`📊 ${c.nome} — ${nomeProduto(pid)}`, `
      <p class="small muted" style="margin:0 0 10px">${q ? esc(regraCota(q)) + ' · ' : ''}tudo que ele pegou deste produto (pela cota + o que passou), em ${esc(un)}.</p>
      <div class="kpis hist-kpis">${kp.map(([l, t, sub]) => `<div class="kpi"><div class="lbl">${l}</div><div class="val">${qtdFmt(t.qtd)}</div>
        <div class="sub">${t.qtd > 0 ? `${qtdFmt(t.cota)} pela cota${t.extra > 0 ? ` · ${qtdFmt(t.extra)} passou` : ''}` : '—'}</div><div class="sub">${sub}</div></div>`).join('')}</div>
      <div class="chips" id="hist-modo" style="margin-bottom:12px">${[['dia', 'Diário'], ['semana', 'Semanal'], ['mes', 'Mensal']].map(([k, l]) => `<button type="button" class="chip ${k === modo ? 'on' : ''}" data-m="${k}">${l}</button>`).join('')}</div>
      <div id="hist-tab">${tabela()}</div>`,
      `${voltar ? '<button class="btn" id="hv">Voltar</button>' : ''}<button class="btn" id="hx">Exportar Excel</button><button class="btn primary" data-close>Fechar</button>`, true);
    $$('#hist-modo [data-m]', ov).forEach(b => b.onclick = () => { modo = b.dataset.m; $$('#hist-modo .chip', ov).forEach(x => x.classList.toggle('on', x === b)); $('#hist-tab', ov).innerHTML = tabela(); });
    if (voltar) $('#hv', ov).onclick = voltar;
    $('#hx', ov).onclick = () => csv(`retiradas_${c.nome}_${modo}.csv`.replace(/\s+/g, '_'), ['Período', 'Retiradas', 'Pegou', 'Pela cota', 'Passou', 'Cobrado (R$)'],
      agruparRetiradas(rs, modo).map(g => [rotuloPeriodo(g.k, modo), g.n, g.qtd, g.cota, g.extra, g.valor]));
  }
  // soma unidades ao crédito do cliente (ex.: ele pagou mais 2.000 sacos)
  function recargaCota(cid, qid, depois) {
    const c = clienteDe(cid), q = cotasDe(c).find(x => x.id === qid); if (!q) return;
    const ov = modal(`Recarregar crédito — ${c.nome}`, `<form id="frc" class="form-grid">
        <p class="full small muted" style="margin:0">${esc(nomeProduto(q.produto_id))}: restam <b>${qtdFmt(Math.max(0, estadoCota(cid, q, hoje()).restCred))}</b> de ${qtdFmt(creditoCotaTotal(q))}. A recarga soma unidades ao crédito; não lança dinheiro no caixa.</p>
        <label>Quantidade a somar <input name="qtd" inputmode="decimal" required placeholder="Ex.: 2000"></label>
        <label>Data <input type="date" name="data" value="${hoje()}" required></label>
        <label class="full">Observação <input name="obs" placeholder="Opcional"></label>
        ${(q.recargas || []).length ? `<div class="full small"><b>Recargas anteriores</b>${[...q.recargas].sort((a, b) => b.data.localeCompare(a.data)).map(r => `<div class="linha"><span>${dt(r.data)}${r.obs ? ' · ' + esc(r.obs) : ''}</span><span class="num">+ ${qtdFmt(r.qtd)}</span></div>`).join('')}</div>` : ''}</form>`,
      '<button class="btn" data-close>Cancelar</button><button class="btn success" id="ok">Somar ao crédito</button>');
    $('#ok', ov).onclick = () => {
      const f = $('#frc', ov), v = r2(num(f.qtd.value));
      if (v <= 0) return toast('Informe a quantidade.', true);
      const cotas = cotasDe(c).map(x => x.id === qid ? { ...x, credito: true, recargas: [...(x.recargas || []), { id: novoId(), data: f.data.value, qtd: v, obs: f.obs.value.trim() || null }] } : x);
      seguro(async () => { await upd('clientes', cid, { cotas }); fecharModal(); toast(`Crédito de ${c.nome} recarregado: + ${qtdFmt(v)}.`); refresh(); depois && depois(); }, $('#ok', ov));
    };
  }

  // ================= COTAS DE PRODUTO =================
  ROUTES.cotas = el => {
    const cls = S.clientes.filter(c => cotasDe(c).length).sort(porNome);
    const hj = hoje();
    const linhas = cls.flatMap(c => cotasDe(c).map(q => ({ c, q, e: estadoCota(c.id, q, hj) })));
    const esgot = linhas.filter(x => x.e.disp <= 0).length;
    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>Cotas de produto</h1><div class="sub">Clientes com direito a uma quantidade de produto · situação de hoje (${dt(hj)})</div></div>
        <div class="actions"><a class="btn" href="#/clientes">Clientes</a></div></div>
      <div class="stats">
        <div class="stat t-blue"><div class="ic">${ico('cotas')}</div><div><div class="lbl">Clientes com cota</div><div class="val">${cls.length}</div><div class="sub">${linhas.length} cota(s)</div></div></div>
        <div class="stat t-red"><div class="ic">${ico('clock')}</div><div><div class="lbl">Cotas esgotadas</div><div class="val">${esgot}</div><div class="sub">o próximo pedido será cobrado</div></div></div>
      </div>
      ${cls.length ? `<div class="cotas-grid">${cls.map(c => `<div class="card">
          <div class="card-head"><h2><span class="ic">${ico('clientes')}</span>${esc(c.nome)}</h2><div class="actions"><button class="btn sm" data-edcli="${c.id}">Editar cota</button></div></div>
          ${cotasDe(c).map(q => cotaCardHTML(c, q, hj)).join('')}</div>`).join('')}</div>`
        : '<div class="card"><p class="vazio">Nenhum cliente com cota. Abra o cliente em <b>Clientes → Editar / preços</b> e toque em <b>+ Adicionar cota</b>.</p></div>'}
      <div class="card mt"><h3 style="margin-top:0">Como funciona</h3>
        <p class="small" style="margin:0">No cadastro do cliente, informe a quantidade a que ele tem direito (por dia, semana ou mês) e/ou o crédito em unidades.
        No pedido, o app usa a cota primeiro: essa parte sai com <b>R$ 0,00</b> e conta só na quantidade e no carregamento.
        O que passar é cobrado pelo preço do excedente. A semana vai de segunda a domingo.</p></div>`;
    $$('[data-edcli]', el).forEach(b => b.onclick = () => formCliente(b.dataset.edcli, () => refresh()));
    $$('[data-recarga]', el).forEach(b => b.onclick = () => { const c = cls.find(x => cotasDe(x).some(q => q.id === b.dataset.recarga)); recargaCota(c.id, b.dataset.recarga); });
    $$('[data-hist]', el).forEach(b => b.onclick = () => { const [ci, pi] = b.dataset.hist.split('|'); historicoCota(ci, pi); });
  };

  // Cliente deixa dinheiro adiantado: vira crédito para pagar os próximos pedidos (forma "Crédito do cliente")
  function adiantamento(cid, depois) {
    const c = clienteDe(cid);
    const ov = modal(`Adicionar crédito — ${c.nome}`, `<form id="fa" class="form-grid">
        <p class="full small muted" style="margin:0">Use quando o cliente <b>paga adiantado</b>. O valor entra no caixa hoje e fica como crédito dele.
          Nos próximos pedidos, escolha a forma <b>Crédito do cliente</b> para descontar desse saldo.${creditoCliente(cid) > 0 ? ` Crédito atual: <b>${brl(creditoCliente(cid))}</b>.` : ''}</p>
        <label>Valor recebido <input name="valor" inputmode="decimal" required placeholder="0,00"></label>
        <label>Data <input type="date" name="data" value="${hoje()}" required></label>
        <label>Forma ${formaPagHTML()}</label>${recebedorHTML()}
        <label class="full">Observação <input name="obs" placeholder="Ex.: adiantamento da semana"></label></form>`,
      '<button class="btn" data-close>Cancelar</button><button class="btn success" id="ok">Adicionar crédito</button>');
    $('#ok', ov).onclick = () => {
      const fa = $('#fa', ov), v = r2(num(fa.valor.value));
      if (v <= 0) return toast('Valor inválido.', true);
      const receb = lerRecebedor(fa); if (receb === false) return;
      seguro(async () => {
        const ped = await add('pedidos', {
          data: fa.data.value, cliente_id: cid, cliente_nome: c.nome, tipo: 'adiantamento', forma: fa.forma.value,
          itens: [], total: 0, vencimento: null, observacoes: fa.obs.value.trim() || 'Crédito adiantado'
        });
        await add('pagamentos', { pedido_id: ped.id, data: fa.data.value, valor: v, forma: fa.forma.value, recebido_por: receb, observacoes: 'Adiantamento (crédito)' });
        fecharModal(); toast(`Crédito de ${brl(v)} adicionado para ${c.nome}. Saldo: ${brl(creditoCliente(cid))}.`); refresh(); depois && depois();
      }, $('#ok', ov));
    };
  }

  function dividaAntiga(cid) {
    const c = clienteDe(cid);
    const ov = modal(`Dívida antiga — ${c.nome}`, `<form id="fd" class="form-grid">
        <p class="full small muted" style="margin:0">Para valores que o cliente já devia antes do sistema. Não conta como venda no fechamento.</p>
        <label>Valor devido <input name="valor" inputmode="decimal" required placeholder="0,00"></label>
        <label>Data da dívida <input type="date" name="data" value="${hoje()}" required></label>
        <label>Vencimento <input type="date" name="venc" value="${hoje()}" required></label>
        <label class="full">Descrição <input name="desc" placeholder="Ex.: saldo do caderno até novembro"></label></form>`,
      '<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Salvar dívida</button>');
    $('#ok', ov).onclick = () => {
      const fd = $('#fd', ov), v = r2(num(fd.valor.value));
      if (v <= 0) return toast('Valor inválido.', true);
      seguro(async () => {
        await add('pedidos', {
          data: fd.data.value, cliente_id: cid, cliente_nome: c.nome, tipo: 'saldo', forma: 'prazo',
          itens: [{ produto_id: null, nome: 'Dívida anterior', qtd: 1, preco: v }], total: v,
          vencimento: fd.venc.value, observacoes: fd.desc.value.trim() || null
        });
        fecharModal(); toast('Dívida cadastrada.'); refresh();
      }, $('#ok', ov));
    };
  }

  // ================= MOTORISTAS E VEÍCULOS =================
  ROUTES.motoristas = el => {
    const f = F.mot, inR = s => s >= f.ini && s <= f.fim;
    const ent = S.pedidos.filter(p => p.tipo === 'entrega' && inR(p.data));
    const porMot = id => ent.filter(p => p.motorista_id === id), porVei = id => ent.filter(p => p.veiculo_id === id);
    const mots = [...S.motoristas].sort((a, b) => (b.ativo !== false) - (a.ativo !== false) || porNome(a, b));
    const veis = [...S.veiculos].sort((a, b) => (b.ativo !== false) - (a.ativo !== false) || porNome(a, b));
    const semMot = ent.filter(p => !p.motorista_id);
    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>Motoristas e veículos</h1><div class="sub">Quem saiu com cada entrega e em qual carro</div></div>
        <div class="actions"><button class="btn" id="rota">🖨 Relatório de rota</button><button class="btn" id="nv">+ Veículo</button><button class="btn primary" id="nm">+ Motorista</button></div></div>
      ${periodoHTML(f)}
      <div class="grid cols-2">
        <div class="card">${cardHead('clientes', 'Motoristas')}
          <div class="tbl-wrap"><table class="tbl cards"><thead><tr><th>Nome</th><th>Veículo padrão</th><th class="num">Entregas</th><th class="num">Valor</th><th></th></tr></thead>
          <tbody>${mots.map(m => { const e = porMot(m.id); return `<tr><td data-label="Nome"><b>${esc(m.nome)}</b>${m.ativo === false ? ' <span class="badge b-gray">inativo</span>' : ''}${m.telefone ? `<div class="small muted">${esc(m.telefone)}</div>` : ''}</td>
            <td data-label="Veículo">${esc(nomeVeiculo(veiculoDe(m.veiculo_id)) || '—')}</td><td data-label="Entregas" class="num">${e.length}</td><td data-label="Valor" class="num">${brl(soma(e, p => p.total))}</td>
            <td data-label=""><div class="actions"><button class="btn sm" data-rota-m="${m.id}">Rota</button><button class="btn sm" data-ver-m="${m.id}">Entregas</button><button class="btn sm" data-ed-m="${m.id}">Editar</button></div></td></tr>`; }).join('')
            || '<tr><td colspan="5" class="vazio">Nenhum motorista cadastrado.</td></tr>'}</tbody></table></div>
          ${semMot.length ? `<p class="small muted" style="margin:10px 0 0">${semMot.length} entrega(s) no período sem motorista informado.</p>` : ''}</div>
        <div class="card">${cardHead('motoristas', 'Veículos')}
          <div class="tbl-wrap"><table class="tbl cards"><thead><tr><th>Placa</th><th>Descrição</th><th class="num">Entregas</th><th class="num">Valor</th><th></th></tr></thead>
          <tbody>${veis.map(v => { const e = porVei(v.id); return `<tr><td data-label="Placa"><b>${esc(v.placa)}</b>${v.ativo === false ? ' <span class="badge b-gray">inativo</span>' : ''}</td>
            <td data-label="Descrição">${esc(v.descricao || '—')}</td><td data-label="Entregas" class="num">${e.length}</td><td data-label="Valor" class="num">${brl(soma(e, p => p.total))}</td>
            <td data-label=""><button class="btn sm" data-ed-v="${v.id}">Editar</button></td></tr>`; }).join('')
            || '<tr><td colspan="5" class="vazio">Nenhum veículo cadastrado.</td></tr>'}</tbody></table></div></div>
      </div>`;
    bindPeriodo(el, f);
    $('#rota', el).onclick = () => modalRota(f.ini, '', f.fim);
    $$('[data-rota-m]', el).forEach(b => b.onclick = () => modalRota(f.ini, b.dataset.rotaM, f.fim));
    $('#nm', el).onclick = () => formMotorista(null);
    $('#nv', el).onclick = () => formVeiculo(null);
    $$('[data-ed-m]', el).forEach(b => b.onclick = () => formMotorista(b.dataset.edM));
    $$('[data-ed-v]', el).forEach(b => b.onclick = () => formVeiculo(b.dataset.edV));
    $$('[data-ver-m]', el).forEach(b => b.onclick = () => {
      Object.assign(F.ped, { atalho: f.atalho, ini: f.ini, fim: f.fim, motorista: b.dataset.verM, tipo: 'entrega', cliente: '', status: '', forma: '', q: '' });
      go('pedidos');
    });
  };

  function formMotorista(id) {
    const m = id ? motoristaDe(id) : { ativo: true };
    const veis = S.veiculos.filter(v => v.ativo !== false || v.id === m.veiculo_id).sort(porNome);
    const ov = modal(id ? 'Editar motorista' : 'Novo motorista', `<form id="fm" class="form-grid">
        <label class="full">Nome * <input name="nome" value="${esc(m.nome || '')}" required></label>
        <label>Telefone <input name="telefone" inputmode="tel" value="${esc(m.telefone || '')}"></label>
        <label>Veículo padrão <select name="veiculo"><option value="">— Nenhum —</option>${veis.map(v => `<option value="${v.id}" ${v.id === m.veiculo_id ? 'selected' : ''}>${esc(nomeVeiculo(v))}</option>`).join('')}</select></label>
        <label class="check full"><input type="checkbox" name="ativo" ${m.ativo === false ? '' : 'checked'}> Motorista ativo</label></form>`,
      `${id ? '<button class="btn danger" id="exc">Excluir</button>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Salvar</button>`);
    $('#ok', ov).onclick = () => {
      const fm = $('#fm', ov);
      if (!fm.nome.value.trim()) return toast('Informe o nome.', true);
      const row = { nome: fm.nome.value.trim(), telefone: fm.telefone.value.trim() || null, veiculo_id: fm.veiculo.value || null, ativo: fm.ativo.checked };
      seguro(async () => { id ? await upd('motoristas', id, row) : await add('motoristas', row); fecharModal(); toast('Motorista salvo.'); refresh(); }, $('#ok', ov));
    };
    $('#exc', ov) && ($('#exc', ov).onclick = () => {
      if (S.pedidos.some(p => p.motorista_id === id)) return toast('Motorista já tem entregas. Desmarque “ativo” em vez de excluir.', true);
      if (!confirm('Excluir este motorista?')) return;
      seguro(async () => { await del('motoristas', id); fecharModal(); toast('Motorista excluído.'); refresh(); });
    });
  }

  function formVeiculo(id) {
    const v = id ? veiculoDe(id) : { ativo: true };
    const ov = modal(id ? 'Editar veículo' : 'Novo veículo', `<form id="fv" class="form-grid">
        <label>Placa * <input name="placa" value="${esc(v.placa || '')}" required placeholder="ABC1D23" style="text-transform:uppercase"></label>
        <label>Descrição <input name="descricao" value="${esc(v.descricao || '')}" placeholder="Ex.: Fiorino branca"></label>
        <label class="check full"><input type="checkbox" name="ativo" ${v.ativo === false ? '' : 'checked'}> Veículo ativo</label></form>`,
      `${id ? '<button class="btn danger" id="exc">Excluir</button>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Salvar</button>`);
    $('#ok', ov).onclick = () => {
      const fv = $('#fv', ov);
      if (!fv.placa.value.trim()) return toast('Informe a placa.', true);
      const row = { placa: fv.placa.value.trim().toUpperCase(), descricao: fv.descricao.value.trim() || null, ativo: fv.ativo.checked };
      seguro(async () => { id ? await upd('veiculos', id, row) : await add('veiculos', row); fecharModal(); toast('Veículo salvo.'); refresh(); }, $('#ok', ov));
    };
    $('#exc', ov) && ($('#exc', ov).onclick = () => {
      if (S.pedidos.some(p => p.veiculo_id === id) || S.motoristas.some(m => m.veiculo_id === id)) return toast('Veículo em uso. Desmarque “ativo” em vez de excluir.', true);
      if (!confirm('Excluir este veículo?')) return;
      seguro(async () => { await del('veiculos', id); fecharModal(); toast('Veículo excluído.'); refresh(); });
    });
  }

  // ================= ENTRE FÁBRICAS =================
  const SENTIDO = { envio: 'Enviamos', recebimento: 'Recebemos' };
  const sentidoTxt = s => s === 'envio' ? `${EMPRESA()} → ${OUTRA()}` : `${OUTRA()} → ${EMPRESA()}`;
  const chaveItem = n => String(n || '').trim().toLowerCase();
  function saldoFabricas() {
    const m = new Map();
    S.transferencias.forEach(t => (t.itens || []).forEach(it => {
      const k = chaveItem(it.nome); if (!k) return;
      const g = m.get(k) || { nome: String(it.nome).trim(), env: 0, rec: 0 };
      g[t.sentido === 'envio' ? 'env' : 'rec'] = r2(g[t.sentido === 'envio' ? 'env' : 'rec'] + Number(it.qtd));
      m.set(k, g);
    }));
    return [...m.values()].map(g => ({ ...g, saldo: r2(g.env - g.rec) })).sort((a, b) => Math.abs(b.saldo) - Math.abs(a.saldo) || a.nome.localeCompare(b.nome, 'pt-BR'));
  }
  const resumoTransf = t => (t.itens || []).map(i => `${qtdFmt(i.qtd)} ${i.nome}`).join(', ');

  ROUTES.fabricas = el => {
    const f = F.fab;
    const lista = S.transferencias.filter(t => t.data >= f.ini && t.data <= f.fim && (!f.sentido || t.sentido === f.sentido))
      .sort((a, b) => b.data.localeCompare(a.data) || String(b.criado_em || '').localeCompare(String(a.criado_em || '')));
    const saldos = saldoFabricas();
    const pend = saldos.filter(s => s.saldo !== 0);
    const nEnv = lista.filter(t => t.sentido === 'envio').length, nRec = lista.length - nEnv;
    const transp = t => [motoristaDe(t.motorista_id)?.nome, veiculoDe(t.veiculo_id)?.placa].filter(Boolean).join(' · ');
    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>Entre fábricas</h1><div class="sub">${esc(EMPRESA())} ⇄ ${esc(OUTRA())} · gelo, embalagens e o que mais for levado de uma para a outra</div></div>
        <div class="actions"><button class="btn" id="exp">Exportar Excel</button><button class="btn" id="nrec">+ Recebemos de ${esc(OUTRA())}</button><button class="btn primary" id="nenv">+ Enviamos para ${esc(OUTRA())}</button></div></div>

      <div class="card">${cardHead('produtos', 'Saldo entre as fábricas (desde o início)')}
        ${saldos.length ? `<div class="saldo-fab">${saldos.map(s => `<div class="it">
            <div class="n">${esc(s.nome)}</div>
            <div class="q"><span>Enviamos: <b>${qtdFmt(s.env)}</b></span><span>Recebemos: <b>${qtdFmt(s.rec)}</b></span></div>
            <div class="r">${s.saldo > 0 ? `<span class="badge b-envio">${esc(OUTRA())} nos deve ${qtdFmt(s.saldo)}</span>`
              : s.saldo < 0 ? `<span class="badge b-vencido">Devemos ${qtdFmt(-s.saldo)} a ${esc(OUTRA())}</span>` : '<span class="badge b-pago">Zerado</span>'}</div></div>`).join('')}</div>
          <p class="small muted" style="margin:12px 0 0">${pend.length ? `${pend.length} item(ns) com diferença.` : 'Tudo acertado entre as fábricas.'} Para acertar, registre a devolução no sentido contrário.</p>`
        : '<p class="vazio">Nenhuma transferência registrada ainda.</p>'}</div>

      <div class="page-head mt" style="margin-bottom:8px"><h2 style="margin:0">Movimentações</h2></div>
      ${periodoHTML(f)}
      <div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))">
        <div class="stat t-violet"><div class="ic">${ico('motoristas')}</div><div><div class="lbl">Enviamos para ${esc(OUTRA())}</div><div class="val">${nEnv}</div><div class="sub">viagem(ns) no período</div></div></div>
        <div class="stat t-green"><div class="ic">${ico('down')}</div><div><div class="lbl">Recebemos de ${esc(OUTRA())}</div><div class="val">${nRec}</div><div class="sub">viagem(ns) no período</div></div></div></div>
      <div class="filtros"><div class="seg">${[['', 'Todas'], ['envio', 'Enviamos'], ['recebimento', 'Recebemos']].map(([k, l]) => `<button class="btn ${f.sentido === k ? 'on' : ''}" data-s="${k}">${l}</button>`).join('')}</div></div>
      <div class="card tbl-wrap"><table class="tbl cards"><thead><tr><th>Data</th><th>Sentido</th><th>Itens</th><th>Motorista / veículo</th><th>Observações</th><th></th></tr></thead>
        <tbody>${lista.map(t => `<tr><td data-label="Data">${dt(t.data)}</td>
          <td data-label="Sentido"><span class="badge b-${t.sentido}">${SENTIDO[t.sentido]}</span><div class="small muted">${esc(sentidoTxt(t.sentido))}</div></td>
          <td data-label="Itens"><b>${esc(resumoTransf(t))}</b></td><td data-label="Motorista">${esc(transp(t) || '—')}</td>
          <td data-label="Obs." class="small">${esc(t.observacoes || '')}</td>
          <td data-label=""><button class="btn sm" data-edit="${t.id}">Editar</button></td></tr>`).join('')
        || '<tr><td colspan="6" class="vazio">Nenhuma movimentação no período.</td></tr>'}</tbody></table></div>`;
    bindPeriodo(el, f);
    $$('[data-s]', el).forEach(b => b.onclick = () => { f.sentido = b.dataset.s; refresh(); });
    $('#nenv', el).onclick = () => formTransf(null, 'envio');
    $('#nrec', el).onclick = () => formTransf(null, 'recebimento');
    $$('[data-edit]', el).forEach(b => b.onclick = () => formTransf(b.dataset.edit));
    $('#exp', el).onclick = () => csv(`entre_fabricas_${f.ini}_a_${f.fim}.csv`, ['Data', 'Sentido', 'Item', 'Quantidade', 'Motorista', 'Veículo', 'Observações'],
      lista.flatMap(t => (t.itens || []).map(i => [dt(t.data), sentidoTxt(t.sentido), i.nome, Number(i.qtd), motoristaDe(t.motorista_id)?.nome || '', veiculoDe(t.veiculo_id)?.placa || '', t.observacoes || ''])));
  };

  // ================= CARREGAMENTO =================
  // Quem carregou o quê (funcionário da fábrica) e conferência: carregado − entregue − enviado à outra fábrica − sobra que voltou
  const CARR_TIPO = { carga: 'Carregou', retorno: 'Sobra voltou' };
  const horaDe = x => x.criado_em ? new Date(x.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  const nomeProdItem = i => S.produtos.find(p => p.id === i.produto_id)?.nome || i.nome;
  function conferenciaCarga(ini, fim) {
    const inR = d => d >= ini && d <= fim;
    const nomesProd = new Set(S.produtos.map(p => p.nome));
    const t = {};
    const acc = (nome, campo, q) => { if (!nome) return; t[nome] = t[nome] || { carregado: 0, entregue: 0, enviado: 0, voltou: 0 }; t[nome][campo] = r2(t[nome][campo] + (Number(q) || 0)); };
    S.carregamentos.filter(c => inR(c.data)).forEach(c => (c.itens || []).forEach(i => acc(nomeProdItem(i), c.tipo === 'retorno' ? 'voltou' : 'carregado', i.qtd)));
    S.pedidos.filter(p => p.tipo === 'entrega' && inR(p.data)).forEach(p => (p.itens || []).forEach(i => acc(nomeProdItem(i), 'entregue', i.qtd)));
    S.transferencias.filter(x => x.sentido === 'envio' && inR(x.data)).forEach(x => (x.itens || []).forEach(i => { if (nomesProd.has(String(i.nome).trim())) acc(String(i.nome).trim(), 'enviado', i.qtd); }));
    const ordem = S.produtos.slice().sort(porNome).map(p => p.nome);
    return Object.entries(t).sort((a, b) => ordem.indexOf(a[0]) - ordem.indexOf(b[0]))
      .map(([nome, x]) => ({ nome, ...x, dif: r2(x.carregado - x.entregue - x.enviado - x.voltou) }));
  }
  const difBadge = d => d === 0 ? '<span class="badge b-pago">Bateu ✓</span>'
    : d > 0 ? `<span class="badge b-vencido">Sobra sem explicação: ${qtdFmt(d)}</span>`
    : `<span class="badge b-pendente">Saiu ${qtdFmt(-d)} a mais que o carregado</span>`;

  ROUTES.carregamento = el => {
    const f = F.carr;
    const lista = S.carregamentos.filter(c => c.data >= f.ini && c.data <= f.fim && (!f.tipo || c.tipo === f.tipo))
      .sort((a, b) => b.data.localeCompare(a.data) || String(b.criado_em || '').localeCompare(String(a.criado_em || '')));
    const conf = conferenciaCarga(f.ini, f.fim);
    const temCarga = S.carregamentos.some(c => c.data >= f.ini && c.data <= f.fim);
    const nDif = conf.filter(x => x.dif !== 0).length;
    const tot = k => soma(conf, x => x[k]);
    const func = new Map();
    S.carregamentos.filter(c => c.data >= f.ini && c.data <= f.fim).forEach(c => {
      const nm = (c.funcionario_id && funcionarioDe(c.funcionario_id)?.nome) || String(c.funcionario || '—').trim();
      const k = nm; const g = func.get(k) || { n: nm, cargas: 0, qtd: 0, ret: 0 };
      const q = soma(c.itens || [], i => i.qtd);
      if (c.tipo === 'retorno') g.ret = r2(g.ret + q); else { g.cargas++; g.qtd = r2(g.qtd + q); }
      func.set(k, g);
    });
    const funcs = [...func.values()].sort((a, b) => b.qtd - a.qtd);
    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>Carregamento</h1><div class="sub">Quem carregou o quê na fábrica · ${descPeriodo(f)}</div></div>
        <div class="actions"><button class="btn" id="exp">Exportar Excel</button><button class="btn" id="nret">+ Sobra que voltou</button><button class="btn primary" id="ncar">+ Carregamento</button></div></div>
      ${periodoHTML(f)}
      <div class="stats">
        <div class="stat t-blue"><div class="ic">${ico('carregamento')}</div><div><div class="lbl">Carregado</div><div class="val">${qtdFmt(tot('carregado'))}</div><div class="sub">${lista.filter(c => c.tipo !== 'retorno').length} carregamento(s)</div></div></div>
        <div class="stat t-green"><div class="ic">${ico('motoristas')}</div><div><div class="lbl">Entregue nos pedidos</div><div class="val">${qtdFmt(tot('entregue'))}</div><div class="sub">pedidos de entrega</div></div></div>
        <div class="stat t-violet"><div class="ic">${ico('fabricas')}</div><div><div class="lbl">Enviado à ${esc(OUTRA())}</div><div class="val">${qtdFmt(tot('enviado'))}</div><div class="sub">aba Entre fábricas</div></div></div>
        <div class="stat t-amber"><div class="ic">${ico('down')}</div><div><div class="lbl">Sobra que voltou</div><div class="val">${qtdFmt(tot('voltou'))}</div><div class="sub">devolvido à câmara</div></div></div>
      </div>

      <div class="card">${cardHead('check', 'Conferência', temCarga ? (nDif ? `<span class="badge b-vencido">${nDif} produto(s) não bateram</span>` : '<span class="badge b-pago">Tudo bateu ✓</span>') : '')}
        ${!temCarga ? '<p class="vazio">Nenhum carregamento lançado no período. Lance o que foi carregado para o app conferir com as entregas.</p>'
        : `<div class="tbl-wrap"><table class="tbl cards"><thead><tr><th>Produto</th><th class="num">Carregado</th><th class="num">Entregue</th><th class="num">Enviado à ${esc(OUTRA())}</th><th class="num">Voltou</th><th>Diferença</th></tr></thead>
          <tbody>${conf.map(x => `<tr><td data-label="Produto"><b>${esc(x.nome)}</b></td><td data-label="Carregado" class="num">${qtdFmt(x.carregado)}</td>
            <td data-label="Entregue" class="num">${qtdFmt(x.entregue)}</td><td data-label="Enviado" class="num">${qtdFmt(x.enviado)}</td>
            <td data-label="Voltou" class="num">${qtdFmt(x.voltou)}</td><td data-label="Diferença">${difBadge(x.dif)}</td></tr>`).join('')}</tbody></table></div>
          <p class="small muted" style="margin:10px 0 0">Conta: <b>carregado − entregue − enviado à ${esc(OUTRA())} − sobra que voltou</b>. O ideal é dar zero.
            “Sobra sem explicação” = saiu da câmara e não aparece em pedido nem voltou. “Saiu a mais” = faltou lançar algum carregamento.
            Retiradas na porta não entram nesta conta.</p>`}</div>

      <div class="grid cols-2 mt">
        <div class="card">${cardHead('clientes', 'Por funcionário')}
          ${funcs.length ? `<div class="linhas">${funcs.map(g => `<div class="linha"><span><b>${esc(g.n)}</b> <span class="muted small">· ${g.cargas} carregamento(s)${g.ret ? ` · recebeu ${qtdFmt(g.ret)} de sobra` : ''}</span></span><span class="num">${qtdFmt(g.qtd)}</span></div>`).join('')}</div>`
          : '<p class="vazio">Ninguém carregou no período.</p>'}</div>
        <div class="card">${cardHead('carregamento', 'Como usar')}
          <p class="small" style="margin:0">1. Toda vez que tirar gelo da câmara para o caminhão, toque em <b>+ Carregamento</b>, coloque seu nome e as quantidades.<br>
          2. No fim do dia, o que voltar sem vender entra em <b>+ Sobra que voltou</b>.<br>
          3. A <b>Conferência</b> compara com os pedidos de entrega do dia e avisa se faltar ou sobrar.</p></div>
      </div>

      <div class="filtros mt"><div class="seg">${[['', 'Todos'], ['carga', 'Cargas'], ['retorno', 'Sobras']].map(([k, l]) => `<button class="btn ${f.tipo === k ? 'on' : ''}" data-t="${k}">${l}</button>`).join('')}</div></div>
      <div class="card tbl-wrap"><table class="tbl cards"><thead><tr><th>Data / hora</th><th>Tipo</th><th>Funcionário</th><th>Itens</th><th>Observações</th><th></th></tr></thead>
        <tbody>${lista.map(c => `<tr><td data-label="Data">${dt(c.data)} <span class="muted small">${horaDe(c)}</span></td>
          <td data-label="Tipo"><span class="badge ${c.tipo === 'retorno' ? 'b-pendente' : 'b-info'}">${CARR_TIPO[c.tipo] || c.tipo}</span></td>
          <td data-label="Funcionário"><b>${esc(c.funcionario || '')}</b></td>
          <td data-label="Itens">${esc((c.itens || []).map(i => `${qtdFmt(i.qtd)} ${nomeProdItem(i)}`).join(', '))}</td>
          <td data-label="Obs." class="small">${esc(c.observacoes || '')}</td>
          <td data-label=""><button class="btn sm" data-edit="${c.id}">Editar</button></td></tr>`).join('')
        || '<tr><td colspan="6" class="vazio">Nenhum lançamento no período.</td></tr>'}</tbody></table></div>`;
    bindPeriodo(el, f);
    $$('[data-t]', el).forEach(b => b.onclick = () => { f.tipo = b.dataset.t; refresh(); });
    $('#ncar', el).onclick = () => formCarga(null, 'carga');
    $('#nret', el).onclick = () => formCarga(null, 'retorno');
    $$('[data-edit]', el).forEach(b => b.onclick = () => formCarga(b.dataset.edit));
    $('#exp', el).onclick = () => csv(`carregamento_${f.ini}_a_${f.fim}.csv`, ['Data', 'Hora', 'Tipo', 'Funcionário', 'Produto', 'Quantidade', 'Observações'],
      lista.flatMap(c => (c.itens || []).map(i => [dt(c.data), horaDe(c), CARR_TIPO[c.tipo] || c.tipo, c.funcionario || '', nomeProdItem(i), Number(i.qtd), c.observacoes || ''])));
  };

  // ================= FUNCIONÁRIOS =================
  ROUTES.funcionarios = el => {
    const f = F.func;
    const rec = new Map(recebidosPorFuncionario(f.ini, f.fim).filter(r => r.id).map(r => [r.id, r]));
    const carg = id => S.carregamentos.filter(c => c.funcionario_id === id && c.tipo !== 'retorno' && c.data >= f.ini && c.data <= f.fim);
    const lista = [...S.funcionarios].sort((a, b) => (b.ativo !== false) - (a.ativo !== false) || porNome(a, b));
    const contas = new Map(lista.map(x => [x.id, contasFuncionario(x.id)]));
    const falta = soma(lista, x => Math.max(0, contas.get(x.id).pend.total));
    const faltaDin = soma(lista, x => Math.max(0, contas.get(x.id).pend.dinheiro));
    const prest = S.prestacoes.filter(x => x.data >= f.ini && x.data <= f.fim).sort((a, b) => (b.data + (b.criado_em || '')).localeCompare(a.data + (a.criado_em || '')));
    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>Funcionários</h1><div class="sub">Quem recebe, quem carrega e a prestação de contas · ${descPeriodo(f)}</div></div>
        <div class="actions"><button class="btn primary" id="nf">+ Funcionário</button></div></div>
      <div class="stats">
        <div class="stat t-red"><div class="ic">${ico('clock')}</div><div><div class="lbl">Falta prestar contas</div><div class="val">${brl(falta)}</div><div class="sub">todos os funcionários, até hoje</div></div></div>
        <div class="stat t-amber"><div class="ic">${ico('caixa')}</div><div><div class="lbl">Dinheiro com funcionários</div><div class="val">${brl(faltaDin)}</div><div class="sub">em espécie, ainda não entregue</div></div></div>
        <div class="stat t-green"><div class="ic">${ico('check')}</div><div><div class="lbl">Prestado no período</div><div class="val">${brl(soma(prest, x => x.total))}</div><div class="sub">${prest.length} prestação(ões)</div></div></div>
      </div>
      ${periodoHTML(f)}
      <div class="card tbl-wrap"><table class="tbl cards"><thead><tr><th>Nome</th><th>Função</th><th>Recebeu no período</th><th class="num">Total recebido</th><th class="num">Carregamentos</th><th>Prestação de contas</th><th></th></tr></thead>
        <tbody>${lista.map(x => { const r = rec.get(x.id); const cg = carg(x.id); return `<tr>
          <td data-label="Nome"><b>${esc(x.nome)}</b>${x.ativo === false ? ' <span class="badge b-gray">inativo</span>' : ''}${x.telefone ? `<div class="small muted">${esc(x.telefone)}</div>` : ''}</td>
          <td data-label="Função">${esc(x.funcao || '—')}</td>
          <td data-label="Recebeu"><span class="tags">${r ? quebraFormas(r) : '<span class="muted">—</span>'}</span></td>
          <td data-label="Total recebido" class="num"><b>${r ? brl(r.total) : '—'}</b></td>
          <td data-label="Carregamentos" class="num">${cg.length ? `${cg.length} · ${qtdFmt(soma(cg, c => soma(c.itens || [], i => i.qtd)))} un.` : '—'}</td>
          <td data-label="Prestação">${pendBadge(contas.get(x.id).pend.total)}</td>
          <td data-label=""><span class="acoes-linha"><button class="btn sm success" data-prest="${x.id}">🧾 Prestar contas</button><button class="btn sm" data-edit="${x.id}">Editar</button></span></td></tr>`; }).join('')
        || '<tr><td colspan="7" class="vazio">Nenhum funcionário cadastrado. Toque no botão “+ Funcionário”.</td></tr>'}</tbody></table></div>

      <h2 class="mt" style="margin-bottom:10px">Prestações de contas no período</h2>
      <div class="card tbl-wrap"><table class="tbl cards"><thead><tr><th>Data</th><th>Funcionário</th><th>Entregou</th><th class="num">Total</th><th>Conferido por</th><th>Obs.</th><th></th></tr></thead>
        <tbody>${prest.map(x => `<tr>
          <td data-label="Data">${dt(x.data)}</td>
          <td data-label="Funcionário"><b>${esc(funcionarioDe(x.funcionario_id)?.nome || '—')}</b></td>
          <td data-label="Entregou"><span class="tags">${quebraFormas({ ...zeroFormas(), ...(x.valores || {}) })}</span></td>
          <td data-label="Total" class="num"><b>${brl(x.total)}</b></td>
          <td data-label="Conferido por">${esc(x.conferido_por || '—')}</td>
          <td data-label="Obs.">${esc(x.observacoes || '')}</td>
          <td data-label=""><button class="btn sm" data-eprest="${x.id}">Editar</button></td></tr>`).join('')
        || '<tr><td colspan="7" class="vazio">Nenhuma prestação de contas no período.</td></tr>'}</tbody></table></div>
      <div class="card mt"><h3 style="margin-top:0">Como funciona a prestação de contas</h3>
        <p class="small">Todo pagamento lançado com <b>Recebido por</b> entra na conta do funcionário. Quando ele entregar o dinheiro (ou você conferir o Pix e o cartão), toque em <b>🧾 Prestar contas</b>: o app mostra quanto ele recebeu, quanto já entregou e quanto falta, separado por forma. O que não for entregue continua pendente para a próxima prestação.</p></div>`;
    bindPeriodo(el, f);
    $('#nf', el).onclick = () => formFuncionario(null);
    $$('[data-edit]', el).forEach(b => b.onclick = () => formFuncionario(b.dataset.edit));
    $$('[data-prest]', el).forEach(b => b.onclick = () => formPrestacao(b.dataset.prest));
    $$('[data-eprest]', el).forEach(b => b.onclick = () => { const x = S.prestacoes.find(y => y.id === b.dataset.eprest); formPrestacao(x.funcionario_id, x.id); });
  };

  function formPrestacao(fid, id) {
    const fu = funcionarioDe(fid); if (!fu) return toast('Funcionário não encontrado.', true);
    const x = id ? S.prestacoes.find(y => y.id === id) : null;
    const c = contasFuncionario(fid, id);
    const ks = Object.keys(FORMAS_PAG);
    const ini = k => x ? Number(x.valores?.[k]) || 0 : Math.max(0, c.pend[k]);
    const ov = modal(`🧾 Prestação de contas — ${esc(fu.nome)}`, `<form id="fpc" class="form-grid">
        <div class="full pc-lista">${ks.map(k => `<div class="pc-it"><div><b>${FORMAS_PAG[k]}</b>
            <div class="small muted">Recebeu ${brl(c.rec[k])} · já entregou ${brl(c.pre[k])}</div>
            <div class="small">Pendente: <b>${brl(c.pend[k])}</b></div></div>
            <label class="pc-in">Entregando agora <input name="v_${k}" inputmode="decimal" value="${ini(k) ? String(ini(k).toFixed(2)).replace('.', ',') : ''}" placeholder="0,00"></label></div>`).join('')}
          <div class="pc-it pc-tot"><div><b>Total</b><div class="small muted">Recebeu ${brl(c.rec.total)} · já entregou ${brl(c.pre.total)}</div><div class="small">Pendente: <b>${brl(c.pend.total)}</b></div></div>
            <div class="num">Entregando<br><b id="pc-tot"></b></div></div></div>
        <div class="full" id="pc-res"></div>
        <label>Data <input type="date" name="data" value="${x ? x.data : hoje()}" required></label>
        <label>Conferido por <input name="conf" value="${esc(x ? x.conferido_por || '' : localStorage.getItem('gelo_conferente') || '')}" placeholder="Quem recebeu a prestação"></label>
        <label class="full">Observação <input name="obs" value="${esc(x?.observacoes || '')}" placeholder="Ex.: faltou troco de R$ 2"></label></form>`,
      `${id ? '<button class="btn danger" id="exc">Excluir</button><a class="btn" id="pc-wa" target="_blank" rel="noopener">WhatsApp</a>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn success" id="ok">Confirmar prestação</button>`, true);
    const fp = $('#fpc', ov);
    const ler = () => Object.fromEntries(ks.map(k => [k, r2(num(fp['v_' + k].value))]));
    const atual = () => {
      const v = ler(), tot = r2(ks.reduce((a, k) => a + v[k], 0)), resta = r2(c.pend.total - tot);
      $('#pc-tot', ov).textContent = brl(tot);
      $('#pc-res', ov).innerHTML = Math.abs(resta) < 0.005 ? '<div class="aviso-credito" style="background:var(--green-50);color:var(--green)">Com esta entrega a conta fica zerada ✓</div>'
        : resta > 0 ? `<div class="aviso-credito">Depois desta entrega ainda fica faltando <b>${brl(resta)}</b>, que continua pendente.</div>`
        : `<div class="aviso-credito">Entregando <b>${brl(-resta)}</b> a mais do que recebeu.</div>`;
      return { v, tot };
    };
    ks.forEach(k => fp['v_' + k].oninput = atual); atual();
    if (x && $('#pc-wa', ov)) $('#pc-wa', ov).href = 'https://wa.me/?text=' + encodeURIComponent(
      `🧾 *Prestação de contas — ${fu.nome}*\n${dt(x.data)}\n` + ks.filter(k => Number(x.valores?.[k])).map(k => `${FORMAS_PAG[k]}: ${brl(x.valores[k])}`).join('\n')
      + `\n*Total entregue: ${brl(x.total)}*` + (x.conferido_por ? `\nConferido por: ${x.conferido_por}` : '') + (x.observacoes ? `\nObs.: ${x.observacoes}` : ''));
    $('#ok', ov).onclick = () => {
      const { v, tot } = atual();
      if (ks.every(k => !v[k])) return toast('Informe quanto foi entregue.', true);
      const row = { data: fp.data.value, funcionario_id: fid, valores: v, total: tot, conferido_por: fp.conf.value.trim() || null, observacoes: fp.obs.value.trim() || null };
      if (row.conferido_por) localStorage.setItem('gelo_conferente', row.conferido_por);
      seguro(async () => { id ? await upd('prestacoes', id, row) : await add('prestacoes', row); fecharModal(); toast('Prestação de contas registrada.'); refresh(); }, $('#ok', ov));
    };
    $('#exc', ov) && ($('#exc', ov).onclick = () => {
      if (!confirm('Excluir esta prestação de contas? O valor volta a ficar pendente.')) return;
      seguro(async () => { await del('prestacoes', id); fecharModal(); toast('Prestação excluída.'); refresh(); });
    });
  }

  function formFuncionario(id) {
    const x = id ? funcionarioDe(id) : { ativo: true };
    const ov = modal(id ? `Funcionário — ${x.nome}` : 'Novo funcionário', `<form id="ffu" class="form-grid">
        <label class="full">Nome * <input name="nome" value="${esc(x.nome || '')}" required></label>
        <label>Telefone <input name="tel" inputmode="tel" value="${esc(x.telefone || '')}"></label>
        <label>Função <input name="funcao" list="fu-fn" value="${esc(x.funcao || '')}" placeholder="Ex.: vendedor, carregador">
          <datalist id="fu-fn"><option value="Vendedor"><option value="Carregador"><option value="Caixa"><option value="Motorista"><option value="Gerente"></datalist></label>
        <label class="check full"><input type="checkbox" name="ativo" ${x.ativo === false ? '' : 'checked'}> Ativo (aparece nas listas)</label></form>`,
      `${id ? '<button class="btn danger" id="exc">Excluir</button>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Salvar</button>`);
    $('#ok', ov).onclick = () => {
      const fu = $('#ffu', ov), nome = fu.nome.value.trim();
      if (!nome) return toast('Informe o nome.', true);
      if (S.funcionarios.some(o => o.id !== id && String(o.nome).trim().toLowerCase() === nome.toLowerCase())) return toast('Já existe um funcionário com esse nome.', true);
      const row = { nome, telefone: fu.tel.value.trim() || null, funcao: fu.funcao.value.trim() || null, ativo: fu.ativo.checked };
      seguro(async () => { id ? await upd('funcionarios', id, row) : await add('funcionarios', row); fecharModal(); toast('Funcionário salvo.'); refresh(); }, $('#ok', ov));
    };
    $('#exc', ov) && ($('#exc', ov).onclick = () => {
      if (S.pagamentos.some(g => g.recebido_por === id) || S.carregamentos.some(c => c.funcionario_id === id) || S.prestacoes.some(x => x.funcionario_id === id))
        return toast('Este funcionário já recebeu pagamentos ou carregou. Desmarque “Ativo” em vez de excluir, para não perder o histórico.', true);
      if (!confirm('Excluir este funcionário?')) return;
      seguro(async () => { await del('funcionarios', id); fecharModal(); toast('Funcionário excluído.'); refresh(); });
    });
  }

  function formCarga(id, tipo) {
    const c = id ? S.carregamentos.find(x => x.id === id) : { data: hoje(), tipo, funcionario: localStorage.getItem('gelo_func') || '', funcionario_id: localStorage.getItem('gelo_func_id') || '', itens: [] };
    const fsel = funcsAtivos(c.funcionario_id);
    let tp = c.tipo;
    const prods = S.produtos.filter(p => p.ativo !== false || (c.itens || []).some(i => i.produto_id === p.id)).sort(porNome);
    const linhas = prods.map(p => ({ produto_id: p.id, nome: p.nome, unidade: p.unidade, qtd: Number((c.itens || []).find(i => i.produto_id === p.id)?.qtd) || 0 }));
    const nomes = [...new Set(S.carregamentos.map(x => String(x.funcionario || '').trim()).filter(Boolean))].sort();
    const ov = modal(id ? 'Editar lançamento de carregamento' : tipo === 'retorno' ? 'Sobra que voltou para a câmara' : 'Novo carregamento', `<form id="fcg" class="form-grid">
        <div class="full"><label>Tipo</label><div class="seg" id="seg-cg">${Object.entries(CARR_TIPO).map(([k, l]) => `<button type="button" class="btn ${tp === k ? 'on' : ''}" data-v="${k}">${k === 'carga' ? '📦 Carregou (saiu da câmara)' : '↩️ Sobra voltou'}</button>`).join('')}</div></div>
        ${fsel.length ? `<label>Funcionário que carregou * <select name="funcid"><option value="">— Escolha —</option>${fsel.map(x => `<option value="${x.id}" ${x.id === c.funcionario_id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select>
          <a class="small" href="#/funcionarios" data-close>Cadastrar funcionário</a></label>`
        : `<label>Funcionário que carregou * <input name="func" list="cg-func" value="${esc(c.funcionario || '')}" required placeholder="Nome de quem carregou" autocomplete="off">
          <datalist id="cg-func">${nomes.map(n => `<option value="${esc(n)}">`).join('')}</datalist><small class="muted">Dica: cadastre a equipe em Menu → Funcionários.</small></label>`}
        <label>Data <input type="date" name="data" value="${c.data}" required></label>
        <div class="full"><label>Quantidades</label><div class="itens">${linhas.map((l, i) => `<div class="item" data-i="${i}"><div class="nome">${esc(l.nome)}<small>${esc(l.unidade || 'un')}</small></div><div class="sub"></div>
          <div class="stepper"><button type="button" class="btn" data-m="${i}" aria-label="Diminuir">−</button>
          <input inputmode="decimal" data-q="${i}" value="${l.qtd || ''}" placeholder="0" aria-label="Quantidade de ${esc(l.nome)}">
          <button type="button" class="btn" data-p="${i}" aria-label="Aumentar">+</button></div></div>`).join('')}</div></div>
        <label class="full">Observações <input name="obs" value="${esc(c.observacoes || '')}" placeholder="Ex.: caminhão do Bal, rota da manhã"></label></form>`,
      `${id ? '<button class="btn danger" id="exc">Excluir</button>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Salvar</button>`, true);
    const marca = () => linhas.forEach((l, i) => $(`.item[data-i="${i}"]`, ov)?.classList.toggle('tem', l.qtd > 0));
    $$('[data-m]', ov).forEach(b => b.onclick = () => { const i = +b.dataset.m; linhas[i].qtd = Math.max(0, r2(linhas[i].qtd - 1)); $(`[data-q="${i}"]`, ov).value = linhas[i].qtd || ''; marca(); });
    $$('[data-p]', ov).forEach(b => b.onclick = () => { const i = +b.dataset.p; linhas[i].qtd = r2(linhas[i].qtd + 1); $(`[data-q="${i}"]`, ov).value = linhas[i].qtd; marca(); });
    $$('[data-q]', ov).forEach(x => x.oninput = () => { linhas[+x.dataset.q].qtd = Math.max(0, num(x.value)); marca(); });
    marca();
    $$('#seg-cg button', ov).forEach(b => b.onclick = () => { tp = b.dataset.v; $$('#seg-cg button', ov).forEach(x => x.classList.toggle('on', x === b)); });
    $('#ok', ov).onclick = () => {
      const fc = $('#fcg', ov);
      const funcId = fc.funcid ? fc.funcid.value : '';
      const func = fc.funcid ? (funcionarioDe(funcId)?.nome || '') : fc.func.value.trim();
      if (!func) return toast('Informe quem carregou.', true);
      const itens = linhas.filter(l => l.qtd > 0).map(l => ({ produto_id: l.produto_id, nome: l.nome, qtd: l.qtd, unidade: l.unidade || null }));
      if (!itens.length) return toast('Informe a quantidade de pelo menos um produto.', true);
      const row = { data: fc.data.value, tipo: tp, funcionario: func, funcionario_id: funcId || null, itens, observacoes: fc.obs.value.trim() || null };
      localStorage.setItem('gelo_func', func); if (funcId) localStorage.setItem('gelo_func_id', funcId);
      seguro(async () => { id ? await upd('carregamentos', id, row) : await add('carregamentos', row); fecharModal(); toast(tp === 'retorno' ? 'Sobra registrada.' : 'Carregamento salvo.'); refresh(); }, $('#ok', ov));
    };
    $('#exc', ov) && ($('#exc', ov).onclick = () => {
      if (!confirm('Excluir este lançamento?')) return;
      seguro(async () => { await del('carregamentos', id); fecharModal(); toast('Lançamento excluído.'); refresh(); });
    });
  }

  function formTransf(id, sentido) {
    const t = id ? S.transferencias.find(x => x.id === id) : { data: hoje(), sentido, itens: [] };
    let sent = t.sentido;
    const linhas = (t.itens || []).map(i => ({ nome: i.nome, qtd: i.qtd }));
    if (!linhas.length) linhas.push({ nome: '', qtd: '' });
    const sugestoes = [...new Set([
      ...S.produtos.filter(p => p.ativo !== false).map(p => p.nome), 'Pacotes de embalagem', 'Sacos plásticos', 'Bobina de embalagem', 'Lacres',
      ...S.transferencias.flatMap(x => (x.itens || []).map(i => String(i.nome).trim()))].filter(Boolean))];
    const mots = S.motoristas.filter(m => m.ativo !== false || m.id === t.motorista_id).sort(porNome);
    const veis = S.veiculos.filter(v => v.ativo !== false || v.id === t.veiculo_id).sort(porNome);
    const ov = modal(id ? 'Editar movimentação entre fábricas' : 'Nova movimentação entre fábricas', `<form id="ft" class="form-grid">
        <div class="full"><label>Sentido</label><div class="seg" id="seg-sent">${Object.keys(SENTIDO).map(k => `<button type="button" class="btn ${sent === k ? 'on' : ''}" data-v="${k}">${esc(sentidoTxt(k))}</button>`).join('')}</div></div>
        <label>Data <input type="date" name="data" value="${t.data}" required></label><span></span>
        <div class="full"><label>Itens (o que foi levado)</label><div id="tr-itens"></div>
          <button type="button" class="btn sm" id="tr-add">+ Adicionar item</button>
          <datalist id="tr-sug">${sugestoes.map(s => `<option value="${esc(s)}">`).join('')}</datalist></div>
        <label>Motorista <select name="motorista"><option value="">—</option>${mots.map(m => `<option value="${m.id}" ${m.id === t.motorista_id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></label>
        <label>Veículo <select name="veiculo"><option value="">—</option>${veis.map(v => `<option value="${v.id}" ${v.id === t.veiculo_id ? 'selected' : ''}>${esc(nomeVeiculo(v))}</option>`).join('')}</select></label>
        <label class="full">Observações <input name="obs" value="${esc(t.observacoes || '')}" placeholder="Ex.: empréstimo, devolução, acerto…"></label></form>`,
      `${id ? '<button class="btn danger" id="exc">Excluir</button>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Salvar</button>`, true);
    const ft = $('#ft', ov);
    const desenhar = () => {
      $('#tr-itens', ov).innerHTML = linhas.map((l, i) => `<div class="tr-linha">
        <input list="tr-sug" data-n="${i}" value="${esc(l.nome)}" placeholder="Item (ex.: Pacotes de embalagem)" aria-label="Item ${i + 1}">
        <input inputmode="decimal" data-q="${i}" value="${l.qtd === '' ? '' : qtdFmt(l.qtd)}" placeholder="Qtd." aria-label="Quantidade do item ${i + 1}">
        <button type="button" class="btn sm" data-rm="${i}" aria-label="Remover item ${i + 1}">×</button></div>`).join('');
      $$('[data-n]', ov).forEach(x => x.oninput = () => { linhas[+x.dataset.n].nome = x.value; });
      $$('[data-q]', ov).forEach(x => x.oninput = () => { linhas[+x.dataset.q].qtd = x.value; });
      $$('[data-rm]', ov).forEach(b => b.onclick = () => { linhas.splice(+b.dataset.rm, 1); if (!linhas.length) linhas.push({ nome: '', qtd: '' }); desenhar(); });
    };
    desenhar();
    $('#tr-add', ov).onclick = () => { linhas.push({ nome: '', qtd: '' }); desenhar(); $$('[data-n]', ov).pop().focus(); };
    $$('#seg-sent button', ov).forEach(b => b.onclick = () => { sent = b.dataset.v; $$('#seg-sent button', ov).forEach(x => x.classList.toggle('on', x === b)); });
    ft.motorista.onchange = () => { const v = motoristaDe(ft.motorista.value)?.veiculo_id; if (v && veiculoDe(v)) ft.veiculo.value = v; };
    $('#ok', ov).onclick = () => {
      const itens = linhas.map(l => ({ nome: String(l.nome).trim(), qtd: r2(num(l.qtd)) })).filter(l => l.nome || l.qtd);
      if (!itens.length) return toast('Informe pelo menos um item.', true);
      if (itens.some(l => !l.nome)) return toast('Há item sem nome.', true);
      if (itens.some(l => !(l.qtd > 0))) return toast('Informe a quantidade de cada item.', true);
      const row = { data: ft.data.value, sentido: sent, itens, motorista_id: ft.motorista.value || null, veiculo_id: ft.veiculo.value || null, observacoes: ft.obs.value.trim() || null };
      seguro(async () => { id ? await upd('transferencias', id, row) : await add('transferencias', row); fecharModal(); toast('Movimentação salva.'); refresh(); }, $('#ok', ov));
    };
    $('#exc', ov) && ($('#exc', ov).onclick = () => {
      if (!confirm('Excluir esta movimentação?')) return;
      seguro(async () => { await del('transferencias', id); fecharModal(); toast('Movimentação excluída.'); refresh(); });
    });
  }

  // ================= CAIXA / DESPESAS =================
  ROUTES.caixa = el => {
    const f = F.caixa;
    const lista = S.lancamentos.filter(l => l.data >= f.ini && l.data <= f.fim && (!f.tipo || l.tipo === f.tipo))
      .sort((a, b) => b.data.localeCompare(a.data) || String(b.criado_em || '').localeCompare(String(a.criado_em || '')));
    const ent = soma(lista.filter(l => l.tipo === 'entrada'), l => l.valor), sai = soma(lista.filter(l => l.tipo === 'saida'), l => l.valor);
    const sang = soma(lista.filter(l => l.tipo === 'sangria'), l => l.valor);
    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>Caixa e despesas</h1><div class="sub">${descPeriodo(f)} · vendas e recebimentos entram sozinhos no fechamento</div></div>
        <div class="actions"><button class="btn" id="exp">Exportar Excel</button><button class="btn" id="ne">+ Entrada</button><button class="btn" id="nsg">💵 Sangria</button><button class="btn primary" id="ns">+ Despesa / saída</button></div></div>
      ${periodoHTML(f)}
      <div class="stats">
        <div class="stat t-green"><div class="ic">${ico('check')}</div><div><div class="lbl">Entradas extras</div><div class="val">${brl(ent)}</div></div></div>
        <div class="stat t-red"><div class="ic">${ico('down')}</div><div><div class="lbl">Despesas / saídas</div><div class="val">${brl(sai)}</div></div></div>
        <div class="stat t-amber"><div class="ic">${ico('caixa')}</div><div><div class="lbl">Sangrias da gaveta</div><div class="val">${brl(sang)}</div><div class="sub">não é despesa</div></div></div>
        <div class="stat t-blue"><div class="ic">${ico('caixa')}</div><div><div class="lbl">Diferença</div><div class="val">${brl(r2(ent - sai))}</div><div class="sub">entradas − despesas</div></div></div></div>
      <div class="filtros"><div class="seg">${[['', 'Todos'], ['entrada', 'Entradas'], ['saida', 'Saídas'], ['sangria', 'Sangrias']].map(([k, l]) => `<button class="btn ${f.tipo === k ? 'on' : ''}" data-t="${k}">${l}</button>`).join('')}</div></div>
      <div class="card tbl-wrap"><table class="tbl cards"><thead><tr><th>Data</th><th>Tipo</th><th>Categoria</th><th>Descrição</th><th>Forma</th><th class="num">Valor</th><th></th></tr></thead>
        <tbody>${lista.map(l => `<tr><td data-label="Data">${dt(l.data)}</td><td data-label="Tipo"><span class="badge ${l.tipo === 'entrada' ? 'b-pago' : l.tipo === 'sangria' ? 'b-credito' : 'b-vencido'}">${TIPO_LANC[l.tipo] || l.tipo}</span></td>
          <td data-label="${l.tipo === 'sangria' ? 'Destino' : 'Categoria'}">${esc(l.categoria || '—')}</td><td data-label="Descrição">${esc([l.responsavel ? 'Retirado por ' + l.responsavel : '', l.descricao || ''].filter(Boolean).join(' · '))}</td><td data-label="Forma">${FORMAS_PAG[l.forma] || ''}</td>
          <td data-label="Valor" class="num ${l.tipo === 'entrada' ? 'pos' : 'neg'}"><b>${l.tipo === 'entrada' ? '' : '− '}${brl(l.valor)}</b></td>
          <td data-label=""><button class="btn sm" data-edit="${l.id}">Editar</button></td></tr>`).join('')
        || '<tr><td colspan="7" class="vazio">Nenhum lançamento no período.</td></tr>'}</tbody></table></div>`;
    bindPeriodo(el, f);
    $$('[data-t]', el).forEach(b => b.onclick = () => { f.tipo = b.dataset.t; refresh(); });
    $('#ne', el).onclick = () => formLanc(null, 'entrada');
    $('#ns', el).onclick = () => formLanc(null, 'saida');
    $('#nsg', el).onclick = () => formSangria(null);
    $$('[data-edit]', el).forEach(b => b.onclick = () => {
      const l = S.lancamentos.find(x => x.id === b.dataset.edit);
      l && l.tipo === 'sangria' ? formSangria(l.id) : formLanc(b.dataset.edit);
    });
    $('#exp', el).onclick = () => csv(`caixa_${f.ini}_a_${f.fim}.csv`, ['Data', 'Tipo', 'Categoria / destino', 'Quem retirou', 'Descrição', 'Forma', 'Valor'],
      lista.map(l => [dt(l.data), TIPO_LANC[l.tipo] || l.tipo, l.categoria || '', l.responsavel || '', l.descricao || '', FORMAS_PAG[l.forma] || '', Number(l.valor)]));
  };

  // Dinheiro na gaveta: sangria = dinheiro tirado da gaveta (cofre, banco, sócio). Não é despesa.
  const TIPO_LANC = { entrada: 'Entrada', saida: 'Saída', sangria: 'Sangria' };
  const DESTINOS_SANGRIA = ['Cofre', 'Depósito no banco', 'Entregue ao sócio', 'Troco para outro caixa', 'Outros'];
  function gavetaHoje() {
    const d = hoje(), din = x => (x.forma || 'dinheiro') === 'dinheiro';
    const r = soma(S.pagamentos.filter(p => p.data === d && din(p) && p.forma !== 'credito'), p => p.valor);
    const l = S.lancamentos.filter(x => x.data === d && din(x));
    return r2(r + soma(l.filter(x => x.tipo === 'entrada'), x => x.valor) - soma(l.filter(x => x.tipo !== 'entrada'), x => x.valor));
  }
  function formSangria(id, gavetaAtual) {
    const l = id ? S.lancamentos.find(x => x.id === id) : { tipo: 'sangria', data: hoje(), forma: 'dinheiro', categoria: 'Cofre' };
    const naGaveta = id ? null : (gavetaAtual ?? gavetaHoje());
    const nomes = [...new Set([...funcsAtivos().map(f => f.nome), ...S.lancamentos.filter(x => x.responsavel).map(x => x.responsavel)])];
    const ov = modal(id ? 'Editar sangria' : '💵 Sangria / retirada da gaveta', `<form id="fsg" class="form-grid">
        ${naGaveta != null ? `<p class="full small muted" style="margin:0">Dinheiro na gaveta: <b>${brl(naGaveta)}</b>. A sangria diminui esse valor, mas <b>não conta como despesa</b>.</p>` : ''}
        <label>Valor retirado * <input name="valor" inputmode="decimal" value="${moedaInput(l.valor)}" required placeholder="0,00"></label>
        <label>Data <input type="date" name="data" value="${l.data}" required></label>
        <label>Quem retirou <input name="resp" list="resp-l" value="${esc(l.responsavel || localStorage.getItem('gelo_conferente') || '')}" placeholder="Nome"><datalist id="resp-l">${nomes.map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
        <label>Para onde foi <input name="dest" list="dest-l" value="${esc(l.categoria || '')}" placeholder="Escolha ou digite"><datalist id="dest-l">${DESTINOS_SANGRIA.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
        <label class="full">Observação <input name="desc" value="${esc(l.descricao || '')}" placeholder="Ex.: guardado no cofre do escritório"></label></form>`,
      `${id ? '<button class="btn danger" id="exc">Excluir</button>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Lançar sangria</button>`);
    $('#ok', ov).onclick = () => {
      const fs = $('#fsg', ov), v = r2(num(fs.valor.value));
      if (v <= 0) return toast('Informe o valor retirado.', true);
      if (naGaveta != null && v > naGaveta && !confirm(`A sangria (${brl(v)}) é maior que o dinheiro na gaveta (${brl(naGaveta)}). Lançar mesmo assim?`)) return;
      const resp = fs.resp.value.trim();
      if (resp) localStorage.setItem('gelo_conferente', resp);
      const row = { tipo: 'sangria', valor: v, data: fs.data.value, forma: 'dinheiro', categoria: fs.dest.value.trim() || 'Outros', responsavel: resp || null, descricao: fs.desc.value.trim() || null };
      seguro(async () => { id ? await upd('lancamentos', id, row) : await add('lancamentos', row); fecharModal(); toast('Sangria lançada.'); refresh(); }, $('#ok', ov));
    };
    $('#exc', ov) && ($('#exc', ov).onclick = () => {
      if (!confirm('Excluir esta sangria? O valor volta para a gaveta.')) return;
      seguro(async () => { await del('lancamentos', id); fecharModal(); toast('Sangria excluída.'); refresh(); });
    });
  }

  function formLanc(id, tipo) {
    const l = id ? S.lancamentos.find(x => x.id === id) : { tipo, data: hoje(), forma: 'dinheiro' };
    const cats = [...new Set([...(l.tipo === 'entrada' ? CAT_ENTRADA : CAT_SAIDA), ...S.lancamentos.filter(x => x.tipo === l.tipo).map(x => x.categoria).filter(Boolean)])];
    const ov = modal(`${id ? 'Editar' : 'Nova'} ${l.tipo === 'entrada' ? 'entrada' : 'despesa / saída'}`, `<form id="fl" class="form-grid">
        <label>Valor * <input name="valor" inputmode="decimal" value="${moedaInput(l.valor)}" required placeholder="0,00"></label>
        <label>Data <input type="date" name="data" value="${l.data}" required></label>
        <label>Categoria <input name="cat" list="cats" value="${esc(l.categoria || '')}" placeholder="Escolha ou digite"><datalist id="cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
        <label>Forma ${formaPagHTML(l.forma)}</label>
        <label class="full">Descrição <input name="desc" value="${esc(l.descricao || '')}"></label></form>`,
      `${id ? '<button class="btn danger" id="exc">Excluir</button>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Salvar</button>`);
    $('#ok', ov).onclick = () => {
      const fl = $('#fl', ov), v = r2(num(fl.valor.value));
      if (v <= 0) return toast('Valor inválido.', true);
      const row = { tipo: l.tipo, valor: v, data: fl.data.value, categoria: fl.cat.value.trim() || 'Outros', forma: fl.forma.value, descricao: fl.desc.value.trim() || null };
      seguro(async () => { id ? await upd('lancamentos', id, row) : await add('lancamentos', row); fecharModal(); toast('Lançamento salvo.'); refresh(); }, $('#ok', ov));
    };
    $('#exc', ov) && ($('#exc', ov).onclick = () => {
      if (!confirm('Excluir este lançamento?')) return;
      seguro(async () => { await del('lancamentos', id); fecharModal(); toast('Lançamento excluído.'); refresh(); });
    });
  }

  // ================= PRODUTOS =================
  ROUTES.produtos = el => {
    const lista = [...S.produtos].sort((a, b) => (b.ativo !== false) - (a.ativo !== false) || porNome(a, b));
    el.innerHTML = `${banner()}
      <div class="page-head"><div><h1>Produtos</h1><div class="sub">O preço de venda é definido no cadastro de cada cliente</div></div>
        <div class="actions"><button class="btn primary" id="novo">+ Novo produto</button></div></div>
      <div class="card tbl-wrap"><table class="tbl cards"><thead><tr><th>Produto</th><th>Unidade</th><th class="num">Preço padrão</th><th>Situação</th><th></th></tr></thead>
        <tbody>${lista.map(p => `<tr><td data-label="Produto"><b>${esc(p.nome)}</b></td><td data-label="Unidade">${esc(p.unidade || '')}</td>
          <td data-label="Preço padrão" class="num">${Number(p.preco) ? brl(p.preco) : '<span class="muted">—</span>'}</td>
          <td data-label="Situação">${p.ativo === false ? '<span class="badge b-gray">inativo</span>' : '<span class="badge b-pago">ativo</span>'}</td>
          <td data-label=""><button class="btn sm" data-edit="${p.id}">Editar</button></td></tr>`).join('')
        || '<tr><td colspan="5" class="vazio">Nenhum produto.</td></tr>'}</tbody></table></div>
      <p class="small muted">O <b>preço padrão</b> é opcional: ele sugere o valor ao cadastrar um cliente novo e é usado quando o cliente ainda não tem preço próprio para o produto.</p>`;
    $('#novo', el).onclick = () => formProduto(null);
    $$('[data-edit]', el).forEach(b => b.onclick = () => formProduto(b.dataset.edit));
  };

  function formProduto(id) {
    const p = id ? S.produtos.find(x => x.id === id) : { unidade: 'saco', ativo: true };
    const ov = modal(id ? 'Editar produto' : 'Novo produto', `<form id="fpr" class="form-grid">
        <label class="full">Nome * <input name="nome" value="${esc(p.nome || '')}" required></label>
        <label>Unidade <input name="unidade" list="unids" value="${esc(p.unidade || '')}"><datalist id="unids"><option value="saco"><option value="kg"><option value="galão"><option value="un"><option value="fardo"></datalist></label>
        <label>Preço padrão (opcional) <input name="preco" inputmode="decimal" value="${moedaInput(p.preco)}" placeholder="0,00"></label>
        <label class="check full"><input type="checkbox" name="ativo" ${p.ativo === false ? '' : 'checked'}> Produto ativo (aparece no pedido)</label></form>`,
      `${id ? '<button class="btn danger" id="exc">Excluir</button>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Salvar</button>`);
    $('#ok', ov).onclick = () => {
      const f = $('#fpr', ov);
      if (!f.nome.value.trim()) return toast('Informe o nome.', true);
      const row = { nome: f.nome.value.trim(), unidade: f.unidade.value.trim() || null, preco: r2(num(f.preco.value)), ativo: f.ativo.checked };
      seguro(async () => { id ? await upd('produtos', id, row) : await add('produtos', row); fecharModal(); toast('Produto salvo.'); refresh(); }, $('#ok', ov));
    };
    $('#exc', ov) && ($('#exc', ov).onclick = () => {
      if (S.pedidos.some(x => (x.itens || []).some(i => i.produto_id === id))) return toast('Produto já usado em pedidos. Desmarque “ativo” em vez de excluir.', true);
      if (!confirm('Excluir este produto?')) return;
      seguro(async () => { await del('produtos', id); fecharModal(); toast('Produto excluído.'); refresh(); });
    });
  }

  // ================= RESUMO PARA WHATSAPP =================
  const n2 = v => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nomeCurto = nome => String(nome).replace(/^Gelo\s+/i, '');
  const plural = (nome, q) => {
    const s = nomeCurto(nome);
    return Number(q) === 1 ? s : s.replace(/\bCubo\b/, 'Cubos').replace(/\bEscama\b/, 'Escamas').replace(/\bGalão\b/, 'Galões').replace(/\bCaixa\b/, 'Caixas').replace(/\bSaco\b/, 'Sacos');
  };
  function tituloResumo(ini, fim) {
    const a = parse(ini), b = parse(fim);
    if (ini === fim) return `*RESUMO DO DIA ${dt(ini)}*`;
    const ultimoDia = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate();
    if (a.getDate() === 1 && b.getFullYear() === a.getFullYear() && b.getMonth() === a.getMonth() && b.getDate() === ultimoDia)
      return `*RESUMO DO MÊS DE ${a.toLocaleDateString('pt-BR', { month: 'long' }).toUpperCase()}${a.getFullYear() !== new Date().getFullYear() ? ' ' + a.getFullYear() : ''}*`;
    return `*RESUMO DE ${dt(ini)} A ${dt(fim)}*`;
  }
  function resumoTexto(ini, fim) {
    const inR = s => s >= ini && s <= fim;
    const todosPed = S.pedidos.filter(p => ehVenda(p) && inR(p.data));
    const vendas = todosPed.filter(p => !gratis(p));
    const MARCA = { bonificacao: 'BONIFICAÇÃO 🟤', doacao: 'DOAÇÃO ⚪' };
    const porCli = new Map();
    todosPed.forEach(p => {
      const k = (p.cliente_id || '_' + nomeCliente(p)) + '|' + (gratis(p) ? p.forma : '');
      if (!porCli.has(k)) porCli.set(k, { id: p.cliente_id, nome: nomeCliente(p), marca: MARCA[p.forma] || '', linhas: new Map(), total: 0 });
      const g = porCli.get(k);
      (p.itens || []).forEach(it => {
        const lk = it.nome + '|' + Number(it.preco) + (it.cota ? '|cota' : '');
        const l = g.linhas.get(lk) || { nome: it.nome, preco: Number(it.preco), q: 0, cota: !!it.cota };
        l.q = r2(l.q + Number(it.qtd)); g.linhas.set(lk, l);
        g.total = r2(g.total + Number(it.qtd) * Number(it.preco));
      });
    });
    const porta = clientePorta();
    const grupos = [...porCli.values()].sort((a, b) => ((a.id === porta?.id) - (b.id === porta?.id)) || b.total - a.total);
    const blocos = grupos.map(g => {
      const ls = [...g.linhas.values()].sort((a, b) => b.q * b.preco - a.q * a.preco);
      const precoUnico = new Set(ls.map(l => l.preco)).size === 1 ? ls[0].preco : null;
      let s = `• ${g.nome.toUpperCase()} = ${n2(g.total)}`;
      if (ls.some(l => l.cota)) s += ls.map(l => l.cota ? `\n${qtdFmt(l.q)} ${plural(l.nome, l.q)} (COTA 🎟️)` : `\n${qtdFmt(l.q)} ${plural(l.nome, l.q)} = ${n2(l.q * l.preco)} (${n2(l.preco)})`).join('');
      else if (ls.length === 1) s += `\n${qtdFmt(ls[0].q)} ${plural(ls[0].nome, ls[0].q)} (${n2(ls[0].preco)})`;
      else {
        if (precoUnico != null) s += ` (${n2(precoUnico)})`;
        s += ls.map(l => `\n${qtdFmt(l.q)} ${plural(l.nome, l.q)} = ${n2(l.q * l.preco)}${precoUnico == null ? ` (${n2(l.preco)})` : ''}`).join('');
      }
      if (g.marca) s += `\n${g.marca}`;
      const cred = g.id && !g.marca ? creditoCliente(g.id) : 0;
      if (cred > 0) s += `\nCRÉDITO 🟠 ${n2(cred)}`;
      const cli = g.id && clienteDe(g.id);
      if (cli && !g.marca) cotasDe(cli).forEach(q => s += `\n🎟️ COTA ${nomeCurto(nomeProduto(q.produto_id)).toUpperCase()}: ${textoCota(cli.id, q, fim).toUpperCase()}`);
      return s;
    });
    const pags = S.pagamentos.filter(p => inR(p.data) && p.forma !== 'credito');
    const porForma = f => soma(pags.filter(p => (p.forma || 'dinheiro') === f), p => p.valor);
    const totR = soma(pags, p => p.valor);
    const lanc = S.lancamentos.filter(l => inR(l.data));
    const entradas = soma(lanc.filter(l => l.tipo === 'entrada'), l => l.valor);
    const despesas = soma(lanc.filter(l => l.tipo === 'saida'), l => l.valor);
    const sangrias = soma(lanc.filter(l => l.tipo === 'sangria'), l => l.valor);
    const qtd = {};
    const cargas = cargasOutra(ini, fim);
    [...todosPed, ...cargas].forEach(p => (p.itens || []).forEach(it => { qtd[it.nome] = r2((qtd[it.nome] || 0) + Number(it.qtd)); }));
    const qCarga = {};
    cargas.forEach(p => p.itens.forEach(it => { qCarga[it.nome] = r2((qCarga[it.nome] || 0) + Number(it.qtd)); }));
    const cargaGelo = Object.entries(qCarga).filter(([n]) => /gelo/i.test(n)).sort((a, b) => b[1] - a[1]);
    const linhaCarga = cargaGelo.length ? [`🏭 CARGA P/ ${OUTRA().toUpperCase()} = ${qtdFmt(soma(cargaGelo, g => g[1]))} (já somada acima: ${cargaGelo.map(([n, q]) => `${qtdFmt(q)} ${plural(n, q)}`).join(', ')})`] : [];
    const totGr = f => soma(todosPed.filter(p => p.forma === f), p => p.total);
    const gelos = Object.entries(qtd).filter(([n]) => /gelo/i.test(n)).sort((a, b) => b[1] - a[1]);
    const outros = Object.entries(qtd).filter(([n]) => !/gelo/i.test(n)).sort((a, b) => b[1] - a[1]);
    const L = '------------------------------------------';
    return [
      tituloResumo(ini, fim), '',
      blocos.join('\n\n') || '(nenhuma venda no período)',
      '______________________________',
      `• TOTAL VENDIDO = ${n2(soma(vendas, p => p.total))}`,
      ...(totGr('bonificacao') > 0 ? [`🟤 BONIFICAÇÕES (sem cobrança) = ${n2(totGr('bonificacao'))}`] : []),
      ...(totGr('doacao') > 0 ? [`⚪ DOAÇÕES (sem cobrança) = ${n2(totGr('doacao'))}`] : []),
      `TOTAL DE RECEBIMENTO = ${n2(totR)}`,
      `🟢 DINHEIRO = ${n2(porForma('dinheiro'))}`,
      `🟣 PIX = ${n2(porForma('pix'))}`,
      `🔵 CARTÃO DÉBITO = ${n2(porForma('cartao'))}`,
      `🔴 CARTÃO CRÉDITO = ${n2(porForma('cartao_credito'))}`,
      ...(entradas > 0 ? [`➕ ENTRADAS EXTRAS = ${n2(entradas)}`] : []),
      L,
      `● TOTAL DE RECEBIMENTO (Com as despesas) = ${n2(totR + entradas - despesas)}`,
      L,
      `• TOTAL DE GELOS = ${qtdFmt(soma(gelos, g => g[1]))}`,
      ...gelos.map(([n, q]) => `▪︎ ${nomeCurto(n).toUpperCase()} = ${qtdFmt(q)}`),
      ...linhaCarga,
      ...(outros.length ? ['• OUTROS PRODUTOS', ...outros.map(([n, q]) => `▪︎ ${nomeCurto(n).toUpperCase()} = ${qtdFmt(q)}`)] : []),
      L,
      `🔴 TOTAL DE DESPESAS = ${n2(despesas)}`,
      ...(sangrias > 0 ? [`💵 SANGRIAS DA GAVETA = ${n2(sangrias)}`] : [])
    ].join('\n');
  }
  async function copiarTexto(txt) {
    try { await navigator.clipboard.writeText(txt); return true; }
    catch { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; }
  }
  function modalResumo(ini, fim) {
    const ov = modal('Resumo para WhatsApp', `
      <div class="form-grid" style="margin-bottom:12px">
        <label>De <input type="date" id="rs-ini" value="${ini}"></label><label>Até <input type="date" id="rs-fim" value="${fim}"></label></div>
      <textarea id="rs-txt" class="resumo-txt" readonly aria-label="Texto do resumo"></textarea>
      <p class="small muted" style="margin:8px 0 0">Valores por cliente = vendido no período. Recebimento = o que entrou de fato (Dinheiro, Pix, Cartão), inclusive fiado antigo pago no período.</p>`,
      '<button class="btn" id="rs-txt-dl">Baixar .txt</button><a class="btn" id="rs-wa" target="_blank" rel="noopener">Abrir no WhatsApp</a><button class="btn primary" id="rs-copiar">Copiar texto</button>', true);
    const gerar = () => {
      const a = $('#rs-ini', ov).value, b = $('#rs-fim', ov).value;
      const txt = resumoTexto(a, b < a ? a : b);
      $('#rs-txt', ov).value = txt;
      $('#rs-wa', ov).href = 'https://wa.me/?text=' + encodeURIComponent(txt);
    };
    $('#rs-ini', ov).onchange = gerar; $('#rs-fim', ov).onchange = gerar; gerar();
    $('#rs-copiar', ov).onclick = async () => toast(await copiarTexto($('#rs-txt', ov).value) ? 'Resumo copiado! Cole no WhatsApp.' : 'Não foi possível copiar. Selecione o texto e copie.', false);
    $('#rs-txt-dl', ov).onclick = () => baixarArquivo(`resumo_${$('#rs-ini', ov).value}_a_${$('#rs-fim', ov).value}.txt`, $('#rs-txt', ov).value, 'text/plain;charset=utf-8');
  }

  // ================= IMPRESSÃO =================
  const bobina = () => localStorage.getItem('gelo_bobina') === '58' ? 58 : 80;
  function imprimir(html, css, titulo) {
    const doc = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><base href="${new URL('.', location.href).href}"><title>${esc(titulo)}</title><style>${css}</style></head><body>${html}</body></html>`;
    window.__ultimaImpressao = doc;
    if (window.__semImprimir) return;
    const ifr = document.createElement('iframe');
    ifr.setAttribute('aria-hidden', 'true');
    ifr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(ifr);
    const d = ifr.contentDocument; d.open(); d.write(doc); d.close();
    const disparar = () => { ifr.contentWindow.focus(); ifr.contentWindow.print(); setTimeout(() => ifr.remove(), 60000); };
    Promise.all([...d.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => setTimeout(disparar, 200));
  }
  const agoraTxt = () => new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

  function imprimirCupom(id) {
    const p = S.pedidos.find(x => x.id === id); if (!p) return;
    const c = clienteDe(p.cliente_id), i = c ? infoCliente(c.id) : null;
    const st = statusDe(p), w = bobina();
    const situacao = SEM_COBRANCA[st] ? `${SEM_COBRANCA[st].toUpperCase()} · SEM COBRANÇA` : st === 'pago' ? 'PAGO' : st === 'credito' ? `PAGO (crédito ${brl(-saldoDe(p))})`
      : st === 'parcial' ? `PAGO PARCIAL · falta ${brl(saldoDe(p))}` : st === 'vencido' ? `EM ATRASO · ${brl(saldoDe(p))}` : `A PAGAR · ${brl(saldoDe(p))}`;
    const formas = formasPagas(p).map(f => FORMA_LBL[f]).join(' + ');
    const outros = i ? r2(i.deve - Math.max(0, saldoDe(p))) : 0;
    const html = `<div class="cupom">
      <div class="c"><img class="logo" src="img/logo-termica.png" onerror="this.remove()" alt=""><div class="emp">${esc(EMPRESA())}</div></div>
      <div class="c big">PEDIDO Nº ${numPedido(p)}</div>
      <div class="c">${dt(p.data)} · impresso ${agoraTxt()}</div><hr>
      <div><b>Cliente:</b> ${esc(nomeCliente(p))}</div>
      ${c?.telefone ? `<div><b>Tel.:</b> ${esc(c.telefone)}</div>` : ''}
      ${p.tipo === 'entrega' && c?.endereco ? `<div><b>End.:</b> ${esc(c.endereco)}</div>` : ''}
      <div><b>Tipo:</b> ${TIPOS[p.tipo]}</div>
      ${p.tipo === 'entrega' && (p.motorista_id || p.veiculo_id) ? `<div><b>Motorista:</b> ${esc(motoristaDe(p.motorista_id)?.nome || '—')} ${veiculoDe(p.veiculo_id) ? '· ' + esc(veiculoDe(p.veiculo_id).placa) : ''}</div>` : ''}
      <hr>
      ${(p.itens || []).map(it => `<div class="it">${esc(it.nome)}</div><div class="l"><span>${qtdFmt(it.qtd)} x ${it.cota ? 'COTA' : brl(it.preco)}</span><span>${brl(it.qtd * it.preco)}</span></div>`).join('')}
      <hr><div class="l tot"><span>TOTAL</span><span>${brl(p.total)}</span></div><hr>
      <div><b>Pagamento:</b> ${FORMAS[p.forma]}${formas && p.forma === 'prazo' ? ` (pago: ${formas})` : ''}</div>
      ${p.vencimento ? `<div><b>Vencimento:</b> ${dt(p.vencimento)}</div>` : ''}
      <div class="c sit">${situacao}</div>
      ${outros > 0 ? `<div>Outros valores em aberto: <b>${brl(outros)}</b></div>` : ''}
      ${i && i.credito > 0 ? `<div>Crédito do cliente: <b>${brl(i.credito)}</b></div>` : ''}
      ${p.observacoes ? `<div><b>Obs.:</b> ${esc(p.observacoes)}</div>` : ''}
      <div class="ass">_______________________________<br>Assinatura / recebido por</div>
      <div class="c">Obrigado pela preferência!</div></div>`;
    const css = `@page{size:${w}mm auto;margin:0}*{box-sizing:border-box}
      body{margin:0;font-family:Arial,Helvetica,sans-serif;font-size:${w === 58 ? 11 : 12.5}px;color:#000;line-height:1.35}
      .cupom{width:${w}mm;padding:3mm ${w === 58 ? 2 : 4}mm 6mm}
      .c{text-align:center}.logo{max-width:${w === 58 ? 28 : 36}mm;max-height:22mm;object-fit:contain;display:block;margin:0 auto 2px}
      .emp{font-weight:800;font-size:1.25em}.big{font-weight:800;font-size:1.2em;margin-top:4px}
      hr{border:0;border-top:1px dashed #000;margin:6px 0}.l{display:flex;justify-content:space-between;gap:6px}
      .it{font-weight:700;margin-top:3px}.tot{font-size:1.4em;font-weight:800}
      .sit{font-weight:800;border:1.5px solid #000;padding:4px;margin:6px 0;font-size:1.05em}
      .ass{text-align:center;margin:26px 0 8px}`;
    imprimir(html, css, `Pedido ${numPedido(p)}`);
  }

  const entregasPeriodo = (ini, fim, motId) => S.pedidos.filter(p => p.tipo === 'entrega' && p.data >= ini && p.data <= fim && (!motId || p.motorista_id === motId));
  const tituloPeriodo = (ini, fim) => {
    if (ini === fim) return `${diaSemana(ini)}, ${dt(ini)}`;
    const a = parse(ini), b = parse(fim);
    if (a.getDate() === 1 && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() && b.getDate() === new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate())
      return `${a.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })} (${dt(ini)} a ${dt(fim)})`;
    return `${dt(ini)} a ${dt(fim)}`;
  };
  // Relatório de rota de vários dias: prestação de contas por motorista
  function rotaPeriodoHTML(ini, fim, motId, detalhado) {
    const ent = entregasPeriodo(ini, fim, motId)
      .sort((a, b) => a.data.localeCompare(b.data) || String(a.criado_em || '').localeCompare(String(b.criado_em || '')));
    const ids = motId ? [motId] : [...new Set(ent.map(p => p.motorista_id || ''))];
    const ordemProd = S.produtos.slice().sort(porNome).map(p => p.nome);
    return ids.map(mid => {
      const ps = ent.filter(p => (p.motorista_id || '') === mid);
      if (!ps.length) return '';
      const m = motoristaDe(mid);
      const placas = [...new Set(ps.map(p => nomeVeiculo(veiculoDe(p.veiculo_id))).filter(Boolean))];
      const prods = [...new Set([...ordemProd, ...ps.flatMap(p => (p.itens || []).map(i => i.nome))])].filter(n => ps.some(p => (p.itens || []).some(i => i.nome === n)));
      const q = (lista, n) => lista.reduce((s, p) => s + soma((p.itens || []).filter(i => i.nome === n), i => i.qtd), 0);
      const cobravel = p => !!FORMAS_PAG[p.forma];
      const dias = [...new Set(ps.map(p => p.data))];
      const linhaDia = (rot, lista) => `<td class="n">${lista.length}</td>${prods.map(n => `<td class="n">${q(lista, n) ? qtdFmt(q(lista, n)) : '–'}</td>`).join('')}
        <td class="n">${brl(soma(lista, p => p.total))}</td><td class="n">${brl(soma(lista.filter(cobravel), p => p.total))}</td><td class="n">${brl(soma(lista.filter(p => p.forma === 'prazo'), p => p.total))}</td>`;
      const porForma = f => soma(ps.filter(p => p.forma === f), p => p.total);
      return `<section class="pagina">
        <header><div class="marca"><img src="img/logo.png" onerror="this.remove()" alt=""><div><div class="emp">${esc(EMPRESA())}</div><div class="tit">RELATÓRIO DE ROTA · PERÍODO</div></div></div>
          <div class="info"><div><b>Período:</b> ${tituloPeriodo(ini, fim)}</div><div><b>Motorista:</b> ${esc(m?.nome || 'Sem motorista definido')}</div>
          <div><b>Veículo:</b> ${esc(placas.join(' / ') || '—')}</div><div class="muted">Impresso em ${agoraTxt()}</div></div></header>
        <div class="kpis4">
          <div><span>Entregas</span><b>${ps.length}</b><small>em ${dias.length} dia(s) trabalhado(s)</small></div>
          <div><span>Valor entregue</span><b>${brl(soma(ps, p => p.total))}</b><small>média ${brl(soma(ps, p => p.total) / dias.length)} por dia</small></div>
          <div><span>A cobrar na entrega</span><b>${brl(soma(ps.filter(cobravel), p => p.total))}</b><small>${Object.keys(FORMAS_PAG).map(k => `${FORMAS_PAG[k]} ${brl(porForma(k))}`).join(' · ')}</small></div>
          <div><span>A prazo (não cobrar na hora)</span><b>${brl(porForma('prazo'))}</b><small>+ bonificação/doação ${brl(soma(ps.filter(gratis), p => p.total))}</small></div>
        </div>
        <div class="carga"><b>Entregue a clientes no período:</b> ${prods.map(n => `<span>${qtdFmt(q(ps, n))} × ${esc(n)}</span>`).join('')}</div>
        ${(() => {
          const tr = S.transferencias.filter(t => t.data >= ini && t.data <= fim && (t.motorista_id || '') === mid);
          if (!tr.length) return '';
          const tot = {}; tr.forEach(t => (t.itens || []).forEach(i => { tot[i.nome] = r2((tot[i.nome] || 0) + Number(i.qtd)); }));
          return `<div class="carga"><b>Viagens entre fábricas (${tr.length}):</b> ${Object.entries(tot).map(([n, v]) => `<span>${qtdFmt(v)} × ${esc(n)}</span>`).join('')}<span class="tot">${tr.filter(t => t.sentido === 'envio').length} ida(s) para ${esc(OUTRA())} · ${tr.filter(t => t.sentido !== 'envio').length} volta(s)</span></div>`;
        })()}
        <h3>Resumo por dia</h3>
        <table><thead><tr><th>Dia</th><th class="n">Entregas</th>${prods.map(n => `<th class="n">${esc(nomeCurto(n))}</th>`).join('')}<th class="n">Valor</th><th class="n">A cobrar</th><th class="n">A prazo</th></tr></thead>
          <tbody class="compacto">${dias.map(d => `<tr><td>${dt(d)} <span class="muted">${diaSemana(d).slice(0, 3)}</span></td>${linhaDia(d, ps.filter(p => p.data === d))}</tr>`).join('')}</tbody>
          <tfoot><tr><td>Total</td>${linhaDia('', ps)}</tr></tfoot></table>
        ${detalhado ? `<h3>Todas as entregas</h3>
        <table><thead><tr><th>Data</th><th>Pedido</th><th>Cliente</th><th>Itens</th><th class="n">Valor</th><th>Pagamento</th><th>Situação hoje</th></tr></thead>
          <tbody class="compacto">${ps.map(p => `<tr><td>${dt(p.data)}</td><td>${numPedido(p)}</td><td><b>${esc(nomeCliente(p))}</b></td>
            <td>${esc(resumoItens(p))}</td><td class="n">${brl(p.total)}</td><td>${FORMAS[p.forma]}${p.forma === 'prazo' ? ` · vence ${dt(p.vencimento)}` : ''}</td><td>${STATUS[statusDe(p)]}${saldoDe(p) > 0 ? ` · falta ${brl(saldoDe(p))}` : ''}</td></tr>`).join('')}</tbody></table>` : ''}
        <div class="assin"><div>_____________________________<br>Motorista</div><div>_____________________________<br>Conferido por</div></div>
      </section>`;
    }).join('');
  }

  function rotaHTML(data, motId) {
    const ent = S.pedidos.filter(p => p.tipo === 'entrega' && p.data === data)
      .sort((a, b) => String(a.criado_em || '').localeCompare(String(b.criado_em || '')) || (Number(a.numero) || 0) - (Number(b.numero) || 0));
    const ids = motId ? [motId] : [...new Set(ent.map(p => p.motorista_id || ''))];
    return ids.map(mid => {
      const ps = ent.filter(p => (p.motorista_id || '') === mid);
      if (!ps.length) return '';
      const m = motoristaDe(mid);
      const placas = [...new Set(ps.map(p => nomeVeiculo(veiculoDe(p.veiculo_id))).filter(Boolean))];
      const carga = {};
      ps.forEach(p => (p.itens || []).forEach(it => { carga[it.nome] = (carga[it.nome] || 0) + Number(it.qtd); }));
      const ordemP = S.produtos.slice().sort(porNome).map(p => p.nome);
      const prods = [...new Set([...ordemP, ...Object.keys(carga)])].filter(n => carga[n]);
      const cobrar = zeroFormas(); let aPrazo = 0, semCob = 0, peloCred = 0;
      ps.forEach(p => { if (FORMAS_PAG[p.forma]) cobrar[p.forma] = r2(cobrar[p.forma] + Number(p.total)); else if (p.forma === 'prazo') aPrazo += Number(p.total); else if (p.forma === 'credito') peloCred += Number(p.total); else semCob += Number(p.total); });
      const totCobrar = soma(Object.keys(FORMAS_PAG), k => cobrar[k]);
      return `<section class="pagina">
        <header><div class="marca"><img src="img/logo.png" onerror="this.remove()" alt=""><div><div class="emp">${esc(EMPRESA())}</div><div class="tit">RELATÓRIO DE ROTA</div></div></div>
          <div class="info"><div><b>Data:</b> ${diaSemana(data)}, ${dt(data)}</div><div><b>Motorista:</b> ${esc(m?.nome || 'Sem motorista definido')}</div>
          <div><b>Veículo:</b> ${esc(placas.join(' / ') || '—')}</div><div class="muted">Impresso em ${agoraTxt()}</div></div></header>
        <div class="carga"><b>Carregamento do dia:</b> ${prods.map(n => `<span><b>${qtdFmt(carga[n])}</b> × ${esc(n)}</span>`).join('')}<span class="tot">${ps.length} entrega(s)</span></div>
        <table class="rota-dia"><thead><tr><th class="c">#</th><th>Cliente</th>${prods.map(n => `<th class="n q">${esc(nomeCurto(n))}</th>`).join('')}<th class="n">Valor</th><th>Pagamento</th><th class="n">Cobrar</th><th class="n">Débito anterior</th></tr></thead>
        <tbody class="compacto">${ps.map((p, k) => {
          const c = clienteDe(p.cliente_id), i = c ? infoCliente(c.id) : null;
          const ant = i ? r2(i.deve - Math.max(0, saldoDe(p))) : 0;
          const qp = n => soma((p.itens || []).filter(it => it.nome === n), it => it.qtd);
          const sub = [c?.endereco, c?.telefone].filter(Boolean).map(esc).join(' · ');
          return `<tr><td class="c">${k + 1}</td>
            <td><b>${esc(nomeCliente(p))}</b> <span class="muted">nº ${numPedido(p)}</span>${sub ? `<div class="sub">${sub}</div>` : ''}${p.observacoes ? `<div class="sub"><i>Obs.: ${esc(p.observacoes)}</i></div>` : ''}</td>
            ${prods.map(n => `<td class="n q">${qp(n) ? `<b>${qtdFmt(qp(n))}</b>` : '<span class="muted">–</span>'}</td>`).join('')}
            <td class="n">${brl(p.total)}</td>
            <td>${p.forma === 'prazo' ? `A prazo <span class="muted">· vence ${dt(p.vencimento).slice(0, 5)}</span>` : FORMAS[p.forma]}</td>
            <td class="n"><b>${FORMAS_PAG[p.forma] ? brl(p.total) : '—'}</b></td>
            <td class="n">${ant > 0 ? `<b>${brl(ant)}</b>${i.vencido > 0 ? '<div class="alerta">inadimplente</div>' : ''}` : '—'}</td></tr>`;
        }).join('')}</tbody>
        <tfoot><tr><td></td><td>Total</td>${prods.map(n => `<td class="n q">${qtdFmt(carga[n])}</td>`).join('')}<td class="n">${brl(soma(ps, p => p.total))}</td><td></td><td class="n">${brl(totCobrar)}</td><td></td></tr></tfoot></table>
        <div class="resumo">
          <div class="box"><b>A cobrar na rota</b>${Object.keys(FORMAS_PAG).map(k => `<div>${FORMAS_PAG[k]}: ${brl(cobrar[k])}</div>`).join('')}<div>A prazo (não cobrar): ${brl(aPrazo)}</div>${peloCred > 0 ? `<div>Pago com crédito do cliente (não cobrar): ${brl(peloCred)}</div>` : ''}${semCob > 0 ? `<div>Bonificação/doação (não cobrar): ${brl(semCob)}</div>` : ''}</div>
          <div class="box"><b>Controle do veículo</b><div>Saída: ____:____ &nbsp; Retorno: ____:____</div><div>KM inicial: __________ &nbsp; KM final: __________</div></div>
          <div class="box"><b>Prestação de contas</b><div>Dinheiro entregue: R$ ______________</div><div>Débitos anteriores recebidos: R$ ________</div><div>Ocorrências: _______________________</div></div>
        </div>
        <div class="assin"><div>_____________________________<br>Motorista</div><div>_____________________________<br>Conferido por</div></div>
      </section>`;
    }).join('');
  }
  const CSS_ROTA = `@page{size:A4;margin:11mm}*{box-sizing:border-box}
    body{margin:0;font-family:Arial,Helvetica,sans-serif;font-size:10.5px;color:#111}
    .pagina{page-break-after:always}.pagina:last-child{page-break-after:auto}
    header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0a2540;padding-bottom:8px;margin-bottom:8px}
    .marca{display:flex;gap:10px;align-items:center}.marca img{width:52px;height:52px;object-fit:contain}
    .emp{font-size:18px;font-weight:800;color:#0a2540}.tit{font-size:13px;font-weight:700;letter-spacing:.08em}
    .info{text-align:right;line-height:1.5}.muted{color:#666}
    .carga{background:#eef3f8;border-radius:6px;padding:6px 8px;margin-bottom:8px;display:flex;flex-wrap:wrap;gap:4px 14px}
    .carga .tot{margin-left:auto;font-weight:700}
    table{width:100%;border-collapse:collapse}th,td{border:1px solid #9aa7b5;padding:5px 5px;vertical-align:top;text-align:left}
    th{background:#0a2540;color:#fff;font-size:9.5px;text-transform:uppercase}td.n,th.n{text-align:right;white-space:nowrap}
    td.ass,th.ass{width:24%}tbody tr{height:46px;page-break-inside:avoid}tfoot td{font-weight:800;background:#eef3f8}
    .alerta{color:#b42318;font-weight:700;font-size:9px}
    .resumo{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
    .box{border:1px solid #9aa7b5;border-radius:6px;padding:7px;line-height:1.9}
    .assin{display:flex;justify-content:space-around;margin-top:34px;text-align:center}
    h3{font-size:12px;margin:12px 0 6px;color:#0a2540;text-transform:uppercase;letter-spacing:.05em}
    .rota-dia td{vertical-align:middle;padding:6px 6px}.rota-dia tbody tr:nth-child(even) td{background:#f6f9fc}
    .rota-dia td.c,.rota-dia th.c{width:26px;text-align:center}.rota-dia th.q,.rota-dia td.q{width:58px;text-align:center}
    .rota-dia .sub{font-size:9.5px;color:#555;margin-top:2px}.rota-dia td.q b{font-size:12px}
    .rota-dia{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    tbody.compacto tr{height:auto}
    .kpis4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px}
    .kpis4>div{border:1px solid #9aa7b5;border-radius:6px;padding:7px}.kpis4 span{display:block;font-size:9px;text-transform:uppercase;color:#555}
    .kpis4 b{display:block;font-size:15px;margin:2px 0}.kpis4 small{color:#555}
    thead{display:table-header-group}`;

  function modalRota(dataIni, motIni, dataFim) {
    const mots = [...S.motoristas].sort(porNome);
    const ini0 = dataIni || hoje(), fim0 = dataFim && dataFim >= ini0 ? dataFim : ini0;
    let tipo = ini0 === fim0 ? 'dia' : 'periodo';
    const TIPOS_R = [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['periodo', 'Escolher período']];
    const ov = modal('Relatório de rota (A4)', `<form id="fro" class="form-grid">
        <div class="full"><label>Relatório de</label><div class="seg" id="ro-tipo">${TIPOS_R.map(([k, l]) => `<button type="button" class="btn ${tipo === k ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div></div>
        <label id="ro-l-ini">Data <input type="date" name="ini" value="${ini0}"></label>
        <label id="ro-l-fim">Até <input type="date" name="fim" value="${fim0}"></label>
        <label class="full">Motorista <select name="mot"><option value="">Todos (uma folha por motorista)</option>${mots.map(m => `<option value="${m.id}" ${m.id === motIni ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></label>
        <label class="check full" id="ro-l-det"><input type="checkbox" name="det"> Incluir a lista de todas as entregas (além do resumo por dia)</label>
        <p class="full small" id="ro-info" style="margin:0"></p></form>`,
      '<button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Imprimir rota</button>');
    const fr = $('#fro', ov);
    const ajustar = () => {
      const base = fr.ini.value || hoje(), d = parse(base);
      if (tipo === 'dia') fr.fim.value = base;
      if (tipo === 'semana') { const s = inicioSemana(base); fr.ini.value = s; fr.fim.value = addDias(s, 6); }
      if (tipo === 'mes') { fr.ini.value = ymd(new Date(d.getFullYear(), d.getMonth(), 1)); fr.fim.value = ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)); }
      if (fr.fim.value < fr.ini.value) fr.fim.value = fr.ini.value;
      $('#ro-l-fim', ov).hidden = tipo === 'dia';
      $('#ro-l-ini', ov).firstChild.textContent = tipo === 'dia' ? 'Data ' : tipo === 'semana' ? 'Um dia da semana ' : tipo === 'mes' ? 'Um dia do mês ' : 'De ';
      $('#ro-l-det', ov).hidden = fr.ini.value === fr.fim.value;
      if (tipo === 'semana' && !fr.det.dataset.mexeu) fr.det.checked = true;
      if (tipo === 'mes' && !fr.det.dataset.mexeu) fr.det.checked = false;
      info();
    };
    const info = () => {
      const ps = entregasPeriodo(fr.ini.value, fr.fim.value, fr.mot.value);
      const nMot = new Set(ps.map(p => p.motorista_id || '')).size;
      $('#ro-info', ov).innerHTML = ps.length ? `${tituloPeriodo(fr.ini.value, fr.fim.value)}: <b>${ps.length}</b> entrega(s)${fr.mot.value ? '' : ` em <b>${nMot}</b> folha(s)`} · total ${brl(soma(ps, p => p.total))}` : '<span class="neg">Nenhuma entrega neste período.</span>';
      $('#ok', ov).disabled = !ps.length;
    };
    $$('#ro-tipo button', ov).forEach(b => b.onclick = () => { tipo = b.dataset.v; $$('#ro-tipo button', ov).forEach(x => x.classList.toggle('on', x === b)); ajustar(); });
    fr.ini.onchange = ajustar; fr.fim.onchange = () => { if (tipo !== 'periodo') { tipo = 'periodo'; $$('#ro-tipo button', ov).forEach(x => x.classList.toggle('on', x.dataset.v === 'periodo')); } ajustar(); };
    fr.mot.onchange = info; fr.det.onchange = () => { fr.det.dataset.mexeu = '1'; };
    ajustar();
    $('#ok', ov).onclick = () => {
      const a = fr.ini.value, b = fr.fim.value;
      const html = a === b ? rotaHTML(a, fr.mot.value) : rotaPeriodoHTML(a, b, fr.mot.value, fr.det.checked);
      imprimir(html, CSS_ROTA, a === b ? `Rota ${dt(a)}` : `Rota ${dt(a)} a ${dt(b)}`); fecharModal();
    };
  }

  // ================= MENU / BACKUP =================
  ROUTES.mais = el => {
    el.innerHTML = `${banner()}
      <div class="page-head"><h1>Menu</h1></div>
      <div class="menu-list">
        <a href="#/pendencias">${ico('clock')}Pendências e relatório de cobrança</a>
        <a href="#/clientes">${ico('clientes')}Clientes e preços</a>
        <a href="#/carregamento">${ico('carregamento')}Carregamento (quem carregou o quê)</a>
        <a href="#/funcionarios">${ico('funcionarios')}Funcionários e prestação de contas</a>
        <a href="#/cotas">${ico('cotas')}Cotas de produto (crédito em sacos)</a>
        <a href="#/motoristas">${ico('motoristas')}Motoristas e veículos</a>
        <a href="#/fabricas">${ico('fabricas')}Entre fábricas (Mesquita)</a>
        <a href="#/caixa">${ico('caixa')}Caixa e despesas</a>
        <a href="#/produtos">${ico('produtos')}Produtos</a>
        <button id="m-rota">${ico('motoristas')}Imprimir relatório de rota (A4)</button>
        ${'Notification' in window ? `<button id="m-notif">${ico('check')}${Notification.permission === 'granted' ? 'Notificações ativadas ✓ (toque para testar)' : 'Ativar notificações neste aparelho'}</button>` : ''}
        <p class="small muted" style="margin:10px 4px">Versão do app: <b>${esc((window.APP_CONFIG || {}).VERSAO_APP || 'desconhecida')}</b></p>
        <label class="menu-cfg">${ico('pedidos')}<span>Impressora térmica: largura da bobina</span>
          <select id="bobina"><option value="80" ${bobina() === 80 ? 'selected' : ''}>80 mm</option><option value="58" ${bobina() === 58 ? 'selected' : ''}>58 mm</option></select></label>
        <button id="bkp">${ico('backup')}Baixar backup completo (arquivo)</button>
        <button id="imp">${ico('backup')}Restaurar / importar backup</button>
        ${DB.mode === 'local' ? `<button id="imp-sub">${ico('backup')}Substituir tudo por um backup (modo demonstração)</button>` : ''}
        ${DB.mode === 'supabase' ? `<button id="sair">${ico('sair')}Sair da conta</button>` : ''}
      </div>
      <p class="small muted" style="margin-top:16px">Modo: <b>${DB.mode === 'supabase' ? 'Online (Supabase)' : 'Demonstração (só neste navegador)'}</b>.
        Registros: ${S.pedidos.length} pedidos, ${S.clientes.length} clientes, ${S.motoristas.length} motoristas, ${S.pagamentos.length} pagamentos, ${S.lancamentos.length} lançamentos, ${S.transferencias.length} movimentações entre fábricas.</p>
      <input type="file" id="arq" accept="application/json" hidden>`;
    $('#bkp', el).onclick = () => {
      const dados = { versao: 3, gerado_em: new Date().toISOString(), ...Object.fromEntries(TABLES.map(t => [t, S[t]])) };
      baixarArquivo(`backup_gelo_vitoria_${hoje()}.json`, JSON.stringify(dados, null, 1), 'application/json');
    };
    $('#m-rota', el).onclick = () => modalRota(hoje());
    $('#m-notif', el) && ($('#m-notif', el).onclick = async () => {
      if (Notification.permission === 'denied') return toast('As notificações foram bloqueadas. Libere nas configurações do navegador (cadeado ao lado do endereço).', true);
      if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') return toast('Notificações não autorizadas.', true);
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      const op = { body: 'Pronto! Este aparelho vai avisar quando o outro lançar pagamentos e pedidos.', icon: 'img/icon-192.png' };
      reg ? reg.showNotification('🧊 Gelo Vitória', op) : new Notification('🧊 Gelo Vitória', op);
      refresh();
    });
    $('#bobina', el).onchange = e => { localStorage.setItem('gelo_bobina', e.target.value); toast(`Bobina de ${e.target.value} mm salva neste aparelho.`); };
    let substituir = false;
    $('#imp', el).onclick = () => { substituir = false; $('#arq', el).click(); };
    $('#imp-sub', el) && ($('#imp-sub', el).onclick = () => { substituir = true; $('#arq', el).click(); });
    $('#arq', el).onchange = e => {
      const file = e.target.files[0]; e.target.value = ''; if (!file) return;
      file.text().then(txt => {
        let d; try { d = JSON.parse(txt); } catch { return toast('Arquivo inválido.', true); }
        if (!['produtos', 'clientes', 'pedidos', 'pagamentos', 'lancamentos'].every(t => Array.isArray(d[t]))) return toast('Este arquivo não é um backup do sistema.', true);
        if (substituir) {
          if (!confirm(`APAGAR todos os dados deste navegador e carregar o backup (${d.pedidos.length} pedidos, ${d.clientes.length} clientes)? Isso não pode ser desfeito.`)) return;
          return seguro(async () => { TABLES.forEach(t => DB.replaceLocal(t, d[t] || [])); await carregar(); toast('Dados substituídos pelo backup.'); go('fechamento'); });
        }
        if (!confirm(`Importar ${d.pedidos.length} pedidos e ${d.clientes.length} clientes? Registros com o mesmo código serão substituídos.`)) return;
        seguro(async () => { for (const t of TABLES) await DB.upsertMany(t, d[t] || []); await carregar(); toast('Backup importado.'); refresh(); });
      });
    };
    $('#sair', el) && ($('#sair', el).onclick = async () => { await DB.logout(); location.reload(); });
  };

  // ================= Inicialização =================
  // Só no computador de desenvolvimento (localhost) e no modo demonstração:
  // abrir #/carregar-teste substitui os dados deste navegador pelo arquivo de teste de outubro.
  ROUTES['carregar-teste'] = async el => {
    const local = ['localhost', '127.0.0.1'].includes(location.hostname);
    if (DB.mode !== 'local' || !local) { el.innerHTML = '<p class="vazio">Disponível só no modo demonstração, no computador local.</p>'; return; }
    el.innerHTML = '<p class="vazio">Carregando dados de teste de outubro…</p>';
    try {
      const r = await fetch('__teste/outubro.json', { cache: 'no-store' });
      if (!r.ok) throw new Error('arquivo de teste não encontrado');
      const d = await r.json();
      TABLES.forEach(t => DB.replaceLocal(t, d[t] || []));
      await carregar();
      Object.assign(F.fech, { atalho: '', ini: '2026-10-01', fim: '2026-10-31', agrupar: 'total' });
      ['ped', 'caixa', 'mot', 'fab', 'rec', 'cli'].forEach(k => Object.assign(F[k], { atalho: '', ini: '2026-10-01', fim: '2026-10-31' }));
      history.replaceState(null, '', '#/fechamento'); render();
      toast(`Teste de outubro carregado: ${d.pedidos.length} pedidos, ${d.clientes.length} clientes.`);
    } catch (e) { console.error(e); el.innerHTML = `<p class="vazio">Não consegui carregar o teste: ${esc(e.message)}</p>`; }
  };

  async function iniciarApp() {
    $('#login').hidden = true;
    $('#boot').hidden = false;
    await carregar();
    $('#boot').hidden = true; $('#app').hidden = false;
    $('#empresa').textContent = EMPRESA();
    document.title = `${EMPRESA()} · Gestão`;
    $('#side-foot').innerHTML = DB.mode === 'supabase'
      ? `<span><span class="dot"></span>Online</span><button class="btn sm" id="logout">Sair</button>` : '<span>Modo demonstração</span>';
    $('#logout') && ($('#logout').onclick = async () => { await DB.logout(); location.reload(); });
    montarNav();
    window.addEventListener('hashchange', () => render());
    render();
    iniciarTempoReal();
  }

  async function boot() {
    try {
      DB.init();
      const sess = await DB.session();
      if (sess) return await iniciarApp();
      $('#boot').hidden = true; $('#login').hidden = false;
      $('#login-form').onsubmit = async e => {
        e.preventDefault();
        const f = e.target, btn = $('button', f); btn.disabled = true; $('#login-erro').textContent = '';
        try { await DB.login(f.email.value.trim(), f.senha.value); await iniciarApp(); }
        catch (err) { $('#login-erro').textContent = err.message; }
        finally { btn.disabled = false; }
      };
    } catch (e) {
      console.error(e);
      $('#boot').textContent = 'Erro ao iniciar: ' + (e.message || e);
    }
  }
  boot();
})();
