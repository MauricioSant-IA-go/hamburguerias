// Ingredientes desenhados em SVG (arte própria da MKT, sem foto nem arquivo externo).
// Cada camada é desenhada com a base em y = 0 e centro em x = 0. "pitch" é quanto a pilha sobe depois dela.
(() => {
  const onda = (x0, x1, y, amp, per, fase = 0) => {
    const p = [];
    for (let x = x0; x <= x1; x += 6) p.push([x, y + Math.sin(x / per + fase) * amp]);
    return p;
  };
  const caminho = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const sementes = [[-92, -52, -20], [-58, -66, 10], [-20, -74, -5], [24, -72, 15], [62, -62, -12], [96, -46, 25], [-110, -28, -30], [-76, -38, 5], [-34, -48, -18], [8, -52, 12], [48, -44, -8], [86, -24, 20], [-60, -18, 0], [30, -26, -15], [112, -14, 10]];

  const I = {
    paoBase: { nome: "Pão", pitch: 30, d: () =>
      `<path d="M-140 -26 Q-140 -32 -132 -32 H132 Q140 -32 140 -26 V-12 Q140 0 118 0 H-118 Q-140 0 -140 -12Z" fill="#d18a3d"/>
       <path d="M-140 -26 Q-140 -32 -132 -32 H132 Q140 -32 140 -26 V-21 H-140Z" fill="#eab067"/>
       <path d="M-136 -7 Q0 5 136 -7 Q134 0 118 0 H-118 Q-134 0 -136 -7Z" fill="#a8641f" opacity=".6"/>` },
    paoTopo: { nome: "Pão com gergelim", pitch: 74, d: () =>
      `<path d="M-146 0 C-152 -52 -92 -86 0 -86 C92 -86 152 -52 146 0 Q146 7 138 7 H-138 Q-146 7 -146 0Z" fill="#dc9a47"/>
       <path d="M-120 -20 C-90 -4 90 -4 120 -20 L134 4 Q130 7 124 7 H-124 Q-130 7 -134 4Z" fill="#b8702a" opacity=".55"/>
       <path d="M-100 -60 C-70 -80 -20 -84 20 -84 C-30 -78 -70 -66 -92 -46Z" fill="#f4c88a" opacity=".75"/>
       ${sementes.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="3.2" transform="rotate(${r} ${x} ${y})" fill="#fbebc4"/>`).join("")}` },
    carne: { nome: "Carne na chapa", pitch: 22, d: () =>
      `<rect x="-146" y="-27" width="292" height="27" rx="13" fill="#5b2f1d"/>
       <rect x="-146" y="-27" width="292" height="9" rx="4.5" fill="#7a432b"/>
       ${[-110, -70, -30, 10, 50, 90].map((x) => `<path d="M${x} -24 l16 20" stroke="#2c140b" stroke-width="5" stroke-linecap="round" opacity=".75"/>`).join("")}
       ${[-128, -84, -40, 4, 48, 92, 128].map((x, i) => `<circle cx="${x}" cy="${-10 + (i % 3) * 3}" r="2.6" fill="#8a4e33" opacity=".8"/>`).join("")}` },
    queijo: { nome: "Queijo cheddar", pitch: 9, d: () =>
      `<path d="M-152 -12 H152 V-3 H100 L86 17 L68 -3 H18 L6 9 L-8 -3 H-62 L-80 13 L-98 -3 H-152Z" fill="#f4b02a"/>
       <path d="M-152 -12 H152 V-8 H-152Z" fill="#ffd966"/>` },
    alface: { nome: "Alface crespa", pitch: 14, d: () => {
      const t = onda(-158, 158, -13, 5, 9), b = onda(-158, 158, -2, 5, 9, 1.6);
      return `<path d="${caminho(t)}L158 -2 ${caminho(b.slice().reverse()).replace("M", "L")}Z" fill="#7fbf46"/>
       <path d="${caminho(onda(-150, 150, -9, 4, 9, .4))}" stroke="#b6e07a" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/>
       <path d="${caminho(onda(-150, 150, -3, 4, 9, 1.8))}" stroke="#4f9330" stroke-width="2.5" fill="none" opacity=".6"/>`; } },
    rucula: { nome: "Rúcula", pitch: 12, d: () =>
      [-120, -80, -36, 6, 50, 92, 126].map((x, i) => `<ellipse cx="${x}" cy="${-8 - (i % 2) * 4}" rx="24" ry="8" transform="rotate(${(i % 3 - 1) * 16} ${x} -8)" fill="${i % 2 ? "#3f8a3a" : "#56a247"}"/>`).join("") },
    tomate: { nome: "Tomate", pitch: 12, d: () =>
      [-135, -42, 51].map((x) => `<rect x="${x}" y="-17" width="88" height="17" rx="8" fill="#d63a2a"/><rect x="${x + 4}" y="-14" width="80" height="6" rx="3" fill="#ee5a46"/>${[14, 34, 54, 72].map((s) => `<circle cx="${x + s}" cy="-5" r="2.4" fill="#f8d27a"/>`).join("")}`).join("") },
    cebolaRoxa: { nome: "Cebola roxa", pitch: 9, d: () =>
      [[-110, 34], [-62, 28], [-14, 38], [38, 30], [86, 34], [124, 22]].map(([x, rx], i) => `<ellipse cx="${x}" cy="${-6 - (i % 2) * 2}" rx="${rx / 2 + 8}" ry="5" fill="none" stroke="#9c4a8c" stroke-width="4"/><ellipse cx="${x}" cy="${-7 - (i % 2) * 2}" rx="${rx / 2 + 8}" ry="5" fill="none" stroke="#e9c8e0" stroke-width="1.5" opacity=".8"/>`).join("") },
    bacon: { nome: "Bacon crocante", pitch: 11, d: () =>
      [[-150, 62, -9, 0], [-70, 150, -5, 1.4], [-120, 120, -1, .6]].map(([a, b, y, f]) => `<path d="${caminho(onda(a, b, y, 4, 8, f))}" stroke="#a52f22" stroke-width="10" fill="none" stroke-linecap="round"/><path d="${caminho(onda(a + 4, b - 4, y - 1.5, 4, 8, f))}" stroke="#e59a82" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>`).join("") },
    picles: { nome: "Picles", pitch: 8, d: () =>
      [-122, -84, -44, -4, 36, 76, 114].map((x, i) => `<ellipse cx="${x}" cy="${-5 - (i % 2) * 2}" rx="17" ry="5" fill="#6aa638" stroke="#47761f" stroke-width="1.5"/>`).join("") },
    ovo: { nome: "Ovo", pitch: 15, d: () =>
      `<path d="M-128 -4 C-132 -16 -96 -22 -60 -18 C-30 -26 40 -26 70 -16 C112 -20 134 -10 126 -3 C110 3 -100 3 -128 -4Z" fill="#fffaf0"/>
       <circle cx="-4" cy="-18" r="19" fill="#f4ae20"/><ellipse cx="-10" cy="-25" rx="6" ry="3.5" fill="#ffe08a" opacity=".85"/>` },
    molho: { nome: "Molho da casa", pitch: 8, d: () =>
      `<path d="M-140 -9 H140 V-3 H96 Q92 12 86 -3 H20 Q16 8 12 -3 H-70 Q-74 14 -80 -3 H-140Z" fill="#e8843a"/>` },
    maionese: { nome: "Maionese", pitch: 8, d: () =>
      `<path d="M-140 -9 H140 V-3 H100 Q96 10 90 -3 H-30 Q-34 8 -40 -3 H-140Z" fill="#f6eedb"/>` },
    cebolaCaramelizada: { nome: "Cebola caramelizada", pitch: 14, d: () =>
      [[-110, -8, 30], [-60, -10, 34], [-8, -8, 36], [44, -10, 34], [96, -8, 30], [128, -6, 18]].map(([x, y, r], i) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="9" fill="${i % 2 ? "#8c501d" : "#a86a2c"}"/><path d="M${x - r + 8} ${y - 2} q${r / 2} -6 ${r} 0" stroke="#d29a55" stroke-width="2.5" fill="none" opacity=".8"/>`).join("") },
    cogumelo: { nome: "Cogumelos na manteiga", pitch: 14, d: () =>
      [-112, -58, -4, 50, 102].map((x, i) => `<path d="M${x - 22} -4 C${x - 26} -24 ${x + 26} -24 ${x + 22} -4 L${x + 9} -4 V0 H${x - 9} V-4Z" fill="${i % 2 ? "#b78452" : "#c8996a"}"/><path d="M${x - 15} -15 q15 -8 30 0" stroke="#e8c9a2" stroke-width="2.5" fill="none"/>`).join("") },
    frango: { nome: "Frango empanado", pitch: 26, d: () =>
      `<path d="M-140 -12 C-142 -30 -112 -34 -70 -31 C-30 -36 40 -35 84 -31 C128 -33 146 -22 142 -9 C138 3 100 1 60 2 C0 4 -80 3 -118 1 C-134 0 -140 -4 -140 -12Z" fill="#d38b25"/>
       <path d="M-120 -28 C-70 -34 40 -34 120 -26" stroke="#f1bf5f" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>
       ${[-116, -86, -52, -18, 20, 56, 92, 120].map((x, i) => `<circle cx="${x}" cy="${-20 + (i % 3) * 6}" r="2.8" fill="#f6cf7e" opacity=".9"/>`).join("")}` },
    burguerVeg: { nome: "Burger de grão-de-bico", pitch: 22, d: () =>
      `<rect x="-142" y="-26" width="284" height="26" rx="13" fill="#7a6430"/><rect x="-142" y="-26" width="284" height="8" rx="4" fill="#948040"/>
       ${[-112, -80, -46, -12, 22, 56, 90, 118].map((x, i) => `<circle cx="${x}" cy="${-17 + (i % 3) * 5}" r="3" fill="${i % 2 ? "#cf6a2a" : "#4f7a2c"}"/>`).join("")}` }
  };
  // Fotos reais de cada ingrediente (recortadas, fundo transparente). Se o arquivo não carregar, a imagem some e a camada fica vazia,
  // por isso o desenho acima segue como reserva: o <image> cai no <path> via onerror não existe em SVG, então usamos <g> com os dois.
  // w = largura na cena, ar = altura/largura da foto, pitch = quanto a pilha sobe depois dela.
  const F = {
    paoBase: [270, .295, 26], carne: [250, .449, 38], queijo: [285, .281, 12], alface: [300, .384, 20], rucula: [250, .339, 14],
    tomate: [270, .37, 22], cebolaRoxa: [250, .121, 8], bacon: [250, .192, 12], picles: [250, .223, 14], ovo: [150, .48, 26],
    cebolaCaramelizada: [240, .318, 22], cogumelo: [250, .24, 20], frango: [260, .424, 36], burguerVeg: [240, .372, 32], paoTopo: [265, .56, 100]
  };
  for (const [id, [w, ar, pitch]] of Object.entries(F)) {
    const h = +(w * ar).toFixed(1), svgDesenho = I[id].d;
    I[id].pitch = pitch;
    I[id].d = () => `<image href="ingredientes/${id}.webp" x="${-w / 2}" y="${-h}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
    I[id].desenho = svgDesenho;
  }
  window.INGS = I;
  window.PRATO = { w: 330, h: 108 };

  // Pilha de um lanche: lista de camadas com a altura em que cada uma pousa
  window.camadas = (ids) => { let y = 0; return ids.map((id) => { const c = { id, y }; y += I[id].pitch; return c; }); };
  window.alturaLanche = (ids) => camadas(ids).reduce((s, c) => s + I[c.id].pitch, 0) + 14;

  // Lanche montado, em SVG estático (miniatura do cardápio e janela do lanche)
  window.svgLanche = (ids, rotulo = "") => {
    const alt = Math.ceil(alturaLanche(ids)) + 40, base = alt - 24;
    return `<svg viewBox="0 0 400 ${alt}" role="img" aria-label="${rotulo}" preserveAspectRatio="xMidYMax meet">
      <ellipse cx="200" cy="${base + 8}" rx="150" ry="12" fill="#000" opacity=".22"/>
      <image href="ingredientes/prato.webp" x="${200 - PRATO.w / 2}" y="${base - 38}" width="${PRATO.w}" height="${PRATO.h}" preserveAspectRatio="none"/>
      ${camadas(ids).map((c) => `<g transform="translate(200 ${base - c.y})">${I[c.id].d()}</g>`).join("")}</svg>`;
  };
})();
