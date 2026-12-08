/**
 * CONFIGURACIÓN DE LA BARBERÍA
 * ----------------------------
 * Cambia el nombre, el número de WhatsApp (con código de país, sin + ni espacios)
 * y coloca tus fotos reales en la carpeta `fotos/` y ejecuta `python3 actualizar_galeria.py`.
 */
const BARBER_CONFIG = {
  barberName: "JH BARBER",
  barberOwner: "Jhoseth Morales",
  instagramHandle: "@jhbarber.cl",
  location: "San Diego 333",
  whatsappNumber: "56929567223", // WhatsApp real de Jhoseth (+56 9 2956 7223)
  currencySymbol: "$",
  // Pega aquí el ID del Pixel de Meta (ej: "123456789012345"). Déjalo vacío "" si aún no lo tienes.
  metaPixelId: "",
  // Pega aquí la URL de tu Web App de Google Apps Script para guardar solicitudes en Google Sheets.
  googleSheetsWebhookUrl: "",
};

const UTM_STORAGE_KEY = "jh_barber_utms";
const TRACKED_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];

function initMetaPixel() {
  const pixelId = (BARBER_CONFIG.metaPixelId || "").trim();
  if (!pixelId || typeof window.fbq === "function") return;

  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

  window.fbq("init", pixelId);
  window.fbq("track", "PageView");
}

function trackMetaEvent(eventName, params = {}) {
  if (typeof window.fbq === "function") {
    window.fbq("track", eventName, params);
  }
}

function captureUtmParams() {
  const urlParams = new URLSearchParams(window.location.search);
  let stored = {};
  try {
    stored = JSON.parse(sessionStorage.getItem(UTM_STORAGE_KEY) || "{}");
  } catch {
    stored = {};
  }

  let updated = false;
  TRACKED_PARAMS.forEach((key) => {
    const val = urlParams.get(key);
    if (val) {
      stored[key] = val.trim();
      updated = true;
    }
  });

  if (updated) {
    try {
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
  }
  return stored;
}

function getStoredUtmParams() {
  try {
    return JSON.parse(sessionStorage.getItem(UTM_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function formatUtmSummary(utms) {
  const parts = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]
    .filter((k) => utms[k])
    .map((k) => `${k.replace("utm_", "")}: ${utms[k]}`);
  if (utms.fbclid && parts.length === 0) {
    parts.push("origen: Meta Ads (fbclid)");
  }
  return parts.join(" | ");
}

function parseChileanMobile(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("56")) {
    digits = digits.slice(2);
  }
  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  // Celular chileno: 9 dígitos empezando en 9 (ej: 912345678)
  if (!/^9\d{8}$/.test(digits)) {
    return { valid: false, formatted: raw.trim(), digits: "" };
  }
  // Evitar números falsos repetidos como 900000000 o 911111111
  const subscriber = digits.slice(1);
  if (/^(\d)\1{7}$/.test(subscriber)) {
    return { valid: false, formatted: raw.trim(), digits: "" };
  }
  const formatted = `+56 9 ${digits.slice(1, 5)} ${digits.slice(5, 9)}`;
  return { valid: true, formatted, digits: `56${digits}` };
}

function sendLeadToGoogleSheets(payload) {
  const url = (BARBER_CONFIG.googleSheetsWebhookUrl || "").trim();
  if (!url) return;

  fetch(url, {
    method: "POST",
    mode: "no-cors",
    keepalive: true,
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

// Generador de miniaturas SVG limpias como fallback visual hasta que suban fotos reales
function makePlaceholderPhoto(label, bg1, bg2, emoji) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <rect width="600" height="360" fill="url(#g)"/>
      <circle cx="510" cy="70" r="95" fill="rgba(255,255,255,0.08)"/>
      <circle cx="90" cy="300" r="120" fill="rgba(255,255,255,0.06)"/>
      <text x="50%" y="46%" dominant-baseline="middle" text-anchor="middle" font-size="64">${emoji}</text>
      <text x="50%" y="66%" dominant-baseline="middle" text-anchor="middle" fill="rgba(255,255,255,0.88)" font-family="Inter, sans-serif" font-size="22" font-weight="600">${label}</text>
    </svg>
  `.trim();
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

// Obtiene fotos reales desde fotos/galeria.js si existen en la carpeta
function getFolderPhotos(folderKey) {
  const manifest = window.GALLERY_MANIFEST || {};
  return Array.isArray(manifest[folderKey]) ? manifest[folderKey] : [];
}

function getFirstPhotoOrFallback(folderKey, fallbackUrl) {
  const photos = getFolderPhotos(folderKey);
  return photos.length > 0 ? photos[0] : fallbackUrl;
}

const DATA = {
  services: [
    {
      id: "Corte de cabello",
      price: 12000,
      tag: "Clásico",
      popular: false,
      includes: [
        "Corte a máquina y/o tijera según tu estilo",
        "Terminaciones y contornos definidos con navaja",
        "Peinado final",
      ],
      image: getFirstPhotoOrFallback(
        "estilos/fade",
        makePlaceholderPhoto("Corte de cabello", "#1e293b", "#334155", "💈")
      ),
    },
    {
      id: "Perfilado de barba",
      price: 10000,
      tag: "Barba",
      popular: false,
      includes: [
        "Diseño y simetría de barba",
        "Rebaje y delineado preciso con navaja",
        "Acabado limpio",
      ],
      image: getFirstPhotoOrFallback(
        "estilos/barba",
        makePlaceholderPhoto("Perfilado de barba", "#27272a", "#3f3f46", "🪒")
      ),
    },
    {
      id: "Corte de cabello + cejas",
      price: 15000,
      tag: "Combo",
      popular: false,
      includes: [
        "Corte de cabello personalizado",
        "Perfilado y limpieza de cejas",
        "Terminaciones con navaja",
      ],
      image: getFirstPhotoOrFallback(
        "estilos/fade",
        makePlaceholderPhoto("Corte + Cejas", "#1e1b4b", "#312e81", "✂️")
      ),
    },
    {
      id: "Corte de cabello solo con tijeras",
      price: 15000,
      tag: "Tijera",
      popular: false,
      includes: [
        "Trabajo 100% a tijera con textura y caída natural",
        "Ideal para cabello medio o largo",
        "Peinado y terminaciones",
      ],
      image: getFirstPhotoOrFallback(
        "estilos/tijera",
        makePlaceholderPhoto("Corte Solo con Tijeras", "#3f2e18", "#785322", "✂️")
      ),
    },
    {
      id: "Corte de cabello + barba",
      price: 15000,
      tag: "Combo Top",
      popular: true,
      includes: [
        "Corte de cabello completo",
        "Perfilado y rebaje de barba con navaja",
        "Asesoría de estilo integral",
      ],
      image: getFirstPhotoOrFallback(
        "estilos/barba",
        makePlaceholderPhoto("Corte + Barba", "#1d4ed8", "#1e40af", "🔥")
      ),
    },
    {
      id: "Corte de cabello + limpieza facial",
      price: 18000,
      tag: "Cuidado",
      popular: false,
      includes: [
        "Corte de cabello personalizado",
        "Limpieza facial profunda",
        "Sensación fresca y renovada",
      ],
      image:
        getFolderPhotos("servicios").find((p) => p.includes("limpieza-facial")) ||
        getFirstPhotoOrFallback(
          "servicios",
          makePlaceholderPhoto("Corte + Limpieza Facial", "#0f766e", "#115e59", "✨")
        ),
    },
    {
      id: "Corte de cabello + barba + cejas",
      price: 18000,
      tag: "Triple",
      popular: false,
      includes: [
        "Corte de cabello completo",
        "Perfilado de barba con navaja",
        "Diseño y limpieza de cejas",
      ],
      image: getFirstPhotoOrFallback(
        "estilos/diseno",
        makePlaceholderPhoto("Corte + Barba + Cejas", "#6d28d9", "#4c1d95", "💈")
      ),
    },
    {
      id: "Corte de cabello + barba + cejas + limpieza facial",
      price: 23000,
      tag: "Full VIP",
      popular: false,
      includes: [
        "Corte de cabello completo + perfilado de barba",
        "Diseño y limpieza de cejas",
        "Limpieza facial completa",
      ],
      image:
        getFolderPhotos("servicios").find((p) => p.includes("full-vip")) ||
        getFirstPhotoOrFallback(
          "servicios",
          makePlaceholderPhoto("Servicio Full VIP", "#7c2d12", "#b45309", "👑")
        ),
    },
  ],

  styleRefs: [
    { id: "Fade / Degradado", folder: "estilos/fade", emoji: "💈", colors: ["#1e293b", "#475569"] },
    { id: "Clásico / Tijera", folder: "estilos/tijera", emoji: "✂️", colors: ["#3f2e18", "#785322"] },
    { id: "Barba & Perfilado", folder: "estilos/barba", emoji: "🪒", colors: ["#27272a", "#52525b"] },
    { id: "Diseño / Freestyle", folder: "estilos/diseno", emoji: "⚡", colors: ["#4c1d95", "#6d28d9"] },
  ],

  videos: [
    {
      src: "videos/1111barber.mp4",
      badge: "Reel 1",
      title: "Degradado limpio & precisión",
      subtitle: "8 años de experiencia en cada detalle",
    },
    {
      src: "videos/2. barbermp4.mp4",
      badge: "Reel 2",
      title: "Terminaciones a navaja",
      subtitle: "Contornos definidos y acabado pro",
    },
    {
      src: "videos/IMG_9829.MP4",
      badge: "Reel 3",
      title: "Transformación real",
      subtitle: "Asesoría según tu tipo de rostro",
    },
    {
      src: "videos/Jh 3333.mp4",
      badge: "Reel 4",
      title: "Estilo JH Barber · San Diego 333",
      subtitle: "Corte, barba y cuidado completo",
    },
    {
      src: "videos/4444 .mp4",
      badge: "Reel 5",
      title: "Acabado profesional",
      subtitle: "Reserva tu hora en San Diego 333",
    },
  ],

  schedules: [
    { id: "Mañana (09:00 a 12:00)", letter: "A", label: "Mañana (09:00 a 12:00)" },
    { id: "Tarde (12:00 a 18:00)", letter: "B", label: "Tarde (12:00 a 18:00)" },
    { id: "Noche (18:00 a 20:00)", letter: "C", label: "Noche (18:00 a 20:00)" },
    { id: "Cualquier horario disponible.", letter: "D", label: "Cualquier horario disponible" },
  ],
};

const state = {
  service: null,
  styleRef: null,
  schedule: null,
};

function formatCLP(amount) {
  return `${BARBER_CONFIG.currencySymbol} ${amount.toLocaleString("es-CL")}`;
}

function renderVideoShowcase() {
  const grid = document.getElementById("videoReelsGrid");
  if (!grid || !Array.isArray(DATA.videos)) return;

  DATA.videos.forEach((vid, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "video-reel-card";
    btn.setAttribute("aria-label", `Ver video: ${vid.title}`);
    btn.innerHTML = `
      <video src="${encodeURI(vid.src)}#t=0.5" muted playsinline preload="metadata"></video>
      <div class="video-reel-overlay">
        <span class="video-reel-badge">${vid.badge}</span>
        <span class="video-play-circle" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z"></path>
          </svg>
        </span>
        <div class="video-reel-meta">
          <strong>${vid.title}</strong>
          <span>${vid.subtitle}</span>
        </div>
      </div>
    `;
    const previewVid = btn.querySelector("video");
    btn.addEventListener("mouseenter", () => {
      previewVid.play().catch(() => {});
    });
    btn.addEventListener("mouseleave", () => {
      previewVid.pause();
    });
    btn.addEventListener("click", () => openVideoModal(idx));
    grid.appendChild(btn);
  });
}

const videoModalState = {
  index: 0,
};

function openVideoModal(startIndex) {
  videoModalState.index = startIndex;
  updateVideoModalView();
  document.getElementById("videoModal").hidden = false;
}

function updateVideoModalView() {
  const current = DATA.videos[videoModalState.index];
  if (!current) return;
  const player = document.getElementById("videoModalPlayer");
  player.src = encodeURI(current.src);
  player.play().catch(() => {});
  document.getElementById("videoModalCaption").textContent = `${current.title} — ${current.subtitle}`;
}

function closeVideoModal() {
  const player = document.getElementById("videoModalPlayer");
  player.pause();
  player.removeAttribute("src");
  player.load();
  document.getElementById("videoModal").hidden = true;
}

function stepVideoModal(delta) {
  const len = DATA.videos.length;
  if (!len) return;
  videoModalState.index = (videoModalState.index + delta + len) % len;
  updateVideoModalView();
}

function renderAllOptions() {
  renderVideoShowcase();
  document.getElementById("studioBadge").textContent = BARBER_CONFIG.barberName;

  // 1. Servicios (tarjetas con foto + precio + qué incluye)
  const serviceContainer = document.getElementById("serviceOptions");
  DATA.services.forEach((srv) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "plan-card";
    btn.dataset.value = srv.id;
    btn.innerHTML = `
      <div class="card-photo">
        <img src="${srv.image}" alt="${srv.id}" loading="lazy" />
        <span class="photo-tag">${srv.tag}</span>
        ${srv.popular ? `<span class="popular-badge">Más pedido</span>` : ""}
      </div>
      <div class="card-body">
        <div class="card-title-row">
          <span class="card-title">${srv.id}</span>
          <span class="card-price">${formatCLP(srv.price)}</span>
        </div>
        <ul class="plan-includes">
          ${srv.includes.map((inc) => `<li>${inc}</li>`).join("")}
        </ul>
      </div>
    `;
    btn.addEventListener("click", () => selectField("service", srv, serviceContainer, btn));
    serviceContainer.appendChild(btn);
  });

  // 2. Estilo de referencia + mini galería
  const styleContainer = document.getElementById("styleRefOptions");
  DATA.styleRefs.forEach((styleObj, idx) => {
    const letter = String.fromCharCode(65 + idx);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-btn";
    btn.dataset.value = styleObj.id;
    btn.innerHTML = `<span class="letter-badge">${letter}</span><span>${styleObj.id}</span>`;
    btn.addEventListener("click", () => {
      selectField("styleRef", styleObj.id, styleContainer, btn);
      renderStyleGallery(styleObj);
    });
    styleContainer.appendChild(btn);
  });

  // Mostrar galería inicial del primer estilo
  renderStyleGallery(DATA.styleRefs[0]);

  // 3. Horarios
  const scheduleContainer = document.getElementById("scheduleOptions");
  DATA.schedules.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-btn";
    btn.innerHTML = `<span class="letter-badge">${item.letter}</span><span>${item.label}</span>`;
    btn.addEventListener("click", () => selectField("schedule", item.id, scheduleContainer, btn));
    scheduleContainer.appendChild(btn);
  });

  // Fecha mínima = hoy
  const dateInput = document.getElementById("preferredDate");
  dateInput.min = new Date().toISOString().split("T")[0];
}

const lightboxState = {
  items: [],
  index: 0,
};

function renderStyleGallery(styleObj) {
  const titleEl = document.getElementById("galleryStyleTitle");
  const countEl = document.getElementById("galleryCount");
  const gridEl = document.getElementById("styleGalleryGrid");

  const realPhotos = getFolderPhotos(styleObj.folder);
  const isPlaceholder = realPhotos.length === 0;

  const items = isPlaceholder
    ? [1, 2, 3].map((n) => ({
        src: makePlaceholderPhoto(
          `${styleObj.id} · Foto ${n}`,
          styleObj.colors[0],
          styleObj.colors[1],
          styleObj.emoji
        ),
        caption: `${styleObj.id} — Ejemplo ${n} (coloca fotos en fotos/${styleObj.folder}/)`,
        badge: "Ejemplo",
      }))
    : realPhotos.map((src, idx) => ({
        src,
        caption: `${styleObj.id} — Foto ${idx + 1} de ${realPhotos.length}`,
        badge: "Ampliar",
      }));

  titleEl.textContent = `Estilo: ${styleObj.id}`;
  countEl.textContent = isPlaceholder
    ? `Carpeta: fotos/${styleObj.folder}/`
    : `${realPhotos.length} foto${realPhotos.length === 1 ? "" : "s"}`;

  gridEl.innerHTML = "";
  items.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gallery-thumb";
    btn.innerHTML = `
      <img src="${item.src}" alt="${item.caption}" loading="lazy" />
      <span class="gallery-thumb-badge">${item.badge}</span>
    `;
    btn.addEventListener("click", () => openLightbox(items, idx));
    gridEl.appendChild(btn);
  });
}

function openLightbox(items, startIndex) {
  lightboxState.items = items;
  lightboxState.index = startIndex;
  updateLightboxView();
  document.getElementById("lightboxModal").hidden = false;
}

function updateLightboxView() {
  const current = lightboxState.items[lightboxState.index];
  if (!current) return;
  document.getElementById("lightboxImg").src = current.src;
  document.getElementById("lightboxImg").alt = current.caption;
  document.getElementById("lightboxCaption").textContent = current.caption;
}

function closeLightbox() {
  document.getElementById("lightboxModal").hidden = true;
}

function stepLightbox(delta) {
  const len = lightboxState.items.length;
  if (!len) return;
  lightboxState.index = (lightboxState.index + delta + len) % len;
  updateLightboxView();
}

function selectField(fieldKey, value, container, clickedBtn) {
  state[fieldKey] = value;
  container.querySelectorAll("button").forEach((b) => b.classList.remove("selected"));
  clickedBtn.classList.add("selected");

  const group = container.closest(".field-group");
  clearError(group);
  updateTotalsAndProgress();
}

function clearError(group) {
  if (!group) return;
  group.classList.remove("has-error");
  const err = group.querySelector(".error-msg");
  if (err) err.textContent = "";
}

function setError(group, message) {
  group.classList.add("has-error");
  const err = group.querySelector(".error-msg");
  if (err) err.textContent = message;
}

function calculateTotal() {
  return state.service ? state.service.price : 0;
}

function updateTotalsAndProgress() {
  const total = calculateTotal();
  const formatted = formatCLP(total);

  document.getElementById("stickyTotal").textContent = formatted;
  document.getElementById("summaryTotal").textContent = formatted;

  // Resumen
  const summaryHeadline = document.getElementById("summaryHeadline");
  const summaryList = document.getElementById("summaryList");
  const items = [];

  if (state.service) items.push(["Servicio", `${state.service.id} (${formatCLP(state.service.price)})`]);
  if (state.styleRef) items.push(["Estilo de referencia", state.styleRef]);
  if (state.schedule) items.push(["Horario preferido", state.schedule]);

  summaryHeadline.textContent = state.service
    ? state.service.id
    : "Selecciona un servicio para ver el detalle";

  summaryList.innerHTML = items
    .map(([k, v]) => `<li><span>${k}</span><strong>${v}</strong></li>`)
    .join("");

  // Progreso (5 campos obligatorios)
  const phoneCheck = parseChileanMobile(document.getElementById("phone").value);
  const requiredFields = [
    state.service !== null,
    document.getElementById("fullName").value.trim().length > 0,
    phoneCheck.valid,
    document.getElementById("preferredDate").value.trim().length > 0,
    state.schedule !== null,
  ];
  const completed = requiredFields.filter(Boolean).length;
  const pct = Math.round((completed / requiredFields.length) * 100);
  document.getElementById("progressFill").style.width = `${pct}%`;
}

function validateForm() {
  let firstInvalid = null;

  const checks = [
    { field: "service", valid: state.service !== null, msg: "Elige el servicio que deseas agendar." },
    {
      field: "fullName",
      valid: document.getElementById("fullName").value.trim().length >= 2,
      msg: "Ingresa tu nombre y apellido.",
    },
    {
      field: "phone",
      valid: parseChileanMobile(document.getElementById("phone").value).valid,
      msg: "Ingresa un celular chileno válido (ej: +56 9 1234 5678).",
    },
    {
      field: "preferredDate",
      valid: document.getElementById("preferredDate").value.trim().length > 0,
      msg: "Selecciona una fecha de preferencia.",
    },
    { field: "schedule", valid: state.schedule !== null, msg: "Selecciona un horario preferido." },
  ];

  checks.forEach(({ field, valid, msg }) => {
    const group = document.querySelector(`.field-group[data-field="${field}"]`);
    if (!valid) {
      setError(group, msg);
      if (!firstInvalid) firstInvalid = group;
    } else {
      clearError(group);
    }
  });

  if (firstInvalid) {
    firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }
  return true;
}

function buildWhatsappMessage() {
  const fullName = document.getElementById("fullName").value.trim();
  const phoneParsed = parseChileanMobile(document.getElementById("phone").value);
  const phone = phoneParsed.valid ? phoneParsed.formatted : document.getElementById("phone").value.trim();
  const email = document.getElementById("email").value.trim();
  const preferredDate = document.getElementById("preferredDate").value;
  const notes = document.getElementById("notes").value.trim();
  const total = formatCLP(calculateTotal());
  const utmSummary = formatUtmSummary(getStoredUtmParams());

  const lines = [
    `Hola *${BARBER_CONFIG.barberName}* (${BARBER_CONFIG.barberOwner}), quiero agendar una cita en *${BARBER_CONFIG.location}*:`,
    "",
    `• *Nombre:* ${fullName}`,
    `• *Teléfono:* ${phone}`,
    email ? `• *Correo:* ${email}` : null,
    "",
    `💈 *Servicio seleccionado*`,
    `• *Servicio:* ${state.service.id} (${formatCLP(state.service.price)})`,
    state.styleRef ? `• *Estilo de referencia:* ${state.styleRef}` : null,
    "",
    `📅 *Preferencia de agenda*`,
    `• *Fecha:* ${preferredDate}`,
    `• *Horario:* ${state.schedule}`,
    notes ? `• *Comentarios:* ${notes}` : null,
    "",
    `💰 *Total estimado:* ${total}`,
    utmSummary ? `📊 *Campaña:* ${utmSummary}` : null,
  ];

  return lines.filter((l) => l !== null).join("\n");
}

document.addEventListener("DOMContentLoaded", () => {
  initMetaPixel();
  captureUtmParams();
  renderAllOptions();

  const phoneInput = document.getElementById("phone");
  phoneInput.addEventListener("blur", () => {
    const parsed = parseChileanMobile(phoneInput.value);
    if (parsed.valid) {
      phoneInput.value = parsed.formatted;
      clearError(phoneInput.closest(".field-group"));
      updateTotalsAndProgress();
    }
  });

  ["fullName", "phone", "email", "preferredDate", "notes"].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener("input", () => {
      clearError(el.closest(".field-group"));
      updateTotalsAndProgress();
    });
  });

  const form = document.getElementById("quoteForm");
  const modal = document.getElementById("confirmModal");
  const preview = document.getElementById("whatsappPreview");
  const openBtn = document.getElementById("openWhatsappBtn");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const phoneParsed = parseChileanMobile(phoneInput.value);
    if (phoneParsed.valid) {
      phoneInput.value = phoneParsed.formatted;
    }

    const utms = getStoredUtmParams();
    const message = buildWhatsappMessage();
    const encoded = encodeURIComponent(message);
    const waUrl = `https://wa.me/${BARBER_CONFIG.whatsappNumber}?text=${encoded}`;

    // 1. Evento de conversión en Meta Pixel al enviar la solicitud
    trackMetaEvent("Lead", {
      content_name: state.service.id,
      content_category: state.styleRef || "Barbería",
      value: state.service.price,
      currency: "CLP",
    });

    // 2. Respaldo automático en Google Sheets (aunque el cliente no abra WhatsApp)
    sendLeadToGoogleSheets({
      timestamp: new Date().toISOString(),
      fullName: document.getElementById("fullName").value.trim(),
      phone: phoneParsed.valid ? phoneParsed.formatted : phoneInput.value.trim(),
      email: document.getElementById("email").value.trim(),
      service: state.service.id,
      price: state.service.price,
      styleRef: state.styleRef || "",
      preferredDate: document.getElementById("preferredDate").value,
      schedule: state.schedule,
      notes: document.getElementById("notes").value.trim(),
      utm_source: utms.utm_source || "",
      utm_medium: utms.utm_medium || "",
      utm_campaign: utms.utm_campaign || "",
      utm_content: utms.utm_content || "",
      utm_term: utms.utm_term || "",
      fbclid: utms.fbclid || "",
      pageUrl: window.location.href,
    });

    preview.textContent = message;
    openBtn.href = waUrl;
    modal.hidden = false;
  });

  document.getElementById("closeModalBtn").addEventListener("click", () => {
    modal.hidden = true;
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.hidden = true;
  });

  // Lightbox controls
  const lightbox = document.getElementById("lightboxModal");
  document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
  document.getElementById("lightboxPrev").addEventListener("click", () => stepLightbox(-1));
  document.getElementById("lightboxNext").addEventListener("click", () => stepLightbox(1));
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    const videoModal = document.getElementById("videoModal");
    if (!videoModal.hidden) {
      if (e.key === "Escape") closeVideoModal();
      if (e.key === "ArrowLeft") stepVideoModal(-1);
      if (e.key === "ArrowRight") stepVideoModal(1);
      return;
    }
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  // Video modal controls
  const videoModal = document.getElementById("videoModal");
  document.getElementById("videoModalClose").addEventListener("click", closeVideoModal);
  document.getElementById("videoPrev").addEventListener("click", () => stepVideoModal(-1));
  document.getElementById("videoNext").addEventListener("click", () => stepVideoModal(1));
  videoModal.addEventListener("click", (e) => {
    if (e.target === videoModal) closeVideoModal();
  });
  document.getElementById("videoModalBookBtn").addEventListener("click", () => {
    closeVideoModal();
    document.getElementById("quoteForm").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  updateTotalsAndProgress();
});
