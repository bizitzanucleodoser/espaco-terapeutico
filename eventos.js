/* BIZITZA — GESTÃO E DIVULGAÇÃO DE EVENTOS */
const SUPABASE_URL = "https://nuytszyvuwaryvhspvbo.supabase.co";
const SUPABASE_KEY = "sb_publishable_7p6Bvm5Msdmr-BiqOahixg_QNkNJdK5";
const ADMIN_EMAIL = "bizitzajarcastro@gmail.com";
const EVENTS_BUCKET = "eventos-bizitza";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
const upcomingEl = $("upcoming-events"), archivedEl = $("archived-events");
const loginBox = $("events-admin-login"), editorBox = $("events-admin-editor");
const messageEl = $("events-admin-message"), eventForm = $("event-form");
let loadedEvents = [];
const euro = new Intl.NumberFormat("pt-PT", {style:"currency", currency:"EUR"});
$("events-year").textContent = new Date().getFullYear();

function escapeHTML(value="") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

function videoEmbed(url) {
  try {
    const u = new URL(url);
    let id = "";

    if (u.hostname.includes("youtu.be")) {
      id = u.pathname.slice(1).split("/")[0];
    } else if (u.hostname.includes("youtube.com")) {
      id = u.searchParams.get("v") ||
           u.pathname.split("/").filter(Boolean).pop();
    } else if (u.hostname.includes("vimeo.com")) {
      const vimeoId = u.pathname.split("/").filter(Boolean).pop();
      return /^\d+$/.test(vimeoId)
        ? `https://player.vimeo.com/video/${vimeoId}`
        : null;
    }

    return id
      ? `https://www.youtube.com/embed/${encodeURIComponent(id)}`
      : null;

  } catch {
    return null;
  }
}

function youtubeThumbnail(url) {
  try {
    const u = new URL(url);
    let id = "";

    if (u.hostname.includes("youtu.be")) {
      id = u.pathname.slice(1).split("/")[0];
    } else if (u.hostname.includes("youtube.com")) {
      id = u.searchParams.get("v") ||
           u.pathname.split("/").filter(Boolean).pop();
    }

    return id
      ? `https://img.youtube.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`
      : null;
  } catch {
    return null;
  }
}

function mediaMarkup(item) {
  if (item.media_type === "video") {
    return `<button class="event-media-button" type="button"
      data-media="video" data-url="${escapeHTML(item.media_url)}"
      aria-label="Ver vídeo: ${escapeHTML(item.title)}">
      <span class="event-play">▶</span>
    </button>`;
  }

  return `<button class="event-media-button" type="button"
    data-media="image" data-url="${escapeHTML(item.media_url || "")}"
    aria-label="Ampliar imagem: ${escapeHTML(item.title)}"></button>`;
}

/* CARTÕES DOS EVENTOS */
function priceMarkup(item) {
  const options = [
    {label:item.price_label_1, value:item.price_value_1},
    {label:item.price_label_2, value:item.price_value_2}
  ].filter(option => option.label && option.value !== null && option.value !== undefined && option.value !== "");

  if (!options.length) return "";
  return `<div class="event-prices"><span class="event-prices-heading">VALORES DE INSCRIÇÃO</span>
    ${options.map(option => `<div class="event-price-row"><span>${escapeHTML(option.label)}</span><strong>${euro.format(Number(option.value))}</strong></div>`).join("")}
  </div>`;
}

function availabilityMarkup(item) {
  if (item.available_spots === null || item.available_spots === undefined || item.available_spots === "") return "";
  const available = Math.max(0, Number(item.available_spots));
  const threshold = Number(item.alert_threshold ?? 5);
  if (available === 0) {
    return `<div class="event-availability is-sold-out"><strong>Vagas esgotadas</strong></div>`;
  }
  const warning = threshold > 0 && available <= threshold;
  return `<div class="event-availability ${warning ? "is-low" : ""}">
    <span>Vagas disponíveis</span><strong>${available}</strong>
    ${warning ? `<em>Últimas vagas disponíveis!</em>` : ""}
  </div>`;
}

function card(item, allowRegistration = false) {
  const thumbnail = item.media_type === "video" ? youtubeThumbnail(item.media_url) : null;
  const image = item.media_type === "image" && item.media_url
    ? `<img src="${escapeHTML(item.media_url)}" alt="${escapeHTML(item.title)}" loading="lazy">`
    : thumbnail
      ? `<img src="${escapeHTML(thumbnail)}" alt="${escapeHTML(item.title)}" loading="lazy">`
      : `<div class="events-empty">Vídeo disponível para visualização</div>`;

  const date = item.event_date
    ? new Date(item.event_date).toLocaleString("pt-PT", {dateStyle:"long", timeStyle:"short"})
    : "Data a anunciar";
  const soldOut = item.available_spots !== null && item.available_spots !== undefined && Number(item.available_spots) <= 0;
  const registrationButton = allowRegistration
    ? `<button class="bizitza-register-button ${soldOut ? "is-sold-out" : ""}" type="button" data-register="${escapeHTML(item.id)}">${soldOut ? "Vagas esgotadas" : "Inscrição"}</button>`
    : "";
  const waitlistMediaButton = allowRegistration && soldOut
    ? `<button class="bizitza-waitlist-on-media" type="button" data-waitlist="${escapeHTML(item.id)}">VAGAS</button>`
    : "";

  return `
    <article class="event-card">
      <div class="event-media">${image}${mediaMarkup(item)}${waitlistMediaButton}</div>
      <div class="event-body">
        ${priceMarkup(item)}
        <span class="event-date">${escapeHTML(date)}</span>
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.description)}</p>
        <div class="event-meta">${item.location ? `<span><strong>Local:</strong> ${escapeHTML(item.location)}</span>` : ""}</div>
        ${item.signup_info ? `<a class="event-signup" href="mailto:bizitzajarcastro@gmail.com?subject=${encodeURIComponent("Informações sobre " + item.title)}">${escapeHTML(item.signup_info)}</a>` : ""}
        ${availabilityMarkup(item)}
        ${registrationButton}
      </div>
    </article>`;
}

/* CARREGAR EVENTOS */
async function loadEvents() {
  const {data,error} = await db.from("eventos_bizitza").select("*").order("event_date", {ascending:true, nullsFirst:false});
  if (error) {
    console.error(error);
    upcomingEl.innerHTML = '<p class="events-empty">Não foi possível carregar os eventos. A configuração inicial da agenda poderá ainda estar por concluir.</p>';
    archivedEl.innerHTML = "";
    return;
  }
  loadedEvents = data || [];
  const upcoming = loadedEvents.filter(x => x.status === "upcoming");
  const archived = loadedEvents.filter(x => x.status === "archived").reverse();
  upcomingEl.innerHTML = upcoming.length ? upcoming.map(item => card(item,true)).join("") : '<p class="events-empty">De momento, não existem eventos em divulgação. Volta em breve.</p>';
  archivedEl.innerHTML = archived.length ? archived.map(item => card(item,false)).join("") : '<p class="events-empty">Ainda não existem eventos no arquivo.</p>';
  updateWaitlistFloatingButton(upcoming);
}

/* VISUALIZAÇÃO DE FOTOGRAFIAS E VÍDEOS */
function showMedia(type,url) {
  const box = $("event-dialog-content");
  box.replaceChildren();

  if (type === "image") {
    const img = document.createElement("img");
    img.src = url;
    img.alt = "Imagem do evento";
    box.append(img);
  } else {
    const src = videoEmbed(url);

    if (!src) {
      messageEl.textContent = "A ligação do vídeo não é válida. Usa uma ligação pública do YouTube ou Vimeo.";
      return;
    }

    const frame = document.createElement("iframe");
    frame.src = src;
    frame.title = "Vídeo do evento";
    frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.allowFullscreen = true;
    box.append(frame);
  }

  $("event-dialog").showModal();
}

/* INSCRIÇÕES — WHATSAPP */
const BIZITZA_WHATSAPP_NUMBER = "351916671574";
const BIZITZA_WHATSAPP_GROUP = "https://chat.whatsapp.com/HHHtJ15pn6S8lKChMTbxST?s=cl&p=a&iam=2";

let selectedRegistrationEvent = "";

/* ESTILO DO BOTÃO E DO FORMULÁRIO */
function addRegistrationStyles() {
  if (document.getElementById("bizitza-registration-styles")) return;

  const style = document.createElement("style");
  style.id = "bizitza-registration-styles";

  style.textContent = `
    .bizitza-register-button {
      display: inline-block;
      margin-top: 18px;
      padding: 13px 27px;
      border: 0;
      border-radius: 30px;
      background: #d98fa5;
      color: #fff;
      font: 700 14px/1.2 Manrope, sans-serif;
      letter-spacing: .08em;
      text-transform: uppercase;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(150, 75, 100, .2);
      animation: bizitza-register-pulse 1.35s ease-in-out infinite;
    }

    .bizitza-register-button:hover {
      background: #c47790;
    }

    .bizitza-register-button:focus-visible,
    .bizitza-registration-dialog button:focus-visible,
    .bizitza-registration-dialog input:focus-visible {
      outline: 3px solid #3f4c46;
      outline-offset: 3px;
    }

    @keyframes bizitza-register-pulse {
      0%, 100% {
        opacity: 1;
        transform: scale(1);
      }
      50% {
        opacity: .68;
        transform: scale(1.035);
      }
    }

    .bizitza-registration-dialog {
      width: min(92vw, 480px);
      max-width: 480px;
      padding: 0;
      border: 0;
      border-radius: 18px;
      color: #3f4c46;
      box-shadow: 0 18px 60px rgba(0,0,0,.25);
    }

    .bizitza-registration-dialog::backdrop {
      background: rgba(24, 35, 30, .68);
    }

    .bizitza-registration-content {
      position: relative;
      padding: 30px 26px 26px;
    }

    .bizitza-registration-content h2 {
      margin: 0 35px 8px 0;
      color: #3f4c46;
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 2rem;
    }

    .bizitza-registration-content > p {
      margin: 0 0 18px;
      line-height: 1.55;
    }

    .bizitza-registration-close {
      position: absolute;
      top: 10px;
      right: 14px;
      border: 0;
      background: transparent;
      color: #3f4c46;
      font-size: 30px;
      cursor: pointer;
    }

    .bizitza-registration-form label {
      display: block;
      margin: 14px 0 6px;
      font-weight: 600;
    }

    .bizitza-registration-form input {
      box-sizing: border-box;
      width: 100%;
      margin-top: 6px;
      padding: 12px 13px;
      border: 1px solid #c9d0ca;
      border-radius: 9px;
      font: inherit;
    }

    .bizitza-registration-submit {
      width: 100%;
      margin-top: 20px;
      padding: 13px 18px;
      border: 0;
      border-radius: 28px;
      background: #d98fa5;
      color: white;
      font: 700 14px Manrope, sans-serif;
      cursor: pointer;
    }

    .bizitza-registration-submit:hover {
      background: #c47790;
    }

    .bizitza-registration-note {
      margin: 14px 0 0 !important;
      font-size: .88rem;
    }

    .bizitza-registration-group {
      display: inline-block;
      margin-top: 12px;
      color: #3f4c46;
    }

    .bizitza-register-button.is-sold-out {
      background: #7b817a;
      animation: none;
    }
    .event-prices {
      margin: 0 0 17px;
      padding: 14px 16px;
      border: 1px solid #e5dacb;
      border-radius: 12px;
      background: #f7f3ed;
    }
    .event-prices-heading { display:block; margin-bottom:8px; color:#71806d; font-size:10px; font-weight:700; letter-spacing:.12em; }
    .event-price-row { display:flex; justify-content:space-between; gap:14px; padding:5px 0; color:#45483d; font-size:13px; }
    .event-price-row strong { white-space:nowrap; color:#3f4c46; }
    .event-availability { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:18px; padding:12px 14px; border-radius:10px; background:#eef2ec; color:#435342; font-size:13px; }
    .event-availability strong { margin-left:auto; font-size:20px; }
    .event-availability em { flex-basis:100%; color:#a66c43; font-size:12px; font-style:normal; font-weight:700; }
    .event-availability.is-low { background:#f8f0e6; color:#8a603d; }
    .event-availability.is-sold-out { background:#f3e9e6; color:#8a5147; }
    .event-availability.is-sold-out strong { margin:0; font-size:13px; }
    .event-media { position:relative; isolation:isolate; }
    .event-media-button { position:absolute; inset:0; z-index:1; }
    .bizitza-waitlist-on-media { position:absolute; z-index:10; top:16px; right:16px; display:inline-flex; align-items:center; justify-content:center; min-height:42px; border:1px solid rgba(255,255,255,.82); border-radius:28px; padding:10px 22px; background:#596b55; color:#fff; font:700 13px/1.2 Manrope,sans-serif; letter-spacing:.1em; box-shadow:0 7px 20px rgba(0,0,0,.28); cursor:pointer; pointer-events:auto; }
    .bizitza-waitlist-on-media:hover { background:#455541; transform:translateY(-1px); }
    .bizitza-waitlist-on-media:focus-visible { outline:3px solid #fff; outline-offset:3px; }
    .bizitza-waitlist-message { width:min(92vw,480px); max-width:480px; padding:0; border:0; border-radius:18px; color:#3f4c46; box-shadow:0 18px 60px rgba(0,0,0,.25); }
    .bizitza-waitlist-message::backdrop { background:rgba(24,35,30,.68); }
    .bizitza-waitlist-content { position:relative; padding:30px 26px 26px; }
    .bizitza-waitlist-content h2 { margin:0 35px 8px 0; color:#3f4c46; font:400 2rem "Cormorant Garamond",Georgia,serif; }
    .bizitza-waitlist-content p { line-height:1.55; }
    .bizitza-waitlist-content label { display:block; margin:14px 0 6px; font-weight:600; }
    .bizitza-waitlist-content input { box-sizing:border-box; width:100%; padding:12px 13px; border:1px solid #c9d0ca; border-radius:9px; font:inherit; }
    .bizitza-waitlist-content textarea { box-sizing:border-box; width:100%; min-height:68px; padding:12px; border:1px solid #c9d0ca; border-radius:9px; font:inherit; resize:vertical; }
    .bizitza-waitlist-content button[type="submit"] { width:100%; margin-top:18px; padding:13px 18px; border:0; border-radius:28px; background:#596b55; color:white; font:700 14px Manrope,sans-serif; cursor:pointer; }
    .bizitza-waitlist-close { position:absolute; top:10px; right:14px; border:0; background:transparent; color:#3f4c46; font-size:30px; cursor:pointer; }
    .bizitza-waitlist-status { margin:12px 0 0; font-size:13px; }
    @media (prefers-reduced-motion: reduce) { .bizitza-register-button { animation:none; } }
  `;

  document.head.appendChild(style);
}

/* CRIAR FORMULÁRIO */
function createRegistrationDialog() {
  if (document.getElementById("bizitza-registration-dialog")) return;

  addRegistrationStyles();

  const dialog = document.createElement("dialog");
  dialog.id = "bizitza-registration-dialog";
  dialog.className = "bizitza-registration-dialog";
  dialog.setAttribute("aria-labelledby", "bizitza-registration-title");

  dialog.innerHTML = `
    <div class="bizitza-registration-content">

      <button class="bizitza-registration-close"
        type="button" aria-label="Fechar">×</button>

      <h2 id="bizitza-registration-title">Inscrição no evento</h2>

      <p id="bizitza-registration-event-name"></p>
      <p id="bizitza-registration-soldout" hidden class="bizitza-registration-note">Lamentamos, mas não há nenhuma vaga disponível.</p>
      <button id="bizitza-registration-waitlist" class="bizitza-registration-submit" type="button" hidden>Quero saber do próximo evento</button>

      <form id="bizitza-registration-form"
        class="bizitza-registration-form">

        <label for="bizitza-registration-name">Nome completo</label>
        <input id="bizitza-registration-name"
          name="name"
          type="text"
          maxlength="120"
          autocomplete="name"
          required>

        <label for="bizitza-registration-phone">Contacto telefónico</label>
        <input id="bizitza-registration-phone"
          name="phone"
          type="tel"
          maxlength="25"
          autocomplete="tel"
          inputmode="tel"
          placeholder="O teu número de contacto"
          required>

        <button class="bizitza-registration-submit" type="submit">
          Continuar para WhatsApp
        </button>
      </form>

      <p class="bizitza-registration-note">
        A inscrição não fica confirmada automaticamente.
        Está sujeita à confirmação da organização e à disponibilidade de vagas.
      </p>

      <a class="bizitza-registration-group"
        href="${BIZITZA_WHATSAPP_GROUP}"
        target="_blank"
        rel="noopener noreferrer">
        Consultar o grupo WhatsApp ↗
      </a>

    </div>
  `;

  document.body.appendChild(dialog);

  dialog.querySelector(".bizitza-registration-close")
    .addEventListener("click", () => dialog.close());

  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  dialog.querySelector("#bizitza-registration-form")
    .addEventListener("submit", event => {

      event.preventDefault();

      const name = dialog.querySelector("#bizitza-registration-name").value.trim();
      const phone = dialog.querySelector("#bizitza-registration-phone").value.trim();

      if (!name || !phone) return;

      const message = [
        "Olá! Gostaria de me inscrever no evento do Bizitza.",
        "",
        `Evento: ${selectedRegistrationEvent}`,
        `Nome: ${name}`,
        `Contacto: ${phone}`,
        "",
        "Obrigado pela sua confiança, a sua inscrição aguarda confirmação."
      ].join("\n");

      const whatsappUrl =
        `https://wa.me/${BIZITZA_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

      window.open(whatsappUrl, "_blank", "noopener,noreferrer");

      dialog.close();
      event.target.reset();
    });
}

/* ABRIR FORMULÁRIO DE INSCRIÇÃO */
function openRegistrationDialog(eventItem) {
  createRegistrationDialog();
  selectedRegistrationEvent = eventItem.title;
  const dialog = document.getElementById("bizitza-registration-dialog");
  const soldOut = eventItem.available_spots !== null && eventItem.available_spots !== undefined && Number(eventItem.available_spots) <= 0;
  dialog.querySelector("#bizitza-registration-event-name").textContent = eventItem.title;
  dialog.querySelector("#bizitza-registration-soldout").hidden = !soldOut;
  dialog.querySelector("#bizitza-registration-waitlist").hidden = !soldOut;
  dialog.querySelector("#bizitza-registration-form").hidden = soldOut;
  dialog.showModal();
  if (!soldOut) dialog.querySelector("#bizitza-registration-name").focus();
  const waitlistButton = dialog.querySelector("#bizitza-registration-waitlist");
  waitlistButton.onclick = () => { dialog.close(); openWaitlistDialog(eventItem.title); };
}

/* LISTA DE INTERESSE PARA O PRÓXIMO EVENTO */
function updateWaitlistFloatingButton() {
  // O botão VAGAS é agora apresentado sobre a imagem/vídeo de cada evento esgotado.
  // Remove qualquer botão fixo antigo, caso exista numa navegação sem recarregar.
  document.getElementById("bizitza-waitlist-float")?.remove();
}

function createWaitlistDialog() {
  if (document.getElementById("bizitza-waitlist-dialog")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "bizitza-waitlist-dialog";
  dialog.className = "bizitza-waitlist-message";
  dialog.innerHTML = `
    <div class="bizitza-waitlist-content">
      <button class="bizitza-waitlist-close" type="button" aria-label="Fechar">×</button>
      <h2>Garante o teu lugar no próximo evento.</h2>
      <p>Deixa-nos os teus dados e entraremos em contacto quando houver uma nova oportunidade.</p>
      <form id="bizitza-waitlist-form">
        <label for="bizitza-waitlist-name">Nome</label>
        <input id="bizitza-waitlist-name" name="name" maxlength="120" autocomplete="name" required>
        <label for="bizitza-waitlist-phone">Contacto</label>
        <input id="bizitza-waitlist-phone" name="phone" type="tel" maxlength="25" autocomplete="tel" required>
        <label for="bizitza-waitlist-text">Mensagem</label>
        <textarea id="bizitza-waitlist-text" readonly>Quero garantir a minha vaga para o próximo evento</textarea>
        <button type="submit">Enviar pedido pelo WhatsApp</button>
        <p id="bizitza-waitlist-status" class="bizitza-waitlist-status" role="status"></p>
      </form>
    </div>`;
  document.body.appendChild(dialog);
  dialog.querySelector(".bizitza-waitlist-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  dialog.querySelector("#bizitza-waitlist-form").addEventListener("submit", event => {
    event.preventDefault();
    const name = dialog.querySelector("#bizitza-waitlist-name").value.trim();
    const phone = dialog.querySelector("#bizitza-waitlist-phone").value.trim();
    if (!name || !phone) return;
    const message = [
      "Olá! Tenho interesse em garantir uma vaga para o próximo evento do Bizitza.",
      `Nome: ${name}`,
      `Contacto: ${phone}`,
      "Quero garantir a minha vaga para o próximo evento"
    ].join("\n");
    const url = `https://wa.me/${BIZITZA_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    dialog.querySelector("#bizitza-waitlist-status").textContent = "O WhatsApp foi aberto com a mensagem preparada. Para concluir o pedido, carrega em Enviar na conversa.";
    event.target.reset();
    dialog.querySelector("#bizitza-waitlist-text").value = "Quero garantir a minha vaga para o próximo evento";
  });
}

function openWaitlistDialog(eventTitle) {
  createWaitlistDialog();
  const dialog = document.getElementById("bizitza-waitlist-dialog");
  dialog.querySelector("#bizitza-waitlist-status").textContent = "";
  dialog.showModal();
  dialog.querySelector("#bizitza-waitlist-name").focus();
}

/* CLIQUES NOS BOTÕES */
document.addEventListener("click",e => {
  const waitlistButton = e.target.closest("[data-waitlist]");
  if (waitlistButton) {
    e.preventDefault();
    e.stopPropagation();
    openWaitlistDialog("Próximo evento Bizitza");
    return;
  }
  const registrationButton = e.target.closest("[data-register]");

  if (registrationButton) {
    const eventItem = loadedEvents.find(item => item.id === registrationButton.dataset.register);
    if (eventItem) openRegistrationDialog(eventItem);
    return;
  }

  const mediaButton = e.target.closest("[data-media]");

  if (mediaButton) {
    showMedia(mediaButton.dataset.media, mediaButton.dataset.url);
  }
});

$("event-dialog-close").addEventListener("click",() => {
  $("event-dialog").close();
  $("event-dialog-content").replaceChildren();
});

$("event-dialog").addEventListener("click",e => {
  if (e.target === $("event-dialog")) {
    $("event-dialog").close();
    $("event-dialog-content").replaceChildren();
  }
});

/* GESTÃO DO FORMULÁRIO DE EVENTOS */
function resetForm() {
  eventForm.reset();
  $("event-id").value = "";
  $("event-media-type").value = "image";
  $("event-alert-threshold").value = "5";
  $("event-price-label-1").value = "";
  $("event-price-value-1").value = "";
  $("event-price-label-2").value = "";
  $("event-price-value-2").value = "";
  $("event-capacity").value = "";
  $("event-spots-available").value = "";
  toggleMediaFields();
  $("event-save").textContent = "Guardar evento";
}

function toggleMediaFields() {
  const video = $("event-media-type").value === "video";
  $("event-image-field").hidden = video;
  $("event-video-field").hidden = !video;
}

$("event-media-type").addEventListener("change",toggleMediaFields);
$("event-clear").addEventListener("click",resetForm);

/* BIBLIOTECA DE RESPOSTAS WHATSAPP — GESTÃO PARTILHADA NO SUPABASE */
const repliesListEl = $("whatsapp-replies-list");
const repliesForm = $("whatsapp-reply-form");
let whatsappReplies = [];

function replyStatus(message, isError = false) {
  const status = $("whatsapp-replies-status");
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("is-error", isError);
}

function resetWhatsappReplyForm() {
  repliesForm.reset();
  $("whatsapp-reply-id").value = "";
  $("whatsapp-reply-form-title").textContent = "Nova resposta";
  $("whatsapp-reply-save").textContent = "Guardar resposta";
  repliesForm.hidden = true;
}

function renderWhatsappReplies() {
  if (!whatsappReplies.length) {
    repliesListEl.innerHTML = '<p class="whatsapp-replies-empty">Ainda não existem respostas. Cria a primeira para começar.</p>';
    return;
  }

  repliesListEl.innerHTML = whatsappReplies.map(reply => `
    <article class="whatsapp-reply-item">
      <div class="whatsapp-reply-item-content">
        <div class="whatsapp-reply-item-heading">
          <strong>${escapeHTML(reply.nome)}</strong>
          ${reply.atalho ? `<span class="whatsapp-reply-shortcut">${escapeHTML(reply.atalho)}</span>` : ""}
        </div>
        <p class="whatsapp-reply-text">${escapeHTML(reply.mensagem)}</p>
      </div>
      <div class="whatsapp-reply-item-actions">
        <button type="button" data-reply-copy="${reply.id}">Copiar</button>
        <button type="button" data-reply-edit="${reply.id}">Editar</button>
        <button type="button" data-reply-duplicate="${reply.id}">Duplicar</button>
        <button type="button" data-reply-delete="${reply.id}" class="is-danger">Eliminar</button>
      </div>
    </article>
  `).join("");
}

async function loadWhatsappReplies() {
  repliesListEl.innerHTML = '<p class="whatsapp-replies-empty">A carregar respostas...</p>';
  const {data,error} = await db.from("respostas_whatsapp_bizitza")
    .select("id,nome,atalho,mensagem,ordem,created_at,updated_at")
    .order("ordem", {ascending:true}).order("created_at", {ascending:true});
  if (error) {
    console.error("Erro ao carregar respostas WhatsApp:", error);
    repliesListEl.innerHTML = '<p class="whatsapp-replies-empty">Não foi possível carregar a biblioteca. Confirma se executaste o ficheiro supabase-respostas-whatsapp.sql no Supabase.</p>';
    return;
  }
  whatsappReplies = data || [];
  renderWhatsappReplies();
}

function openWhatsappReplyForm(reply = null, duplicate = false) {
  repliesForm.hidden = false;
  $("whatsapp-reply-id").value = reply && !duplicate ? reply.id : "";
  $("whatsapp-reply-name").value = reply ? (duplicate ? `${reply.nome} (cópia)` : reply.nome) : "";
  $("whatsapp-reply-shortcut").value = reply && !duplicate ? (reply.atalho || "") : "";
  $("whatsapp-reply-message").value = reply ? reply.mensagem : "";
  $("whatsapp-reply-form-title").textContent = reply ? (duplicate ? "Duplicar resposta" : "Editar resposta") : "Nova resposta";
  $("whatsapp-reply-save").textContent = duplicate ? "Criar cópia" : (reply ? "Guardar alterações" : "Guardar resposta");
  repliesForm.scrollIntoView({behavior:"smooth", block:"nearest"});
  $("whatsapp-reply-name").focus();
}

async function copyWhatsappReply(id) {
  const reply = whatsappReplies.find(item => item.id === id);
  if (!reply) return;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(reply.mensagem);
    } else {
      const temporary = document.createElement("textarea");
      temporary.value = reply.mensagem;
      temporary.setAttribute("readonly", "");
      temporary.style.position = "fixed";
      temporary.style.opacity = "0";
      document.body.appendChild(temporary);
      temporary.select();
      const copied = document.execCommand("copy");
      temporary.remove();
      if (!copied) throw new Error("copy-failed");
    }
    replyStatus(`“${reply.nome}” copiada. Cola-a na conversa WhatsApp e envia quando estiveres pronto(a).`);
  } catch (error) {
    console.error("Não foi possível copiar a resposta:", error);
    replyStatus("Não foi possível copiar automaticamente. Seleciona o texto e copia-o manualmente.", true);
  }
}

$("whatsapp-reply-new").addEventListener("click", () => {
  replyStatus("");
  openWhatsappReplyForm();
});
$("whatsapp-reply-cancel").addEventListener("click", resetWhatsappReplyForm);

repliesForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!(await sessionIsAdmin())) {
    replyStatus("A sessão expirou. Volta a entrar na área de administração.", true);
    return;
  }
  const id = $("whatsapp-reply-id").value;
  const nome = $("whatsapp-reply-name").value.trim();
  let atalho = $("whatsapp-reply-shortcut").value.trim();
  const mensagem = $("whatsapp-reply-message").value.trim();
  if (atalho && !atalho.startsWith("/")) atalho = `/${atalho}`;
  if (!nome || !mensagem) {
    replyStatus("Preenche o nome e o texto da mensagem.", true);
    return;
  }
  const saveButton = $("whatsapp-reply-save");
  saveButton.disabled = true;
  replyStatus("A guardar resposta...");
  const existingReply = id ? whatsappReplies.find(item => item.id === id) : null;
  const nextOrder = whatsappReplies.reduce((highest, item) => Math.max(highest, Number(item.ordem) || 0), 0) + 10;
  const payload = {nome, atalho:atalho || null, mensagem, ordem:existingReply ? existingReply.ordem : nextOrder, updated_at:new Date().toISOString()};
  const result = id
    ? await db.from("respostas_whatsapp_bizitza").update(payload).eq("id", id)
    : await db.from("respostas_whatsapp_bizitza").insert(payload);
  saveButton.disabled = false;
  if (result.error) {
    console.error("Erro ao guardar resposta:", result.error);
    replyStatus(result.error.code === "23505" ? "Este atalho já está a ser utilizado. Escolhe outro." : "Não foi possível guardar. Confirma a ligação e as permissões no Supabase.", true);
    return;
  }
  resetWhatsappReplyForm();
  await loadWhatsappReplies();
  replyStatus(id ? "Resposta atualizada com sucesso." : "Resposta criada com sucesso.");
});

repliesListEl.addEventListener("click", async event => {
  const button = event.target.closest("button[data-reply-copy],button[data-reply-edit],button[data-reply-duplicate],button[data-reply-delete]");
  if (!button) return;
  const id = button.dataset.replyCopy || button.dataset.replyEdit || button.dataset.replyDuplicate || button.dataset.replyDelete;
  const reply = whatsappReplies.find(item => item.id === id);
  if (!reply) return;
  if (button.dataset.replyCopy) return copyWhatsappReply(id);
  if (button.dataset.replyEdit) return openWhatsappReplyForm(reply);
  if (button.dataset.replyDuplicate) return openWhatsappReplyForm(reply, true);
  if (button.dataset.replyDelete && confirm(`Queres eliminar a resposta “${reply.nome}”?`)) {
    if (!(await sessionIsAdmin())) {
      replyStatus("A sessão expirou. Volta a entrar na área de administração.", true);
      return;
    }
    const {error} = await db.from("respostas_whatsapp_bizitza").delete().eq("id", id);
    if (error) {
      console.error("Erro ao eliminar resposta:", error);
      replyStatus("Não foi possível eliminar esta resposta.", true);
      return;
    }
    await loadWhatsappReplies();
    replyStatus("Resposta eliminada.");
  }
});

/* AUTENTICAÇÃO DO ADMINISTRADOR */
async function sessionIsAdmin() {
  const {data} = await db.auth.getSession();

  return !!(
    data.session &&
    data.session.user.email === ADMIN_EMAIL
  );
}

async function renderAdminList() {
  const {data,error} = await db
    .from("eventos_bizitza")
    .select("id,title,status,available_spots,capacity")
    .order("created_at",{ascending:false});

  if (error) {
    console.error(error);
    return;
  }

  $("events-admin-list").innerHTML = data.map(x => `
    <div class="events-admin-item">
      <span>
        <strong>${escapeHTML(x.title)}</strong> ·
        ${x.status === "archived" ? "Arquivo" : "Em divulgação"}
        ${x.available_spots !== null && x.available_spots !== undefined ? ` · ${x.available_spots} vagas disponíveis` : ""}
      </span>
      <span>
        <button type="button" data-edit="${x.id}">Editar</button>
        <button type="button" data-delete="${x.id}">Eliminar</button>
      </span>
    </div>
  `).join("") || "<p>Ainda não existem eventos.</p>";
}

$("events-admin-list").addEventListener("click",async e => {
  const edit = e.target.dataset.edit;
  const del = e.target.dataset.delete;

  if (edit) {
    const {data,error} = await db
      .from("eventos_bizitza")
      .select("*")
      .eq("id",edit)
      .single();

    if (error) {
      messageEl.textContent = "Não foi possível abrir este evento.";
      return;
    }

    $("event-id").value = data.id;
    $("event-title").value = data.title;
    $("event-description").value = data.description;
    $("event-date").value = data.event_date
      ? new Date(data.event_date).toISOString().slice(0,16)
      : "";
    $("event-location").value = data.location || "";
    $("event-signup").value = data.signup_info || "";
    $("event-price-label-1").value = data.price_label_1 || "";
    $("event-price-value-1").value = data.price_value_1 ?? "";
    $("event-price-label-2").value = data.price_label_2 || "";
    $("event-price-value-2").value = data.price_value_2 ?? "";
    $("event-capacity").value = data.capacity ?? "";
    $("event-spots-available").value = data.available_spots ?? "";
    $("event-alert-threshold").value = data.alert_threshold ?? 5;
    $("event-media-type").value = data.media_type;
    $("event-video-url").value =
      data.media_type === "video" ? data.media_url : "";
    $("event-status").value = data.status;

    toggleMediaFields();

    $("event-save").textContent = "Guardar alterações";

    eventForm.scrollIntoView({behavior:"smooth"});
  }

  if (del && confirm("Queres mesmo eliminar este evento?")) {
    const {error} = await db
      .from("eventos_bizitza")
      .delete()
      .eq("id",del);

    messageEl.textContent = error
      ? "Não foi possível eliminar o evento."
      : "Evento eliminado.";

    await renderAdminList();
    await loadEvents();
  }
});

/* INICIAR E TERMINAR SESSÃO */
async function login() {
  const password = $("events-admin-password").value;

  if (!password) {
    messageEl.textContent = "Introduz a palavra-passe.";
    return;
  }

  $("events-admin-enter").disabled = true;

  const {data,error} = await db.auth.signInWithPassword({
    email:ADMIN_EMAIL,
    password
  });

  $("events-admin-enter").disabled = false;

  if (error || data.user?.email !== ADMIN_EMAIL) {
    messageEl.textContent = "Não foi possível validar o acesso.";
    return;
  }

  $("events-admin-password").value = "";
  loginBox.hidden = true;
  editorBox.hidden = false;
  messageEl.textContent = "Sessão iniciada.";

  await renderAdminList();
  await loadWhatsappReplies();
}

$("events-admin-enter").addEventListener("click",login);

$("events-admin-password").addEventListener("keydown",e => {
  if (e.key === "Enter") login();
});

$("events-logout").addEventListener("click",async () => {
  await db.auth.signOut();
  editorBox.hidden = true;
  loginBox.hidden = false;
  resetForm();
  whatsappReplies = [];
  renderWhatsappReplies();
  resetWhatsappReplyForm();
  messageEl.textContent = "Sessão terminada.";
});

/* CARREGAR FOTOGRAFIAS */
async function uploadImage(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  const path = `${crypto.randomUUID()}.${ext}`;

  const {error} = await db.storage
    .from(EVENTS_BUCKET)
    .upload(path,file,{
      upsert:false,
      contentType:file.type
    });

  if (error) throw error;

  const {data} = db.storage
    .from(EVENTS_BUCKET)
    .getPublicUrl(path);

  return data.publicUrl;
}

/* GUARDAR EVENTO */
eventForm.addEventListener("submit",async e => {
  e.preventDefault();

  messageEl.textContent = "A guardar evento...";
  $("event-save").disabled = true;

  try {
    if (!(await sessionIsAdmin())) {
      throw new Error("A sessão expirou. Volta a entrar.");
    }

    const id = $("event-id").value;
    const type = $("event-media-type").value;

    let mediaUrl = type === "video"
      ? $("event-video-url").value.trim()
      : null;

    if (type === "video" && !videoEmbed(mediaUrl)) {
      throw new Error("Indica uma ligação válida do YouTube ou Vimeo.");
    }

    const file = $("event-image").files[0];

    if (type === "image" && file) {
      mediaUrl = await uploadImage(file);
    }

    if (type === "image" && !mediaUrl && id) {
      const {data} = await db
        .from("eventos_bizitza")
        .select("media_url")
        .eq("id",id)
        .single();

      mediaUrl = data?.media_url;
    }

    if (type === "image" && !mediaUrl) {
      throw new Error("Seleciona uma fotografia ou cartaz.");
    }

    const capacityRaw = $("event-capacity").value.trim();
    const availableRaw = $("event-spots-available").value.trim();
    const thresholdRaw = $("event-alert-threshold").value.trim();
    const capacity = capacityRaw === "" ? null : Number(capacityRaw);
    let available = availableRaw === "" ? null : Number(availableRaw);
    const threshold = thresholdRaw === "" ? 5 : Number(thresholdRaw);
    if ((capacity !== null && (!Number.isInteger(capacity) || capacity < 0)) ||
        (available !== null && (!Number.isInteger(available) || available < 0)) ||
        !Number.isInteger(threshold) || threshold < 0) {
      throw new Error("Os campos de vagas e o limite de alerta devem ser números inteiros iguais ou superiores a zero.");
    }
    if (available === null && capacity !== null && !id) available = capacity;
    if (capacity !== null && available !== null && available > capacity) {
      throw new Error("As vagas disponíveis não podem ser superiores ao limite total de vagas.");
    }
    const priceLabel1 = $("event-price-label-1").value.trim();
    const priceValue1Raw = $("event-price-value-1").value.trim();
    const priceLabel2 = $("event-price-label-2").value.trim();
    const priceValue2Raw = $("event-price-value-2").value.trim();
    if ((priceLabel1 && priceValue1Raw === "") || (!priceLabel1 && priceValue1Raw !== "") ||
        (priceLabel2 && priceValue2Raw === "") || (!priceLabel2 && priceValue2Raw !== "")) {
      throw new Error("Preenche o tipo de participação e o respetivo valor em cada opção de inscrição.");
    }

    const payload = {
      title:$("event-title").value.trim(),
      description:$("event-description").value.trim(),
      event_date:$("event-date").value
        ? new Date($("event-date").value).toISOString()
        : null,
      location:$("event-location").value.trim(),
      signup_info:$("event-signup").value.trim(),
      price_label_1:priceLabel1 || null,
      price_value_1:priceValue1Raw === "" ? null : Number(priceValue1Raw),
      price_label_2:priceLabel2 || null,
      price_value_2:priceValue2Raw === "" ? null : Number(priceValue2Raw),
      capacity,
      available_spots:available,
      alert_threshold:threshold,
      media_type:type,
      media_url:mediaUrl,
      status:$("event-status").value,
      updated_at:new Date().toISOString()
    };

    const result = id
      ? await db.from("eventos_bizitza").update(payload).eq("id",id)
      : await db.from("eventos_bizitza").insert(payload);

    if (result.error) throw result.error;

    messageEl.textContent = "Evento guardado com sucesso.";

    resetForm();
    await renderAdminList();
    await loadEvents();

  } catch (err) {
    console.error(err);
    messageEl.textContent = err.message || "Ocorreu um erro ao guardar.";

  } finally {
    $("event-save").disabled = false;
  }
});

/* INICIALIZAÇÃO */
(async () => {
  // Carrega os estilos logo no início, para o botão VAGAS já estar
  // corretamente visível sobre a fotografia/vídeo dos eventos esgotados.
  addRegistrationStyles();
  await loadEvents();

  if (await sessionIsAdmin()) {
    loginBox.hidden = true;
    editorBox.hidden = false;
    await renderAdminList();
    await loadWhatsappReplies();
  }
})();