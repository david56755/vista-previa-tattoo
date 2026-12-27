// Botella que gira: se dibuja en un canvas envolviendo la etiqueta en un cilindro. Sin librerías.
// "etiqueta" puede ser la dirección de una imagen o un canvas ya dibujado
function girarBotella(lienzo, origen, alEstarLista) {
  const c = lienzo.getContext("2d"), deArchivo = typeof origen === "string", etiqueta = deArchivo ? new Image() : origen;
  const ANCHO = 900, ALTO = 1290, X = ANCHO / 2, MM = 10.4, R = 25 * MM; // MM = pixeles por milímetro
  const ESC = .82, MEDIO = 80.5, ARRIBA = 300, ABAJO = 1225, Y0 = ARRIBA + 118, CURVA = 16, ALTO_ET = 90 * MM * ESC;
  // Giro (radianes) y acercamiento de cada lado; las posiciones salen de la etiqueta
  const VISTAS = { frente: [0, 1], beneficios: [(MEDIO - 25.5) * ESC / 25, 1.55], datos: [(MEDIO - 135) * ESC / 25, 1.55] };
  let giro = 0, zoom = 1, cuadro = 0;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  const luz = (x0, x1, f) => {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    for (const [t, a] of [[0, .02], [.07, .2], [.13, .07], [.2, .1], [.29, .34], [.36, .09], [.6, .02], [.86, .03], [.94, .17], [1, .02]]) g.addColorStop(t, `rgba(255,255,255,${a * f})`);
    return g;
  };
  const pieza = (trazo, x0, x1, f = 1) => { c.beginPath(); trazo(); c.closePath(); c.fillStyle = "#0b0a09"; c.fill(); c.fillStyle = luz(x0, x1, f); c.fill(); };

  // La boquilla apunta a la derecha cuando se ve el frente
  function boquilla() {
    const largo = R * 1.06 * Math.cos(giro), w = R * .2 * Math.abs(Math.sin(giro)) + 5, t = ARRIBA, xt = X + largo, s = Math.sign(largo) || 1;
    pieza(() => {
      c.moveTo(X - s * w, t - 290); c.lineTo(X + s * w, t - 290); c.lineTo(xt + s * w, t - 264); c.quadraticCurveTo(xt + s * (w + 8), t - 246, xt + s * w, t - 226);
      c.lineTo(X - s * w, t - 226);
    }, X - R * .5, X + R * .5, 1.1);
    if (-Math.sin(giro) > .25) { // de frente se ve la salida de la espuma
      c.beginPath(); c.roundRect(xt - w, t - 264, w * 2, 38, 8); c.fillStyle = "#24211f"; c.fill();
      c.beginPath(); c.ellipse(xt, t - 243, w * .42, 9, 0, 0, 7); c.fillStyle = "#000"; c.fill();
    }
  }
  function bomba() {
    const t = ARRIBA, atras = Math.sin(giro) > 0;
    pieza(() => c.roundRect(X - R * .27, t - 190, R * .54, 76, 6), X - R * .27, X + R * .27, 1.1);
    if (atras) boquilla();
    pieza(() => c.roundRect(X - R * .5, t - 290, R, 100, [28, 28, 4, 4]), X - R * .5, X + R * .5, 1.1);
    if (!atras) boquilla();
    pieza(() => c.roundRect(X - R * .62, t - 118, R * 1.24, 112, 12), X - R * .62, X + R * .62, 1.1);
    c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 2;
    const paso = Math.PI * 2 / 70;
    for (let i = 0; i < 70; i++) {
      const a = i * paso + giro; if (Math.cos(a) < .12) continue;
      const x = X + Math.sin(a) * R * .61; c.beginPath(); c.moveTo(x, t - 106); c.lineTo(x, t - 20); c.stroke();
    }
  }
  function cuerpo() {
    const t = ARRIBA, b = ABAJO;
    pieza(() => {
      c.moveTo(X - R, t + 95); c.bezierCurveTo(X - R, t + 25, X - R * .72, t, X - R * .62, t - 14); c.lineTo(X + R * .62, t - 14);
      c.bezierCurveTo(X + R * .72, t, X + R, t + 25, X + R, t + 95); c.lineTo(X + R, b - 22); c.quadraticCurveTo(X + R, b, X + R - 26, b + 6);
      c.quadraticCurveTo(X, b + 24, X - R + 26, b + 6); c.quadraticCurveTo(X - R, b, X - R, b - 22);
    }, X - R, X + R);
  }
  function envolver() {
    const px = etiqueta.width / 161, vuelta = Math.PI * 2;
    for (let x = -R; x < R; x++) {
      const t = Math.asin((x + .5) / R), t2 = Math.asin(Math.min(1, (x + 1.5) / R));
      let f = (t - giro) % vuelta; if (f > Math.PI) f -= vuelta; if (f < -Math.PI) f += vuelta;
      const u = MEDIO + f * 25 / ESC, du = Math.max(.05, (t2 - t) * 25 / ESC);
      if (u < 3 || u + du > 158) continue; // atrás queda un tramo de botella sin etiqueta
      c.drawImage(etiqueta, u * px, 3 * px, du * px, 90 * px, X + x, Y0 + CURVA * Math.cos(t), 2.6, ALTO_ET);
    }
    const g = c.createLinearGradient(X - R, 0, X + R, 0);
    for (const [t, a] of [[0, .75], [.14, 0], [.8, 0], [1, .8]]) g.addColorStop(t, `rgba(0,0,0,${a})`);
    c.fillStyle = luz(X - R, X + R, .5); c.fillRect(X - R, Y0, 2 * R, ALTO_ET + CURVA);
    c.fillStyle = g; c.fillRect(X - R, Y0, 2 * R, ALTO_ET + CURVA);
  }
  function dibujar() {
    cuadro = 0;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, lienzo.width, lienzo.height);
    const k = lienzo.width / ANCHO, cy = Y0 + ALTO_ET * .4, avance = (zoom - 1) / .55; // al acercarse, la etiqueta queda al centro
    c.setTransform(k * zoom, 0, 0, k * zoom, k * X * (1 - zoom), k * (cy * (1 - zoom) + (ALTO / 2 - cy) * avance));
    cuerpo(); bomba(); envolver();
  }
  const pedir = () => { if (!cuadro) cuadro = requestAnimationFrame(dibujar); };
  function medir() {
    const w = Math.round(lienzo.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!w) return;
    lienzo.width = w; lienzo.height = Math.round(w * ALTO / ANCHO); pedir();
  }

  let animacion = 0;
  function ir(giroFin, zoomFin, ms) {
    cancelAnimationFrame(animacion);
    if (quieto.matches) { giro = giroFin; zoom = zoomFin; return pedir(); }
    const g0 = giro, z0 = zoom, inicio = performance.now();
    const paso = (ahora) => {
      const t = Math.min(1, Math.max(0, (ahora - inicio) / ms)), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      giro = g0 + (giroFin - g0) * e; zoom = z0 + (zoomFin - z0) * e; dibujar();
      if (t < 1) animacion = requestAnimationFrame(paso);
    };
    animacion = requestAnimationFrame(paso);
  }
  const cerca = (a) => a + Math.round((giro - a) / (Math.PI * 2)) * Math.PI * 2; // el camino más corto
  const ver = (n) => ir(cerca(VISTAS[n][0]), VISTAS[n][1], 900);
  const vuelta = () => ir(cerca(0) + Math.PI * 2, 1, 2600);

  // Arrastrar: con el dedo, mover de arriba abajo sigue desplazando la página
  let desde = null;
  lienzo.addEventListener("pointerdown", (e) => { cancelAnimationFrame(animacion); desde = e.clientX; lienzo.setPointerCapture(e.pointerId); lienzo.dispatchEvent(new Event("arrastre")); });
  lienzo.addEventListener("pointermove", (e) => { if (desde === null) return; giro += (e.clientX - desde) / (lienzo.clientWidth * R / ANCHO * zoom); desde = e.clientX; pedir(); });
  ["pointerup", "pointercancel"].forEach((n) => lienzo.addEventListener(n, () => { desde = null; }));

  const empezar = () => { alEstarLista(); medir(); new ResizeObserver(medir).observe(lienzo); };
  if (deArchivo) { etiqueta.addEventListener("load", empezar); etiqueta.src = origen; } else setTimeout(empezar);
  return { ver, vuelta };
}

// Dibuja la etiqueta de un producto con sus datos, con las mismas medidas que la de la espuma (161 x 96 mm)
const LETRA_ETIQUETA = { tradicional: '"Rye"', gotica: '"Pirata One"', chicana: '"Mr Dafoe"', fina: '"Playball"', blackwork: '"Metal Mania"', graffiti: '"Sedgwick Ave Display"' };
async function dibujarEtiqueta(p, marca, numero) {
  const letra = LETRA_ETIQUETA[p.letra] || LETRA_ETIQUETA.gotica, E = 13;
  await Promise.all([letra, '"Manufacturing Consent"', '"Yesteryear"', '"Archivo"', '600 20px "Archivo"'].map((f) => document.fonts.load(f.startsWith("600") ? f : `20px ${f}`)));
  const lienzo = document.createElement("canvas"); lienzo.width = 161 * E; lienzo.height = 96 * E;
  const c = lienzo.getContext("2d"); c.scale(E, E);
  const g = c.createLinearGradient(0, 96, 0, 0);
  for (const [t, k] of [[0, "#ff6a00"], [.16, "#e85f00"], [.34, "#8f3a00"], [.52, "#3a1700"], [.7, "#0f0600"], [.82, "#000"]]) g.addColorStop(t, k);
  c.fillStyle = g; c.fillRect(0, 0, 161, 96);

  // Roseta en puntillismo; cada producto tiene otro número de pétalos
  const petalos = [8, 12, 6, 16, 10][numero % 5];
  c.save(); c.beginPath(); c.rect(0, 52, 161, 44); c.clip();
  for (const [cx, cy, r] of [[80.5, 84, 29], [22, 97, 17], [139, 97, 17]]) {
    for (let anillo = 1; anillo <= 5; anillo++) {
      const n = petalos * anillo * 7, base = r * anillo / 5;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, onda = Math.abs(Math.cos(a * petalos / 2 + (anillo % 2) * Math.PI / 2));
        for (let k = 0; k < 4; k++) {
          const q = base * (.72 + .28 * onda) - k * r * .028;
          c.fillStyle = k ? "#ffd9bd" : "#fff"; c.beginPath(); c.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, .19 - k * .035, 0, 7); c.fill();
        }
      }
    }
  }
  c.restore();

  const poner = (texto, x, y, fuente, color, ancho) => { // baja el tamaño si no cabe
    let t = fuente[0]; const f = () => { c.font = `${fuente[2] || 400} ${t}px ${fuente[1]}`; };
    f(); while (c.measureText(texto).width > ancho && t > 2) { t -= .2; f(); }
    c.fillStyle = color; c.fillText(texto, x, y);
  };
  const parrafo = (texto, x, y, t, ancho, color = "#fff", peso = 400) => {
    c.font = `${peso} ${t}px "Archivo"`; c.fillStyle = color; let linea = "";
    for (const palabra of texto.split(" ")) {
      if (linea && c.measureText(`${linea} ${palabra}`).width > ancho) { c.fillText(linea, x, y); y += t * 1.28; linea = palabra; } else linea = linea ? `${linea} ${palabra}` : palabra;
    }
    c.fillText(linea, x, y); return y;
  };
  // Frente
  c.textAlign = "center";
  poner(marca, 80.5, 23.5, [19.7, '"Manufacturing Consent"'], "#fff", 63);
  poner(p.nombre, 80.5, 37, [9.6, letra], "#ff6a00", 62);
  parrafo(p.texto || "", 80.5, 43.5, 3.3, 52);
  // Beneficios
  c.textAlign = "left";
  poner("Para tu sesión", 7, 12.5, [5.6, '"Yesteryear"'], "#ff6a00", 37);
  let y = 15.5;
  (p.puntos || []).slice(0, 6).forEach((t) => { c.fillStyle = "#ff6a00"; c.fillRect(7, y, 37, .2); y = parrafo(t, 7, y + 5, 3.3, 37) + 3; });
  // Datos: lo que no se ha puesto sale "por confirmar"
  y = 11;
  for (const [titulo, clave] of [["Contenido", "contenido"], ["Modo de uso", "uso"], ["Precauciones", "precauciones"], ["Ingredientes", "ingredientes"], ["Hecho en", "origen"], ["Lote y caducidad", "lote"]]) {
    y = parrafo(titulo, 116, y, 3, 38, "#ff6a00", 600) + 3.9;
    y = parrafo(p.datos?.[clave] || "por confirmar", 116, y, 3, 38) + 5.4;
  }
  return lienzo;
}
