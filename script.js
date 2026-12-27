const $ = (s) => document.querySelector(s);
// ---------- Carrito ----------
const LLAVE = "carritoMadrazo", MAXIMO = 999;
const carrito = new Map(); // nombre del producto -> cantidad
const producto = (n) => DATOS.productos.find((p) => p.nombre === n);
const tienePrecio = (p) => typeof p.precio === "number" && Number.isFinite(p.precio) && p.precio >= 0;
const pesos = (n) => n.toLocaleString("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

// Solo se aceptan links de Mercado Pago, y solo si el producto tiene precio
function linkPago(p) {
  try {
    const u = new URL(p.pago);
    return tienePrecio(p) && u.protocol === "https:" && ["mpago.la", "link.mercadopago.com.mx", "www.mercadopago.com.mx"].includes(u.host) && !u.username ? u.href : "";
  } catch { return ""; }
}
const LETRAS = ["tradicional", "gotica", "chicana", "fina", "blackwork", "graffiti"];

// Lo guardado en el navegador lo puede cambiar cualquiera: solo se acepta lo que existe en el catálogo
function leerGuardado() {
  carrito.clear();
  JSON.parse(localStorage.getItem(LLAVE) || "[]").forEach(([n, c]) => {
    if (producto(n) && Number.isInteger(c) && c > 0 && c <= MAXIMO) carrito.set(n, c);
  });
}
try { leerGuardado(); } catch { /* si el navegador no deja guardar, el carrito funciona igual mientras la página esté abierta */ }

function cambiar(nombre, cantidad) {
  cantidad > 0 ? carrito.set(nombre, Math.min(cantidad, MAXIMO)) : carrito.delete(nombre);
  try { localStorage.setItem(LLAVE, JSON.stringify([...carrito])); } catch { /* igual que arriba */ }
  pintar();
}
// En el orden del catálogo, no en el que se fueron tocando
const renglones = () => DATOS.productos.filter((p) => carrito.has(p.nombre)).map((p) => ({ p, c: carrito.get(p.nombre) }));
function cuentas() {
  const r = renglones(), con = r.filter(({ p }) => tienePrecio(p));
  return { piezas: r.reduce((s, x) => s + x.c, 0), suma: con.reduce((s, { p, c }) => s + p.precio * c, 0), con: con.length, sin: r.length - con.length };
}

function control(nombre) {
  const d = document.createElement("div");
  d.className = "cantidad"; d.setAttribute("role", "group"); d.setAttribute("aria-label", `Cantidad de ${nombre}`);
  d.innerHTML = `<button type="button" data-paso="-1">−</button><output></output><button type="button" data-paso="1">+</button>`;
  const [menos, mas] = d.querySelectorAll("button");
  menos.setAttribute("aria-label", `Quitar uno de ${nombre}`); mas.setAttribute("aria-label", `Agregar uno de ${nombre}`);
  d.addEventListener("click", (e) => { const p = e.target.dataset.paso; if (p) cambiar(nombre, (carrito.get(nombre) || 0) + Number(p)); });
  return d;
}

// Botella que gira, con sus botones. Si algo falla se queda la foto fija, cuando la hay
function montarGiro(marco, p, numero) {
  const partes = document.createElement("template");
  partes.innerHTML = `<canvas role="img" hidden></canvas><div class="vistas" role="group" hidden><button type="button" data-vista="frente" aria-pressed="true">Frente</button><button type="button" data-vista="beneficios" aria-pressed="false">Beneficios</button><button type="button" data-vista="datos" aria-pressed="false">Datos</button><button type="button" data-vista="vuelta">Girar 360°</button></div><figcaption><span class="pista" hidden>Arrastra para girar. </span><span class="ilustrativa" hidden>Imagen ilustrativa</span></figcaption>`;
  marco.append(partes.content);
  const m = (q) => marco.querySelector(q), lienzo = m("canvas"), vistas = m(".vistas"), botones = [...vistas.children];
  m(".ilustrativa").hidden = !p.ilustrativa;
  if (!p.giro && !p.forma) return;
  const marcar = (v) => botones.forEach((b) => { if (b.dataset.vista !== "vuelta") b.setAttribute("aria-pressed", b.dataset.vista === v); });
  lienzo.setAttribute("aria-label", `${p.nombre} ${DATOS.marca}, empaque que se puede girar`);
  vistas.setAttribute("aria-label", `Girar ${p.nombre}`);
  let tocada = false, botella;
  const lista = () => {
    const foto = m("img"); if (foto) foto.hidden = true;
    lienzo.hidden = vistas.hidden = m(".pista").hidden = false;
    // Una vuelta la primera vez que se ve, para que se note que gira
    const ojo = new IntersectionObserver(([e]) => { if (e.isIntersecting) { ojo.disconnect(); if (!tocada) botella?.vuelta(); } }, { threshold: .6 });
    ojo.observe(lienzo);
  };
  // Se prepara hasta que está por verse, para que la página abra rápido
  const cerca = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    cerca.disconnect();
    try {
      botella = await (p.forma ? girarEmpaque(lienzo, p, DATOS.marca, numero, lista) : girarBotella(lienzo, p.giro, lista));
    } catch (error) { console.error(`No se pudo mostrar el giro de ${p.nombre}`, error); }
  }, { rootMargin: "600px" });
  cerca.observe(marco);
  lienzo.addEventListener("arrastre", () => { tocada = true; marcar(""); });
  botones.forEach((b) => b.addEventListener("click", () => {
    tocada = true;
    if (b.dataset.vista === "vuelta") { marcar("frente"); botella.vuelta(); } else { marcar(b.dataset.vista); botella.ver(b.dataset.vista); }
  }));
}

// Catálogo
const filas = new Map(), estrella = DATOS.productos.find((p) => p.estrella);
DATOS.productos.forEach((p) => {
  const f = document.createElement("div");
  f.className = "pieza";
  f.innerHTML = `<div class="pieza-texto"><strong></strong><small></small><span class="contenido"></span></div><p class="precio"></p><button class="agregar" type="button">Agregar</button>`;
  f.querySelector("strong").textContent = p.nombre;
  if (LETRAS.includes(p.letra)) f.querySelector("strong").classList.add(`letra-${p.letra}`);
  f.querySelector("small").textContent = p.texto;
  f.querySelector(".contenido").textContent = p.datos?.contenido || "";
  f.querySelector(".precio").textContent = tienePrecio(p) ? pesos(p.precio) : "";
  const agregar = f.querySelector(".agregar"), c = control(p.nombre);
  agregar.setAttribute("aria-label", `Agregar ${p.nombre} al carrito`);
  agregar.addEventListener("click", () => { cambiar(p.nombre, 1); c.lastElementChild.focus(); });
  c.addEventListener("click", () => { if (!carrito.has(p.nombre)) agregar.focus(); });
  f.append(c);
  if (linkPago(p)) {
    const a = document.createElement("a");
    a.className = "pagar"; a.href = linkPago(p); a.textContent = "Pagar una pieza con Mercado Pago"; a.setAttribute("aria-label", `Pagar una pieza de ${p.nombre} con Mercado Pago`);
    a.target = "_blank"; a.rel = "noopener noreferrer";
    f.append(a);
  }
  if (p.puntos?.length) {
    const ul = document.createElement("ul");
    ul.className = "puntos";
    p.puntos.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.append(li); });
    f.append(ul);
  }
  if (p === estrella) {
    f.className = "destacado";
    const foto = $(".estrella-foto img");
    foto.src = p.foto; foto.alt = `Botella de ${p.nombre} ${DATOS.marca}`;
    montarGiro($(".estrella-foto"), p, 0);
    $("#estrella-texto").append(f); $("#estrella").hidden = false;
  } else if (Object.hasOwn(EMPAQUES, p.forma || "")) {
    const t = document.createElement("article"), marco = document.createElement("figure");
    t.className = "tarjeta"; f.className = "ficha"; f.querySelector(".puntos")?.remove(); // los beneficios van en la botella
    t.append(marco, f); $("#tarjetas").append(t); $("#mas").hidden = false;
    montarGiro(marco, p, $("#tarjetas").children.length - 1);
  } else $("#hoja").append(f);
  filas.set(p.nombre, { f, agregar, c });
});

$("#catalogo").hidden = !$("#hoja").children.length;

// Panel del carrito: los renglones se conservan para no perder el foco al cambiar cantidades
const enPanel = new Map();
function pintarPanel() {
  enPanel.forEach((li, n) => { if (!carrito.has(n)) { li.remove(); enPanel.delete(n); } });
  renglones().forEach(({ p, c }) => {
    let li = enPanel.get(p.nombre);
    if (!li) {
      li = document.createElement("li");
      li.innerHTML = `<div><strong></strong><p class="importe"></p></div>`;
      li.querySelector("strong").textContent = p.nombre;
      const q = document.createElement("button");
      q.type = "button"; q.className = "quitar"; q.textContent = "Quitar"; q.setAttribute("aria-label", `Quitar ${p.nombre} del carrito`);
      q.addEventListener("click", () => { cambiar(p.nombre, 0); $("#cerrar").focus(); });
      const g = control(p.nombre);
      g.addEventListener("click", () => { if (!carrito.has(p.nombre)) $("#cerrar").focus(); });
      li.append(g, q); enPanel.set(p.nombre, li);
    }
    li.querySelector(".importe").textContent = tienePrecio(p) ? `${pesos(p.precio)} c/u, ${pesos(p.precio * c)}` : "Precio por confirmar";
    li.querySelector("output").textContent = c;
    $("#carrito-lista").append(li);
  });
}

function textoLista() {
  const quien = document.querySelector("input[name=quien]:checked").value;
  const ciudad = $("#ciudad").value.trim(), nota = $("#nota").value.trim();
  const r = renglones(), t = cuentas();
  let m = `Hola, ${DATOS.marca}. ${quien}${ciudad ? ` en ${ciudad}` : ""}.\n`;
  if (!r.length) m += "Quiero informes de sus productos.\n";
  else {
    m += `Quiero pedir:\n${r.map(({ p, c }) => `- ${c} x ${p.nombre}${tienePrecio(p) ? ` (${pesos(p.precio * c)})` : ""}`).join("\n")}\n`;
    if (t.con) m += `${t.sin ? "Suma de lo que tiene precio" : "Total sin envío"}: ${pesos(t.suma)}\n`;
  }
  if (nota) m += `${nota}\n`;
  return m + (r.length && !t.sin ? "¿Me confirman disponibilidad y envío?" : "¿Me pasan precios y disponibilidad?");
}
const TEXTOS = {
  directo: () => `Hola, ${DATOS.marca}. Quiero informes de sus productos.`,
  mayoreo: () => `Hola, ${DATOS.marca}. Tengo un estudio o tienda y quiero una cotización por volumen.`,
  lista: textoLista
};
// Un número internacional tiene de 11 a 15 cifras; si no cumple, no se arma ningún enlace
const cifras = String(DATOS.whatsapp || "").replace(/[\s()+-]/g, "");
const numero = /^[1-9]\d{10,14}$/.test(cifras) ? cifras : "";
// Un emoji cortado a la mitad por el límite de texto rompería el enlace
const paraEnlace = (t) => encodeURIComponent(t.toWellFormed ? t.toWellFormed() : t.replace(/[\ud800-\udfff]/g, ""));

function pintar() {
  $("#mensaje").textContent = textoLista();
  const t = cuentas();
  $("#cuenta").textContent = t.piezas;
  $("#ver-carrito").setAttribute("aria-label", `Ver carrito, ${t.piezas} ${t.piezas === 1 ? "pieza" : "piezas"}`);
  filas.forEach(({ f, agregar, c }, n) => {
    const si = carrito.has(n);
    f.classList.toggle("elegida", si); agregar.hidden = si; c.hidden = !si;
    c.querySelector("output").textContent = carrito.get(n) || 0;
  });
  // El foco puede quedar en un botón que se escondió; los eventos de cada fila lo regresan
  pintarPanel();
  $("#carrito-pie").hidden = !t.piezas; $("#carrito-vacio").hidden = !!t.piezas;
  $("#total-nombre").textContent = t.sin && t.con ? "Suma parcial" : "Total";
  $("#total").textContent = t.con ? pesos(t.suma) : "Por confirmar";
  $("#total-nota").textContent = t.sin ? "Te confirmamos precio y envío por WhatsApp." : "El envío se confirma por WhatsApp.";
  document.querySelectorAll("[data-wa]").forEach((a) => {
    if (!numero) return;
    a.href = `https://wa.me/${numero}?text=${paraEnlace(TEXTOS[a.dataset.wa]())}`;
    a.target = "_blank"; a.rel = "noopener noreferrer";
  });
}
if (!numero) {
  $("#borrador").hidden = false;
  $("#borrador").textContent = "Vista previa: las fotos y varios productos son de ejemplo, y todavía no se envían pedidos.";
  document.querySelectorAll("[data-wa]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    $("#aviso").textContent = "En esta vista previa todavía no se envían pedidos.";
    $("#pedido").scrollIntoView();
  }));
}
$("#formulario").addEventListener("input", pintar);
$("#formulario").addEventListener("submit", (e) => e.preventDefault());

const pie = $("#pie-datos");
if (DATOS.ciudad) pie.append(`, ${DATOS.ciudad}`);
if (/^[\w.]{1,30}$/.test(DATOS.instagram || "")) {
  const a = document.createElement("a");
  a.href = `https://instagram.com/${encodeURIComponent(DATOS.instagram)}`; a.textContent = "Instagram"; a.target = "_blank"; a.rel = "noopener noreferrer";
  pie.after(a);
}
// Abrir y cerrar el carrito
const panel = $("#carrito");
$("#ver-carrito").addEventListener("click", () => panel.showModal());
$("#cerrar").addEventListener("click", () => panel.close());
$("#vaciar").addEventListener("click", () => { [...carrito.keys()].forEach((n) => cambiar(n, 0)); $("#cerrar").focus(); });
panel.addEventListener("click", (e) => { if (e.target === panel) panel.close(); });
["#continuar", "#ir-productos"].forEach((s) => $(s).addEventListener("click", (e) => {
  e.preventDefault(); panel.close();
  $(e.currentTarget.getAttribute("href")).scrollIntoView();
}));
// Si el carrito cambia en otra pestaña, esta se pone al día
addEventListener("storage", (e) => { if (e.key === LLAVE) { try { leerGuardado(); } catch { /* dato dañado: se queda vacío */ } pintar(); } });
pintar();
