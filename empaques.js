// Empaques que giran: paquete de toallitas, cajas, frasco con gotero y tarro. Todo se dibuja con los datos del producto.
// Medidas en milímetros; "escala" son pixeles por milímetro en un lienzo de 900 x 900.
const EMPAQUES = {
  toallitas: { tipo: "bolsa", w: 176, d: 52, h: 104, escala: 4.4 },
  caja: { tipo: "caja", w: 96, d: 62, h: 112, escala: 6.4 },
  cajaAncha: { tipo: "caja", w: 134, d: 62, h: 78, escala: 5.6 },
  cajaPlana: { tipo: "caja", w: 104, d: 22, h: 140, escala: 5.6 },
  tinta: { tipo: "tubo", r: 19, h: 50, escala: 7.6, sube: 21 },
  tarro: { tipo: "tubo", r: 38, h: 40, escala: 8.4, sube: 11 }
};
const LETRA_ETIQUETA = { tradicional: '"Rye"', gotica: '"Pirata One"', chicana: '"Mr Dafoe"', fina: '"Playball"', blackwork: '"Metal Mania"', graffiti: '"Sedgwick Ave Display"' };
const DATOS_ETIQUETA = [["Contenido", "contenido"], ["Modo de uso", "uso"], ["Precauciones", "precauciones"], ["Ingredientes o materiales", "ingredientes"], ["Hecho en", "origen"], ["Lote y caducidad", "lote"]];

// Contorno visto desde arriba, empezando atrás: [x, z, avance, altura]. El centro del recorrido es el frente
function contorno(e) {
  const pts = [], poner = (x, z, f = 1) => { const a = pts[pts.length - 1]; pts.push([x, z, a ? a[2] + Math.hypot(x - a[0], z - a[1]) : 0, f]); };
  const recta = (x0, z0, x1, z1, n) => { for (let i = pts.length ? 1 : 0; i <= n; i++) poner(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); };
  if (e.tipo === "tubo") for (let i = 0; i <= 240; i++) { const a = -Math.PI + i / 240 * Math.PI * 2; poner(Math.sin(a) * e.r, Math.cos(a) * e.r); }
  if (e.tipo === "caja") {
    const w = e.w / 2, d = e.d / 2;
    recta(0, -d, -w, -d, 40); recta(-w, -d, -w, d, 40); recta(-w, d, w, d, 80); recta(w, d, w, -d, 40); recta(w, -d, 0, -d, 40);
  }
  if (e.tipo === "bolsa") { // almohadilla con los dos extremos sellados
    const a = e.w / 2, b = e.d / 2, x = (t) => a * t, z = (t) => b * (1 - t * t) ** .6, f = (t) => .93 + .07 * t * t;
    for (let i = 0; i <= 60; i++) poner(-x(i / 60), -z(i / 60), f(i / 60));
    poner(-a - 8, 0); poner(-a, .2);
    for (let i = 1; i <= 120; i++) { const t = -1 + i / 60; poner(x(t), z(t), f(t)); }
    poner(a + 8, 0); poner(a, -.2);
    for (let i = 59; i >= 0; i--) poner(x(i / 60), -z(i / 60), f(i / 60));
  }
  return pts;
}

async function dibujarEmpaque(p, marca, numero, e, largo) {
  const letra = LETRA_ETIQUETA[p.letra] || LETRA_ETIQUETA.gotica, E = Math.min(14, 2600 / largo), W = largo, H = e.h;
  await Promise.all([letra, '"Manufacturing Consent"', '"Yesteryear"', '"Archivo"'].map((f) => document.fonts.load(`20px ${f}`)).concat(document.fonts.load('600 20px "Archivo"')));
  const lienzo = document.createElement("canvas"); lienzo.width = Math.round(W * E); lienzo.height = Math.round(H * E);
  const c = lienzo.getContext("2d"); c.scale(E, E);
  const naranja = p.color === "naranja", fuerte = naranja ? "#000" : "#ff6a00", texto = naranja ? "#000" : "#fff";
  if (naranja) c.fillStyle = "#ff6a00";
  else {
    const g = c.createLinearGradient(0, H, 0, 0);
    for (const [t, k] of [[0, "#ff6a00"], [.14, "#e85f00"], [.32, "#8f3a00"], [.5, "#3a1700"], [.68, "#0f0600"], [.8, "#000"]]) g.addColorStop(t, k);
    c.fillStyle = g;
  }
  c.fillRect(0, 0, W, H);

  const roseta = (cx, cy, r) => { // puntillismo; cada producto tiene otro número de pétalos
    const n = [8, 12, 6, 16, 10, 14][numero % 6];
    for (let a = 1; a <= 5; a++) for (let i = 0, m = n * a * 7; i < m; i++) {
      const t = i / m * Math.PI * 2, onda = Math.abs(Math.cos(t * n / 2 + (a % 2) * Math.PI / 2));
      for (let k = 0; k < 4; k++) {
        const q = r * a / 5 * (.72 + .28 * onda) - k * r * .028;
        c.fillStyle = naranja ? "#000" : k ? "#ffd9bd" : "#fff"; c.beginPath(); c.arc(cx + Math.cos(t) * q, cy + Math.sin(t) * q, r * (.0068 - k * .0012), 0, 7); c.fill();
      }
    }
  };
  const poner = (t, x, y, tam, fuente, color, ancho) => { c.font = `${tam}px ${fuente}`; const m = c.measureText(t).width; if (m > ancho) c.font = `${tam * ancho / m}px ${fuente}`; c.fillStyle = color; c.fillText(t, x, y); };
  const parrafo = (t, x, y, tam, ancho, color, peso, pintar) => {
    c.font = `${peso} ${tam}px "Archivo"`; c.fillStyle = color; let l = "";
    for (const w of t.split(" ")) { if (l && c.measureText(`${l} ${w}`).width > ancho) { if (pintar) c.fillText(l, x, y); y += tam * 1.25; l = w; } else l = l ? `${l} ${w}` : w; }
    if (pintar) c.fillText(l, x, y); return y;
  };
  const ajustar = (hacer, tam, alto) => { while (hacer(tam, false) > alto && tam > 1) tam *= .94; hacer(tam, true); }; // achica hasta que cabe

  const frente = (cx, w) => {
    const m = Math.min(w * .27, H * .27);
    c.save(); c.beginPath(); c.rect(cx - w / 2, H * .56, w, H); c.clip(); roseta(cx, H * .93, Math.min(w * .44, H * .36)); c.restore();
    c.textAlign = "center";
    poner(marca, cx, H * .09 + m * .72, m, '"Manufacturing Consent"', texto, w * .88);
    poner(p.nombre, cx, H * .09 + m * 1.32, m * .52, letra, naranja ? "#fff" : "#ff6a00", w * .86);
    parrafo(p.texto || "", cx, H * .09 + m * 1.32 + Math.min(w, H) * .085, Math.min(w, H) * .05, w * .8, texto, 400, true);
  };
  const beneficios = (x, w) => ajustar((t, si) => {
    c.textAlign = "left"; let y = H * .08 + t * 1.2; if (si) poner("Para tu sesión", x, y, t * 1.7, '"Yesteryear"', fuerte, w); y += t * .9;
    (p.puntos || []).slice(0, 6).forEach((b) => { if (si) { c.fillStyle = fuerte; c.fillRect(x, y, w, t * .06); } y = parrafo(b, x, y + t * 1.5, t, w, texto, 400, si) + t * .9; });
    return y;
  }, w * .105, H * .94);
  const datos = (x, w) => ajustar((t, si) => {
    c.textAlign = "left"; let y = H * .07 + t;
    for (const [titulo, clave] of DATOS_ETIQUETA) { y = parrafo(titulo, x, y, t, w, naranja ? "#000" : "#ffc194", 600, si) + t * 1.2; y = parrafo(p.datos?.[clave] || "por confirmar", x, y, t, w, texto, 400, si) + t * 1.65; }
    return y - t * 1.6;
  }, w * .085, H * .96);

  const medio = W / 2;
  if (e.tipo === "tubo") { const w = W * .44, l = W * .25; frente(medio, w); beneficios(medio - w / 2 - l, l * .92); datos(medio + w / 2 + l * .08, l * .92); }
  if (e.tipo === "caja") {
    frente(medio, e.w);
    if (e.d > 40) { beneficios(medio - e.w / 2 - e.d * .9, e.d * .8); datos(medio + e.w / 2 + e.d * .1, e.d * .8); frente(0, e.w); frente(W, e.w); }
    else { beneficios(W - e.w * .43, e.w * .36); datos(e.w * .06, e.w * .38); }
  }
  if (e.tipo === "bolsa") {
    const mitad = W / 4; // cada cara mide la mitad del recorrido
    frente(medio - mitad * .36, mitad * 1.12);
    // tapa que se vuelve a cerrar
    const x = medio + mitad * .24, w = mitad * .52, y = H * .2, h = H * .56;
    c.beginPath(); c.roundRect(x, y, w, h, 7); c.fillStyle = "#fff"; c.fill(); c.lineWidth = .8; c.strokeStyle = "#ff6a00"; c.stroke();
    c.beginPath(); c.roundRect(x + 3, y + 3, w - 6, h - 6, 5); c.setLineDash([2, 1.6]); c.lineWidth = .5; c.stroke(); c.setLineDash([]);
    c.textAlign = "center"; poner("Abre aquí", x + w / 2, y + h * .56, 8, '"Yesteryear"', "#000", w * .76);
    beneficios(W - mitad * .84, mitad * .7); datos(mitad * .1, mitad * .7);
    for (const borde of [W / 4, W * 3 / 4]) for (let i = -8; i <= 8; i += 1.1) { c.fillStyle = i % 2 > 0 ? "rgba(255,255,255,.2)" : "rgba(0,0,0,.35)"; c.fillRect(borde + i, 0, .5, H); } // sellos
  }
  return lienzo;
}

async function girarEmpaque(lienzo, p, marca, numero, alEstarLista) {
  const e = EMPAQUES[p.forma], s = e.escala, L = 900, X = L / 2, Y = L / 2 + (e.sube || 0) * s * .5, LEJOS = 900, INCLINA = .17;
  const pts = contorno(e), largo = pts[pts.length - 1][2], etiqueta = await dibujarEmpaque(p, marca, numero, e, largo), px = etiqueta.width / largo;
  const ver = (giro) => pts.map(([x, z, u, f]) => { const rx = x * Math.cos(giro) + z * Math.sin(giro), rz = z * Math.cos(giro) - x * Math.sin(giro), k = LEJOS / (LEJOS - rz) * s; return { x: X + rx * k, y: Y + rz * INCLINA * s, h: e.h * f * k / 2, u }; });
  const brillo = (c, x0, x1, f = 1) => { const g = c.createLinearGradient(x0, 0, x1, 0); for (const [t, a] of [[0, 0], [.1, .16], [.17, .05], [.27, .26], [.36, .06], [.7, 0], [.92, .12], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${a * f})`); return g; };
  const sombra = (c, x0, x1, f = 1) => { const g = c.createLinearGradient(x0, 0, x1, 0); for (const [t, a] of [[0, .7], [.16, 0], [.76, 0], [1, .75]]) g.addColorStop(t, `rgba(0,0,0,${a * f})`); return g; };
  // Pieza redonda: de y0 a y1 (milímetros desde el centro, hacia arriba) con radio abajo y arriba
  const redonda = (c, y0, y1, r0, r1, color, estrias, giro) => {
    const a = Y - y0 * s, b = Y - y1 * s;
    c.beginPath(); c.moveTo(X - r1 * s, b); c.lineTo(X - r0 * s, a); c.ellipse(X, a, r0 * s, r0 * s * INCLINA, 0, Math.PI, 0, true); c.lineTo(X + r1 * s, b); c.ellipse(X, b, r1 * s, r1 * s * INCLINA, 0, 0, Math.PI, true); c.closePath();
    for (const k of [color, brillo(c, X - r0 * s, X + r0 * s), sombra(c, X - r0 * s, X + r0 * s, .6)]) { c.fillStyle = k; c.fill(); }
    if (estrias) { c.strokeStyle = "rgba(255,255,255,.12)"; c.lineWidth = 2; for (let i = 0; i < 60; i++) { const t = i / 60 * Math.PI * 2 + giro; if (Math.cos(t) < .15) continue; const q = Math.sin(t), d = Math.cos(t) * r0 * s * INCLINA; c.beginPath(); c.moveTo(X + q * r0 * s, a + d - 4); c.lineTo(X + q * r1 * s, b + d + 6); c.stroke(); } }
    c.beginPath(); c.ellipse(X, b, r1 * s, r1 * s * INCLINA, 0, 0, 7); c.fillStyle = color; c.fill(); c.fillStyle = "rgba(255,255,255,.13)"; c.fill();
  };
  const cinta = (c, v) => { // la etiqueta, tira por tira
    for (let i = 0; i < v.length - 1; i++) {
      const a = v[i], b = v[i + 1]; if (b.x - a.x < .02) continue;
      const h = (a.h + b.h) / 2, y = (a.y + b.y) / 2;
      c.drawImage(etiqueta, a.u * px, 0, Math.max(.5, (b.u - a.u) * px), etiqueta.height, a.x, y - h, b.x - a.x + .9, h * 2);
    }
  };
  function pintar(c, giro) {
    const v = ver(giro), H = e.h / 2;
    if (e.tipo === "tubo") {
      const r = e.r, tarro = r > 30;
      redonda(c, -H - 4, H + 3, r, r, "#0b0a09");
      if (tarro) redonda(c, H + 3, H + 20, r + 1.5, r + 1.5, "#0b0a09", true, giro);
      else { redonda(c, H + 3, H + 11, r, 8, "#0b0a09"); redonda(c, H + 11, H + 19, 9.5, 9.5, "#ff6a00", true, giro); redonda(c, H + 19, H + 42, 6.5, 2, "#ff6a00"); }
      cinta(c, v);
      c.beginPath(); const a = Y - H * s, b = Y + H * s; c.moveTo(X - r * s, a); c.ellipse(X, a, r * s, r * s * INCLINA, 0, Math.PI, 0, true); c.lineTo(X + r * s, b); c.ellipse(X, b, r * s, r * s * INCLINA, 0, 0, Math.PI); c.closePath();
      c.fillStyle = brillo(c, X - r * s, X + r * s, .8); c.fill(); c.fillStyle = sombra(c, X - r * s, X + r * s); c.fill();
      return;
    }
    if (e.tipo === "caja") { // tapa de arriba
      const q = [0, 40, 80, 160, 200].map((i) => v[i]).slice(1);
      c.beginPath(); q.forEach((k, i) => (i ? c.lineTo(k.x, k.y - k.h) : c.moveTo(k.x, k.y - k.h))); c.closePath(); c.fillStyle = p.color === "naranja" ? "#ffa35f" : "#2b2b2b"; c.fill();
    }
    cinta(c, v);
    if (e.tipo === "caja") {
      for (const [i, j] of [[0, 40], [40, 80], [80, 160], [160, 200], [200, 240]]) {
        const a = v[i], b = v[j]; if (b.x - a.x < 1) continue;
        const ancho = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) * s, frente = Math.min(1, (b.x - a.x) / ancho);
        c.beginPath(); c.moveTo(a.x, a.y - a.h); c.lineTo(b.x + .9, b.y - b.h); c.lineTo(b.x + .9, b.y + b.h); c.lineTo(a.x, a.y + a.h); c.closePath(); c.fillStyle = `rgba(0,0,0,${.5 * (1 - frente)})`; c.fill();
        if (i && j < 240) { c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(a.x, a.y - a.h); c.lineTo(b.x, b.y - b.h); c.stroke(); }
      }
      return;
    }
    // bolsa: brillo de plástico sobre lo que se ve
    const cara = v.slice(0, -1).map((a, i) => [a, v[i + 1]]).filter(([a, b]) => b.x > a.x), x0 = Math.min(...v.map((k) => k.x)), x1 = Math.max(...v.map((k) => k.x));
    const orden = cara.sort((a, b) => a[0].x - b[0].x);
    c.beginPath(); orden.forEach(([a], i) => (i ? c.lineTo(a.x, a.y - a.h) : c.moveTo(a.x, a.y - a.h))); orden.slice().reverse().forEach(([, b]) => c.lineTo(b.x, b.y + b.h)); c.closePath();
    c.fillStyle = brillo(c, x0, x1, .75); c.fill(); c.fillStyle = sombra(c, x0, x1, .6); c.fill();
  }

  // Dónde mirar en cada botón: [giro, acercamiento, x, y]
  // "cerca" es lo que ese lado sobresale hacia quien mira: se ve más grande y más abajo
  const mirar = (giro, w, cerca, dx = 0) => {
    const k = LEJOS / (LEJOS - cerca) * s, alto = e.h * k, porAlto = 840 / alto, largo = e.h > e.w; // en lo alto y angosto se enfoca la parte de arriba
    const z = largo && e.d < 40 ? Math.min(850 / (w * k), 2.1) : Math.min(850 / (w * k), porAlto), y = Y + cerca * INCLINA * s;
    return [giro, z, X + dx * k, alto * z > 860 ? y - alto / 2 + 425 / z : y];
  };
  let vistas;
  if (e.tipo === "tubo") { const g = .345 * Math.PI * 2, w = e.r * 1.7; vistas = { beneficios: mirar(g, w, e.r), datos: mirar(-g, w, e.r) }; }
  else if (e.tipo === "caja" && e.d > 40) vistas = { beneficios: mirar(Math.PI / 2, e.d * 1.05, e.w / 2), datos: mirar(-Math.PI / 2, e.d * 1.05, e.w / 2) };
  else { const w = e.w / 2; vistas = { beneficios: mirar(Math.PI, w * 1.05, e.d / 2, -w / 2), datos: mirar(Math.PI, w * 1.05, e.d / 2, w / 2) }; }
  vistas.frente = [0, 1, X, L / 2];
  return motorGiro(lienzo, { ancho: L, alto: L, radio: (e.r || e.w / 2) * s, vistas, pintar }, alEstarLista);
}
