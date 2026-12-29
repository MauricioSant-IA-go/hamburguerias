// Banner: o vídeo da montagem vira uma sequência de quadros e a rolagem controla o ponto em que ele está.
(() => {
  const $ = (s) => document.querySelector(s);
  const { fmt } = Casa;
  const lanche = LANCHES.find((l) => l.id === "brasa");
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width:760px)").matches;
  const N = 108, pasta = celular ? "video/m/" : "video/q/";
  const quadro = $("#quadro"), ctx = quadro.getContext("2d"), palco = $("#palco"), pista = $("#pista");

  $("#preco").textContent = fmt(lanche.preco);
  $("#pedir").addEventListener("click", () => Casa.abrirLanche(lanche.id));
  const lista = $("#ing");
  lista.replaceChildren(...lanche.ing.map((id) => { const li = document.createElement("li"); li.textContent = INGS[id].nome; return li; }));
  // Em que ponto da rolagem cada ingrediente já está no lanche (segue a ordem em que caem no vídeo)
  const marcas = [0, .05, .1, .16, .42, .6, .76, .92];
  const itens = [...lista.children];

  const imgs = new Array(N), prontas = new Set();
  let ultimo = -1, alvo = 0, atual = 0, ajustado = false;
  function tamanho() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = palco.clientWidth, h = palco.clientHeight;
    quadro.width = Math.round(w * dpr); quadro.height = Math.round(h * dpr); ultimo = -1;
  }
  function desenha(i) {
    let k = i; while (k >= 0 && !prontas.has(k)) k--;
    if (k < 0) { k = i; while (k < N && !prontas.has(k)) k++; }
    if (k < 0 || k >= N || k === ultimo) return;
    ultimo = k;
    const im = imgs[k], cw = quadro.width, ch = quadro.height;
    ctx.fillStyle = "#0b0705"; ctx.fillRect(0, 0, cw, ch);
    if (celular) {
      // No celular o lanche fica na metade de cima, acima do texto
      const w = cw * 1.75, h = w * im.naturalHeight / im.naturalWidth;
      ctx.drawImage(im, (cw - w) / 2, ch * .3 - h * .5, w, h);
    } else {
      const r = Math.max(cw / im.naturalWidth, ch / im.naturalHeight), w = im.naturalWidth * r, h = im.naturalHeight * r;
      ctx.drawImage(im, (cw - w) * .62 + cw * .1, (ch - h) * .55, w, h);
    }
  }
  function carrega(i) {
    return new Promise((ok) => {
      const im = new Image(); im.decoding = "async";
      im.onload = () => { imgs[i] = im; prontas.add(i); ok(); }; im.onerror = ok;
      im.src = `${pasta}f${String(i + 1).padStart(3, "0")}.webp`;
    });
  }
  function progresso() {
    const r = pista.getBoundingClientRect(), total = pista.offsetHeight - innerHeight;
    return Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
  }
  function atualiza(p) {
    itens.forEach((li, k) => li.classList.toggle("on", p >= marcas[k]));
    palco.dataset.fim = p > .97 ? "sim" : "nao";
  }
  function laco() {
    alvo = progresso();
    atual += (alvo - atual) * .14; if (Math.abs(alvo - atual) < .0004) atual = alvo;
    desenha(Math.round(atual * (N - 1))); atualiza(atual);
    requestAnimationFrame(laco);
  }

  tamanho(); addEventListener("resize", tamanho);
  if (reduz) {
    // Sem animação: mostra o lanche pronto
    const im = new Image(); im.onload = () => { imgs[N - 1] = im; prontas.add(N - 1); desenha(N - 1); }; im.src = celular ? "video/final-m.webp" : "video/final.webp";
    itens.forEach((li) => li.classList.add("on")); palco.dataset.fim = "sim";
    return;
  }
  // Primeiro quadro e o do meio logo, o resto em seguida
  carrega(0).then(() => { desenha(0); requestAnimationFrame(laco); });
  (async () => { for (let i = N - 1; i > 0; i -= 4) await carrega(i); for (let i = 1; i < N; i++) if (!prontas.has(i)) await carrega(i); })();
})();
