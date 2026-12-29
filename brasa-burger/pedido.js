// Motor da hamburgueria: dados da casa, carrinho, lanche personalizado, entrega, cupom e pedido pelo WhatsApp.
// Não precisa editar: o que muda por cliente está em config.js e cardapio.js.
(() => {
  const base = window.CONFIG, q = new URLSearchParams(base.demo ? location.search : ""); // só a demonstração aceita dados pelo link
  const limpo = (v, n) => (v || "").replace(/\s+/g, " ").trim().slice(0, n);
  const cfg = { ...base };
  const sistema = !!(base.demo && base.sistema && window.Loja); // pedido entra no sistema da casa (painel), em vez de só ir ao WhatsApp
  if (sistema) Loja.abre(cfg.nome);
  if (limpo(q.get("nome"), 40)) cfg.nome = limpo(q.get("nome"), 40);
  if (limpo(q.get("cidade"), 40)) { cfg.cidade = limpo(q.get("cidade"), 40); cfg.endereco = "Seu endereço aqui"; }
  if (q.get("zap")) cfg.whatsapp = q.get("zap");
  cfg.whatsapp = (cfg.whatsapp || "").replace(/\D/g, "").slice(0, 15);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, props = {}, ...filhos) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "innerHTML") n.innerHTML = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k in n && typeof v !== "string") n[k] = v;
      else n.setAttribute(k === "classe" ? "class" : k, v);
    }
    n.append(...filhos.flat().filter((f) => f != null && f !== false));
    return n;
  };
  const fmt = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const lanche = (id) => LANCHES.find((l) => l.id === id);
  const extra = (id) => EXTRAS.find((x) => x.id === id);
  const acomp = (id) => ACOMP.find((x) => x.id === id);
  const bebida = (id) => BEBIDAS.find((x) => x.id === id);
  const aceitaDuplo = (l) => l.duplo !== false;

  // ---------- textos da casa ----------
  $$("[data-cfg]").forEach((n) => { n.textContent = cfg[n.dataset.cfg] ?? ""; });
  document.title = `${cfg.nome} | ${cfg.titulo}`;
  const minutos = (h) => { const [a, b] = h.split(":").map(Number); return a * 60 + (b || 0); };
  function aberto(d = new Date()) {
    const agora = d.getHours() * 60 + d.getMinutes(), ini = minutos(cfg.abre);
    let fim = minutos(cfg.fecha); if (fim <= ini) fim += 1440;
    const ontem = (d.getDay() + 6) % 7;
    return (cfg.dias.includes(d.getDay()) && agora >= ini && agora < fim) || (cfg.dias.includes(ontem) && agora + 1440 < fim);
  }
  $$("[data-status]").forEach((n) => {
    const a = aberto(); n.dataset.status = a ? "aberto" : "fechado";
    n.textContent = a ? `Aberto até ${cfg.fecha}` : `Abre às ${cfg.abre}`;
  });

  // ---------- carrinho ----------
  const chave = "pedido:" + location.pathname + ":" + cfg.nome;
  const valido = (i) => i.q > 0 && (i.ac ? !!acomp(i.ac) : i.bebida ? !!bebida(i.bebida)
    : !!lanche(i.l) && (i.extras || []).every(extra) && (!i.duplo || aceitaDuplo(lanche(i.l))));
  let itens = [];
  try { itens = (JSON.parse(localStorage.getItem(chave)) || []).filter(valido); } catch { itens = []; }
  let entrega = "entrega", local = "";
  const BAIRROS = cfg.bairros || [];
  try { local = sessionStorage.getItem(chave + ":bairro") || ""; } catch { /* sem armazenamento */ }
  if (local !== "outro" && !BAIRROS.some((b) => b.nome === local)) local = "";

  const unit = (i) => i.ac ? acomp(i.ac).preco : i.bebida ? bebida(i.bebida).preco
    : lanche(i.l).preco + (i.duplo ? DUPLO : 0) + (i.extras || []).reduce((s, x) => s + extra(x).preco, 0);
  const nomeItem = (i) => i.ac ? acomp(i.ac).nome : i.bebida ? bebida(i.bebida).nome : lanche(i.l).nome;
  const nomeIng = (id) => INGS[id].nome.toLowerCase();
  const infoItem = (i) => i.l ? [i.duplo && "carne dupla", i.ponto && `carne ${i.ponto}`, i.extras?.length && `com ${i.extras.map((x) => extra(x).nome.toLowerCase()).join(", ")}`,
    i.sem?.length && `sem ${i.sem.map(nomeIng).join(", ")}`, i.obs].filter(Boolean).join(", ") : "";
  // Dados fiscais de cada linha do pedido (guardados para o painel e a nota; o cliente não vê)
  const fiscalItem = (i) => { const f = i.ac ? acomp(i.ac) : i.bebida ? bebida(i.bebida) : lanche(i.l); return { preparadoNaCasa: f.preparadoNaCasa, bebidaAlcoolica: f.bebidaAlcoolica, aliquota: aliquota(f) }; };
  const qtd = () => itens.reduce((s, i) => s + i.q, 0);
  const sub = () => itens.reduce((s, i) => s + i.q * unit(i), 0);
  const noBairro = () => BAIRROS.find((b) => b.nome === local);
  const aCombinar = () => entrega === "entrega" && BAIRROS.length > 0 && !noBairro();
  const gratis = () => entrega === "entrega" && !aCombinar() && cfg.gratisAcima > 0 && sub() >= cfg.gratisAcima;
  const taxa = () => (entrega !== "entrega" || aCombinar() || gratis() ? 0 : noBairro() ? noBairro().taxa : cfg.taxa);
  const falta = () => (entrega === "entrega" ? Math.max(0, (cfg.pedidoMinimo || 0) - sub()) : 0);
  let cupom = "";
  const achaCupom = (c) => (cfg.cupons || []).find((x) => x.codigo === c);
  function erroCupom(c) {
    const x = achaCupom(c); if (!x) return "Esse cupom não existe. Confira as letras.";
    if (x.minimo && sub() < x.minimo) return `Esse cupom vale para pedidos a partir de ${fmt(x.minimo)}.`;
    if (x.tipo === "entrega" && entrega !== "entrega") return "Esse cupom vale só para entrega.";
    return "";
  }
  function abatimento() {
    const x = cupom && !erroCupom(cupom) && achaCupom(cupom); if (!x) return { valor: 0, motivo: "" };
    return { valor: x.tipo === "porcento" ? Math.round(sub() * x.valor) / 100 : x.tipo === "entrega" ? taxa() : Math.min(x.valor, sub()), motivo: `Cupom ${x.codigo}${x.primeira ? " (a casa confere a primeira compra)" : ""}` };
  }
  const total = () => Math.max(0, Math.round((sub() + taxa() - abatimento().valor) * 100) / 100);
  const mudaLocal = (v) => { local = v; try { sessionStorage.setItem(chave + ":bairro", v); } catch { /* sem armazenamento */ } $$("[data-entrega]").forEach((n) => n.dispatchEvent(new Event("mudou"))); };
  const opcoesBairro = () => [el("option", { value: "", selected: !local }, "Escolha o bairro"), ...BAIRROS.map((b) => el("option", { value: b.nome, selected: b.nome === local }, b.nome)), el("option", { value: "outro", selected: local === "outro" }, "Outro bairro")];

  function salvar() {
    try { localStorage.setItem(chave, JSON.stringify(itens)); } catch { /* sem armazenamento */ }
    $$("[data-qtd]").forEach((n) => { n.textContent = qtd(); });
    barra.hidden = !qtd();
    barra.replaceChildren(el("span", {}, `Ver pedido (${qtd()})`), el("b", {}, fmt(sub())));
    document.body.classList.toggle("tem-pedido", !barra.hidden);
  }
  function adicionar(novo) {
    const id = (i) => JSON.stringify([i.l, i.ac, i.bebida, i.duplo, i.ponto, [...(i.extras || [])].sort(), [...(i.sem || [])].sort(), i.obs]);
    const ja = itens.find((i) => id(i) === id(novo));
    if (ja) ja.q = Math.min(99, ja.q + novo.q); else itens.push(novo);
    salvar(); avisar(`${nomeItem(novo)} no pedido`);
  }

  // ---------- janelas ----------
  const janela = (classe, rotulo) => {
    const d = el("dialog", { classe: `janela ${classe}`, "aria-label": rotulo });
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    document.body.append(d); return d;
  };
  const fechar = (d) => el("button", { classe: "fechar", type: "button", "aria-label": "Fechar", onclick: () => d.close() }, "×");
  const dLanche = janela("j-lanche", "Montar o lanche"), dPedido = janela("j-pedido", "Seu pedido"), dZap = janela("j-zap", "Mensagem do pedido");
  const aviso = el("div", { classe: "aviso", role: "status" }); document.body.append(aviso);
  let tAviso;
  function avisar(t) { aviso.textContent = t; aviso.classList.add("on"); clearTimeout(tAviso); tAviso = setTimeout(() => aviso.classList.remove("on"), 2400); }
  const barra = el("button", { classe: "barra-pedido", type: "button", hidden: true, onclick: () => abrirPedido() });
  document.body.append(barra);

  const opcoes = (legenda, nome, lista, atual, info, muda) => el("fieldset", { classe: "opcoes" }, el("legend", {}, legenda),
    lista.map((o) => el("label", {}, el("input", { type: "radio", name: nome, value: o.id, checked: o.id === atual, onchange: () => muda(o.id) }),
      el("span", {}, el("b", {}, o.nome), el("small", {}, info(o))))));
  const marcas = (legenda, lista, marcados, info, muda) => el("fieldset", { classe: "opcoes" }, el("legend", {}, legenda),
    lista.map((o) => el("label", {}, el("input", { type: "checkbox", value: o.id, checked: marcados.includes(o.id), onchange: (ev) => muda(o.id, ev.target.checked) }),
      el("span", {}, el("b", {}, o.nome), el("small", {}, info(o))))));
  const contador = (v, muda, rot) => el("div", { classe: "contador" },
    el("button", { type: "button", "aria-label": `Diminuir ${rot}`, onclick: () => muda(-1) }, "−"),
    el("output", {}, String(v)),
    el("button", { type: "button", "aria-label": `Aumentar ${rot}`, onclick: () => muda(1) }, "+"));

  function abrirLanche(id) {
    const l = lanche(id), e = { l: id, duplo: false, ponto: l.ponto ? "ao ponto" : "", extras: [], sem: [], obs: "", q: 1 };
    const tiravel = [...new Set(l.ing.filter((x) => !x.startsWith("pao")))].map((x) => ({ id: x, nome: INGS[x].nome }));
    const botao = el("button", { classe: "botao", type: "button", onclick: () => { e.obs = limpo(e.obs, 120); adicionar({ ...e, extras: [...e.extras], sem: [...e.sem] }); dLanche.close(); } });
    const cont = contador(1, (d) => { e.q = Math.min(20, Math.max(1, e.q + d)); $("output", cont).textContent = e.q; ver(); }, "quantidade");
    const ver = () => { botao.textContent = `Adicionar ${fmt(unit(e) * e.q)}`; };
    const alterna = (lista, v, on) => { const i = lista.indexOf(v); if (on && i < 0) lista.push(v); if (!on && i >= 0) lista.splice(i, 1); ver(); };
    dLanche.replaceChildren(fechar(dLanche), el("div", { classe: "foto-lanche", innerHTML: svgLanche(l.ing, l.nome) }), el("div", { classe: "corpo" },
      el("h2", {}, l.nome), el("p", {}, l.desc), el("p", { classe: "contem" }, `Contém ${l.contem}.`),
      aceitaDuplo(l) && opcoes("Quantas carnes", "carnes", [{ id: "simples", nome: "Simples", i: "uma carne" }, { id: "duplo", nome: "Dupla", i: `+ ${fmt(DUPLO)}` }], "simples", (o) => o.i, (v) => { e.duplo = v === "duplo"; ver(); }),
      l.ponto && opcoes("Ponto da carne", "ponto", PONTOS.map((p) => ({ id: p, nome: p[0].toUpperCase() + p.slice(1) })), e.ponto, () => "", (v) => { e.ponto = v; }),
      marcas("Quer a mais?", EXTRAS, e.extras, (o) => `+ ${fmt(o.preco)}`, (v, on) => alterna(e.extras, v, on)),
      marcas("Quer tirar algo?", tiravel, e.sem, () => "sem", (v, on) => alterna(e.sem, v, on)),
      el("label", { classe: "campo" }, "Alguma observação?", el("input", { maxlength: "120", placeholder: "Ex.: bem passado, molho à parte", oninput: (ev) => { e.obs = ev.target.value; } }))),
      el("div", { classe: "rodape-janela" }, cont, botao));
    ver(); dLanche.showModal(); dLanche.scrollTop = 0;
  }

  const ficha = { nome: "", tel: "", end: "", ref: "", pag: "Pix", troco: "", cupom: "" };
  let avisoCupom = "";
  function usaCupom() {
    const c = ficha.cupom.trim().toUpperCase(); cupom = ""; avisoCupom = "";
    if (c) { avisoCupom = erroCupom(c); if (!avisoCupom) cupom = c; }
    desenharPedido(); $(".cupom input", dPedido)?.focus();
  }
  const areaDesconto = () => el("div", { classe: "descontos" },
    (cfg.cupons || []).length > 0 && el("div", { classe: "cupom" }, el("label", { classe: "campo" }, "Cupom de desconto", el("input", { value: ficha.cupom, maxlength: "20", autocapitalize: "characters", oninput: (e) => { ficha.cupom = e.target.value; }, onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); usaCupom(); } } })),
      el("button", { classe: "botao vazado", type: "button", onclick: usaCupom }, "Aplicar")),
    el("p", { role: "status" }, cupom && erroCupom(cupom) ? `Cupom suspenso: ${erroCupom(cupom).toLowerCase()}` : avisoCupom || (cupom ? achaCupom(cupom).texto : cfg.demo && (cfg.cupons || []).length ? `Para testar: ${cfg.cupons.map((x) => x.codigo).join(" ou ")}` : "")));
  const textoTaxa = () => (gratis() ? "grátis" : !aCombinar() ? fmt(taxa()) : local ? "a combinar" : "escolha o bairro");
  function abrirPedido() { desenharPedido(); if (!dPedido.open) dPedido.showModal(); }
  function desenharPedido() {
    const muda = (i, d) => { i.q += d; if (i.q < 1) itens = itens.filter((x) => x !== i); salvar(); desenharPedido(); };
    const campo = (rot, k, props = {}) => el("label", { classe: "campo" }, rot, el("input", { value: ficha[k], oninput: (e) => { ficha[k] = e.target.value; }, ...props }));
    if (!itens.length) {
      dPedido.replaceChildren(fechar(dPedido), el("div", { classe: "corpo" }, el("h2", {}, "Seu pedido está vazio"),
        el("p", {}, "Escolha um lanche e ele aparece aqui."), el("button", { classe: "botao", type: "button", onclick: () => { dPedido.close(); $("#cardapio")?.scrollIntoView(); } }, "Ver cardápio")));
      return;
    }
    const f = el("form", { classe: "corpo", onsubmit: (e) => { e.preventDefault(); if (!falta()) { if (sistema) registrar(); else enviar(textoPedido()); } } },
      el("h2", {}, "Seu pedido"),
      el("ul", { classe: "itens" }, itens.map((i) => el("li", {}, el("div", {}, el("b", {}, nomeItem(i)), el("small", {}, infoItem(i))),
        contador(i.q, (d) => muda(i, d), nomeItem(i)), el("span", {}, fmt(i.q * unit(i)))))),
      el("div", { classe: "bebidas" }, el("p", {}, "Leva mais alguma coisa?"),
        ACOMP.map((a) => el("button", { type: "button", onclick: () => { adicionar({ ac: a.id, q: 1 }); desenharPedido(); } }, `${a.nome}, ${fmt(a.preco)}`)),
        BEBIDAS.map((b) => el("button", { type: "button", onclick: () => { adicionar({ bebida: b.id, q: 1 }); desenharPedido(); } }, `${b.nome}, ${fmt(b.preco)}`))),
      opcoes("Como você recebe", "entrega", [{ id: "entrega", nome: "Entrega", i: gratis() ? "grátis neste pedido" : BAIRROS.length ? "taxa pelo bairro" : `${fmt(cfg.taxa)}, ${cfg.tempo}` }, { id: "retirada", nome: "Retirada", i: "sem taxa" }], entrega, (o) => o.i, (v) => { entrega = v; desenharPedido(); }),
      campo("Seu nome", "nome", { required: true, autocomplete: "name", maxlength: "60" }),
      sistema && campo("Seu WhatsApp, para avisar sobre o pedido", "tel", { required: true, type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: "20", pattern: "(\\D*\\d){10,13}\\D*", placeholder: "Ex.: 13 99999 8888" }),
      entrega === "entrega" && BAIRROS.length > 0 && el("label", { classe: "campo" }, "Bairro", el("select", { required: true, onchange: (e) => { mudaLocal(e.target.value); desenharPedido(); } }, opcoesBairro())),
      entrega === "entrega" && campo(BAIRROS.length ? "Rua e número" : "Endereço de entrega", "end", { required: true, autocomplete: "street-address", maxlength: "160", placeholder: local === "outro" ? "Rua, número e bairro" : BAIRROS.length ? "Ex.: Rua das Flores, 120" : "Rua, número, bairro" }),
      entrega === "entrega" && campo("Complemento ou referência", "ref", { maxlength: "100", placeholder: "Ex.: apto 32, portão azul" }),
      el("label", { classe: "campo" }, "Pagamento na " + (entrega === "entrega" ? "entrega" : "retirada"), el("select", { onchange: (e) => { ficha.pag = e.target.value; desenharPedido(); } },
        ["Pix", "Cartão", "Dinheiro"].map((p) => el("option", { value: p, selected: p === ficha.pag }, p)))),
      ficha.pag === "Dinheiro" && campo("Troco para quanto?", "troco", { inputmode: "numeric", maxlength: "10", placeholder: "Ex.: 100" }),
      areaDesconto(),
      el("dl", { classe: "contas" }, el("dt", {}, "Itens"), el("dd", {}, fmt(sub())), abatimento().valor > 0 && [el("dt", {}, abatimento().motivo), el("dd", {}, `− ${fmt(abatimento().valor)}`)], entrega === "entrega" && [el("dt", {}, "Entrega"), el("dd", {}, textoTaxa())],
        el("dt", { classe: "tot" }, "Total"), el("dd", { classe: "tot" }, fmt(total()))),
      falta() > 0 && el("p", { classe: "falta", role: "status" }, `Para entrega, o pedido mínimo é ${fmt(cfg.pedidoMinimo)}. Faltam ${fmt(falta())}.`),
      el("button", { classe: "botao", type: "submit", disabled: falta() > 0 }, sistema ? "Fazer pedido" : "Enviar pedido pelo WhatsApp"));
    dPedido.replaceChildren(fechar(dPedido), f);
  }
  function textoPedido() {
    const l = [`*Pedido para ${cfg.nome}*`, `Origem: ${cfg.canal}`, ""];
    itens.forEach((i) => { l.push(`${i.q}x ${nomeItem(i)}: ${fmt(i.q * unit(i))}`); if (infoItem(i)) l.push(`   ${infoItem(i)}`); });
    l.push("", `Itens: ${fmt(sub())}`); if (entrega === "entrega") l.push(`Entrega: ${textoTaxa()}`);
    if (abatimento().valor > 0) l.push(`${abatimento().motivo}: - ${fmt(abatimento().valor)}`);
    l.push(`*Total: ${fmt(total())}*`, "", `Nome: ${ficha.nome.trim()}`,
      ...(entrega === "entrega" ? [`Entregar em: ${ficha.end.trim()}${noBairro() ? `, ${local}` : ""}`, ficha.ref.trim() && `Referência: ${ficha.ref.trim()}`].filter(Boolean) : ["Vou retirar no balcão"]),
      `Pagamento: ${ficha.pag}${ficha.pag === "Dinheiro" && ficha.troco.trim() ? `, troco para R$ ${ficha.troco.trim()}` : ""}`);
    return l.join("\n");
  }
  // Grava o pedido no sistema da casa: cada linha leva os dados fiscais e o pedido guarda o canal de origem
  const dAcomp = janela("j-acomp", "Acompanhar pedido");
  let atual = 0;
  function registrar() {
    const linhas = itens.map((i) => ({ q: i.q, nome: nomeItem(i), info: infoItem(i), valor: Math.round(i.q * unit(i) * 100) / 100, grupo: i.ac ? "Acompanhamentos" : i.bebida ? "Bebidas" : "Lanches", ...fiscalItem(i) }));
    const o = Loja.novo({ canal: cfg.canal, nome: limpo(ficha.nome, 60), tel: ficha.tel.replace(/\D/g, ""), retirada: entrega !== "entrega", end: entrega === "entrega" ? `${limpo(ficha.end, 160)}${noBairro() ? `, ${local}` : ""}` : "",
      ref: limpo(ficha.ref, 100), tempo: (noBairro() && noBairro().tempo) || cfg.tempo, itens: linhas, desconto: abatimento().valor, motivo: abatimento().motivo, taxa: taxa(), textoTaxa: textoTaxa(), gorjeta: 0,
      total: total(), online: false, pag: `${ficha.pag}${ficha.pag === "Dinheiro" && ficha.troco.trim() ? `, troco para R$ ${ficha.troco.trim()}` : ""} na ${entrega === "entrega" ? "entrega" : "retirada"}`, texto: textoPedido() });
    itens = []; salvar(); dPedido.close(); atual = o.num; desenhaAcomp(); dAcomp.showModal();
  }
  function desenhaAcomp() {
    const o = Loja.achar(atual); if (!o) return;
    const passos = [["pago", "Pedido recebido"], ["preparo", "Na chapa, em preparo"], ["saiu", o.retirada ? "Pronto para retirar" : "Saiu para entrega"], ["entregue", o.retirada ? "Retirado" : "Entregue"]], n = passos.findIndex((x) => x[0] === o.status);
    dAcomp.replaceChildren(fechar(dAcomp), el("div", { classe: "corpo" }, el("h2", {}, `Pedido nº ${o.num}`),
      o.status === "cancelado" ? el("p", { classe: "falta" }, "Pedido cancelado. Qualquer dúvida, fale com a casa.")
        : el("ol", { classe: "passos" }, passos.map(([s, t], i) => el("li", { classe: i < n || o.status === "entregue" ? "ok" : i === n ? "atual" : "" }, el("b", {}, t), o.hist[s] && i <= n && el("small", {}, new Date(o.hist[s]).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }))))),
      el("ul", { classe: "itens simples" }, o.itens.map((i) => el("li", {}, el("div", {}, el("b", {}, `${i.q}x ${i.nome}`), i.info && el("small", {}, i.info)), el("span", {}, fmt(i.valor))))),
      el("dl", { classe: "contas" }, el("dt", { classe: "tot" }, "Total"), el("dd", { classe: "tot" }, fmt(o.total))),
      el("div", { classe: "pares" }, el("button", { classe: "botao vazado", type: "button", onclick: () => enviar(o.texto) }, "Falar no WhatsApp"), el("a", { classe: "botao vazado", target: "_blank", href: `${cfg.sistemaUrl || "sistema/"}${cfg.sistemaUrl ? "" : "index.html"}?${new URLSearchParams({ nome: cfg.nome })}` }, "Ver o sistema da casa")),
      el("p", { classe: "contem" }, "Demonstração: abra o sistema, mude a situação do pedido e veja esta tela mudar sozinha.")));
  }
  addEventListener("loja", () => { if (sistema && dAcomp.open) desenhaAcomp(); });

  // Com WhatsApp cadastrado abre a conversa; sem número, mostra como a mensagem chegaria.
  function enviar(texto) {
    if (cfg.whatsapp.length >= 12) { window.open(`https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(texto)}`, "_blank", "noopener"); return; }
    dZap.replaceChildren(fechar(dZap), el("div", { classe: "corpo" }, el("h2", {}, "É assim que chega no seu WhatsApp"),
      el("div", { classe: "conversa" }, el("p", {}, texto.replaceAll("*", ""))),
      el("p", {}, "Este site é uma demonstração, nada foi enviado. Na versão da sua hamburgueria, a conversa abre direto no número da casa."),
      el("button", { classe: "botao", type: "button", onclick: () => dZap.close() }, "Voltar ao site")));
    dZap.showModal();
  }

  // ---------- áreas da página ----------
  $$("[data-entrega]").forEach((alvo) => {
    const ver = () => {
      const b = noBairro(), linhas = [cfg.pedidoMinimo > 0 && `Pedido mínimo de ${fmt(cfg.pedidoMinimo)}`, cfg.gratisAcima > 0 && `Entrega grátis a partir de ${fmt(cfg.gratisAcima)}`].filter(Boolean);
      const [valor, prazo] = b ? [fmt(b.taxa), b.tempo || cfg.tempo] : local ? ["A combinar", "A casa confirma a taxa pelo WhatsApp"] : BAIRROS.length ? [`A partir de ${fmt(Math.min(...BAIRROS.map((x) => x.taxa)))}`, cfg.tempo] : [fmt(cfg.taxa), cfg.tempo];
      const pede = (como) => () => { entrega = como; if (qtd()) abrirPedido(); else { avisar(como === "entrega" ? "Escolha o lanche e a gente entrega" : "Escolha o lanche para retirar"); $("#cardapio")?.scrollIntoView(); } };
      alvo.replaceChildren(BAIRROS.length ? el("label", { classe: "campo" }, "Onde você está?", el("select", { onchange: (e) => { mudaLocal(e.target.value); } }, opcoesBairro())) : "",
        el("p", { classe: "valor", "aria-live": "polite" }, el("b", {}, valor), el("span", {}, prazo)),
        linhas.length ? el("ul", {}, linhas.map((x) => el("li", {}, x))) : "",
        el("div", { classe: "pares" }, el("button", { classe: "botao", type: "button", onclick: pede("entrega") }, "Pedir para entrega"), el("button", { classe: "botao vazado", type: "button", onclick: pede("retirada") }, "Vou retirar")));
    };
    alvo.classList.add("entregas"); alvo.addEventListener("mudou", () => { const foco = alvo.contains(document.activeElement); ver(); if (foco) $("select", alvo)?.focus(); }); ver();
  });
  $$("[data-cardapio]").forEach((alvo) => {
    [...new Set(LANCHES.map((p) => p.grupo))].forEach((g) => alvo.append(el("section", { classe: "grupo" }, el("h3", {}, g),
      el("ul", {}, LANCHES.filter((p) => p.grupo === g).map((p) => el("li", {}, el("button", { type: "button", classe: "prato", onclick: () => abrirLanche(p.id) },
        el("span", { classe: "mini", innerHTML: svgLanche(p.ing, "") }),
        el("span", { classe: "txt" }, el("b", {}, p.nome), el("span", {}, p.desc)), el("span", { classe: "preco" }, fmt(p.preco)))))))));
    alvo.append(el("section", { classe: "grupo lados" }, el("h3", {}, "Para acompanhar"),
      el("ul", {}, [...ACOMP, ...BEBIDAS].map((a) => el("li", {}, el("button", { type: "button", classe: "lado", onclick: () => adicionar(a.id && ACOMP.includes(a) ? { ac: a.id, q: 1 } : { bebida: a.id, q: 1 }) },
        el("b", {}, a.nome), el("span", { classe: "preco" }, fmt(a.preco)), el("span", { classe: "mais", "aria-hidden": "true" }, "+")))))));
  });
  $$("[data-abrir-pedido]").forEach((n) => n.addEventListener("click", abrirPedido));
  if (cfg.demo) document.body.append(el("p", { classe: "demo" }, "Site de demonstração. Preços, endereço e ilustrações são exemplos.", sistema && [" ", el("a", { href: `${cfg.sistemaUrl || "sistema/"}${cfg.sistemaUrl ? "" : "index.html"}?${new URLSearchParams({ nome: cfg.nome })}`, target: "_blank" }, "Ver o sistema da casa")]));
  salvar();
  window.Casa = { cfg, acompanhar: (n) => { atual = n; desenhaAcomp(); dAcomp.showModal(); }, el, fmt, avisar, abrirLanche, adicionar, abrirPedido, fiscalItem };
})();
