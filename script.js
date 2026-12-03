/* ==========================================================
   CONFIGURAÇÃO SUPABASE
========================================================== */

const SUPABASE_URL = "https://nuytszyvuwaryvhspvbo.supabase.co";

const SUPABASE_KEY = "sb_publishable_7p6Bvm5Msdmr-BiqOahixg_QNkNJdK5";

const ADMIN_EMAIL = "bizitzajarcastro@gmail.com";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);


/* ==========================================================
   GALERIA DE FOTOGRAFIAS
========================================================== */

const galleryImages = [
  { src: "assets/espaco-01.jpg", alt: "Interior do espaço terapêutico Bizitza" },
  { src: "assets/espaco-02.jpg", alt: "Zona de acolhimento Bizitza" },
  { src: "assets/espaco-03.jpg", alt: "Zona de trabalho Bizitza" },
  { src: "assets/espaco-04.jpg", alt: "Detalhe do espaço Bizitza" }
];

const galleryImage = document.getElementById("gallery-image");
const counter = document.getElementById("gallery-counter");
const thumbs = [...document.querySelectorAll(".thumb")];

let current = 0;
let galleryTimer;

function showSlide(index) {
  current = (index + galleryImages.length) % galleryImages.length;

  galleryImage.style.opacity = "0";

  setTimeout(() => {
    galleryImage.src = galleryImages[current].src;
    galleryImage.alt = galleryImages[current].alt;

    counter.textContent =
      `${String(current + 1).padStart(2, "0")} / ${String(galleryImages.length).padStart(2, "0")}`;

    thumbs.forEach((thumb, i) => {
      thumb.classList.toggle("active", i === current);
    });

    galleryImage.style.opacity = "1";
  }, 180);
}

function restartGallery() {
  clearInterval(galleryTimer);
  galleryTimer = setInterval(() => showSlide(current + 1), 5500);
}

document.querySelector(".gallery-arrow.prev").addEventListener("click", () => {
  showSlide(current - 1);
  restartGallery();
});

document.querySelector(".gallery-arrow.next").addEventListener("click", () => {
  showSlide(current + 1);
  restartGallery();
});

thumbs.forEach((thumb) => {
  thumb.addEventListener("click", () => {
    showSlide(Number(thumb.dataset.index));
    restartGallery();
  });
});

restartGallery();


/* ==========================================================
   MENU DE NAVEGAÇÃO
========================================================== */

const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");

menuToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});


/* ==========================================================
   ANIMAÇÕES
========================================================== */

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach((el) => {
  observer.observe(el);
});


/* ==========================================================
   REFLEXÃO DO BIZITZA — SUPABASE
========================================================== */

const ORIGINAL_REFLECTION =
  "Respira. Observa. Permanece.\nNem tudo precisa de uma resposta imediata.";

const publishedReflection = document.getElementById("published-reflection");

const openAdmin = document.getElementById("open-admin");
const closeAdmin = document.getElementById("close-admin");

const adminPanel = document.getElementById("admin-panel");
const adminLogin = document.getElementById("admin-login");
const adminEditor = document.getElementById("admin-editor");

const adminPassword = document.getElementById("admin-password");
const adminEnter = document.getElementById("admin-enter");
const adminError = document.getElementById("admin-error");

const adminReflection = document.getElementById("admin-reflection");
const adminCount = document.getElementById("admin-count");

const adminSave = document.getElementById("admin-save");
const adminReset = document.getElementById("admin-reset");

const adminSaved = document.getElementById("admin-saved");


/* Mostrar reflexão em segurança */

function renderReflection(text) {
  publishedReflection.textContent = "";

  const lines = text.split("\n");

  lines.forEach((line, index) => {
    if (index > 0) {
      publishedReflection.appendChild(document.createElement("br"));
    }

    publishedReflection.appendChild(
      document.createTextNode(line)
    );
  });
}


/* Consultar reflexão no Supabase */

async function loadReflection() {
  publishedReflection.textContent = "A carregar reflexão...";

  const { data, error } = await supabaseClient
    .from("reflexoes_bizitza")
    .select("conteudo")
    .eq("id", 1)
    .single();

  if (error) {
    console.error("Erro ao carregar reflexão:", error);

    publishedReflection.textContent =
      "Não foi possível carregar a reflexão neste momento.";

    return;
  }

  renderReflection(data.conteudo);
}


/* Contador de caracteres */

function updateAdminCount() {
  adminCount.textContent =
    `${adminReflection.value.length} / 1000`;
}


/* Abrir painel de administração */

async function openAdminPanel() {
  adminPanel.hidden = false;
  adminPanel.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  adminError.textContent = "";
  adminSaved.textContent = "";

  const { data: { session } } =
    await supabaseClient.auth.getSession();

  if (session && session.user.email === ADMIN_EMAIL) {
    showAdminEditor();
  } else {
    adminLogin.hidden = false;
    adminEditor.hidden = true;
    adminPassword.focus();
  }
}


/* Mostrar editor */

async function showAdminEditor() {
  adminLogin.hidden = true;
  adminEditor.hidden = false;

  const { data, error } = await supabaseClient
    .from("reflexoes_bizitza")
    .select("conteudo")
    .eq("id", 1)
    .single();

  if (error) {
    adminSaved.textContent =
      "Não foi possível carregar a reflexão.";

    console.error(error);
    return;
  }

  adminReflection.value = data.conteudo;
  updateAdminCount();
  adminReflection.focus();
}


/* Iniciar sessão de administradora */

async function loginAdmin() {
  const password = adminPassword.value;

  if (!password) {
    adminError.textContent = "Introduz a tua palavra-passe.";
    return;
  }

  adminEnter.disabled = true;
  adminError.textContent = "A verificar acesso...";

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: password
  });

  adminEnter.disabled = false;

  if (error) {
    adminError.textContent =
      "Não foi possível entrar. Verifica a tua palavra-passe.";

    console.error("Erro de autenticação:", error);
    return;
  }

  if (data.user.email !== ADMIN_EMAIL) {
    await supabaseClient.auth.signOut();

    adminError.textContent = "Acesso não autorizado.";
    return;
  }

  adminPassword.value = "";
  adminError.textContent = "";

  await showAdminEditor();
}


/* Guardar nova reflexão */

async function saveReflection() {
  const value = adminReflection.value.trim();

  if (!value) {
    adminSaved.textContent =
      "Escreve uma reflexão antes de publicar.";
    return;
  }

  if (value.length > 1000) {
    adminSaved.textContent =
      "A reflexão não pode ultrapassar 1000 caracteres.";
    return;
  }

  adminSave.disabled = true;
  adminSaved.textContent = "A publicar...";

  const { data: { session } } =
    await supabaseClient.auth.getSession();

  if (!session || session.user.email !== ADMIN_EMAIL) {
    adminSaved.textContent =
      "A tua sessão expirou. Volta a iniciar sessão.";

    adminSave.disabled = false;
    return;
  }

  const { error } = await supabaseClient
    .from("reflexoes_bizitza")
    .update({
      conteudo: value,
      atualizado_em: new Date().toISOString()
    })
    .eq("id", 1);

  adminSave.disabled = false;

  if (error) {
    console.error("Erro ao publicar:", error);

    adminSaved.textContent =
      "Não foi possível publicar a reflexão. Tenta novamente.";

    return;
  }

  renderReflection(value);

  adminSaved.textContent =
    "Reflexão publicada com sucesso! ✓";
}


/* Carregar texto original no editor */

function resetReflection() {
  adminReflection.value = ORIGINAL_REFLECTION;
  updateAdminCount();

  adminSaved.textContent =
    "Texto original carregado. Clica em Publicar reflexão para guardar.";
}


/* Fechar painel e terminar sessão */

async function closeAdminPanel() {
  await supabaseClient.auth.signOut();

  adminPanel.hidden = true;
  adminLogin.hidden = false;
  adminEditor.hidden = true;

  adminPassword.value = "";
  adminError.textContent = "";
  adminSaved.textContent = "";
}


/* Eventos da administração */

openAdmin.addEventListener("click", openAdminPanel);

closeAdmin.addEventListener("click", closeAdminPanel);

adminEnter.addEventListener("click", loginAdmin);

adminPassword.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    loginAdmin();
  }
});

adminReflection.addEventListener("input", updateAdminCount);

adminSave.addEventListener("click", saveReflection);

adminReset.addEventListener("click", resetReflection);


/* Carregar reflexão para todos os visitantes */

loadReflection();


/* ==========================================================
   FORMULÁRIO DE CONTACTO — FORMSPREE + EMAILJS
========================================================== */

emailjs.init({
  publicKey: "bg_wh7QLWtIjQQSPB"
});

const form = document.getElementById("contact-form");
const formStatus = document.getElementById("form-status");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');

  submitButton.disabled = true;
  submitButton.textContent = "A enviar...";

  formStatus.textContent = "";

  const nome = form.elements["nome"].value.trim();
  const email = form.elements["email"].value.trim();
  const telemovel = form.elements["telemovel"].value.trim();
  const mensagem = form.elements["mensagem"].value.trim();

  const templateParams = {
    nome: nome,
    name: nome,
    email: email,
    telemovel: telemovel,
    mensagem: mensagem,
    message: mensagem
  };

  let formspreeSent = false;

try {
  const formspreeResponse = await fetch(form.action, {
    method: "POST",
    body: new FormData(form),
    headers: {
      Accept: "application/json"
    }
  });

  if (!formspreeResponse.ok) {
    throw new Error("Não foi possível enviar o formulário.");
  }

  formspreeSent = true;

  await emailjs.send(
    "service_5h2jwgh",
    "template_uoewse2",
    templateParams
  );

  formStatus.textContent =
    "Obrigada pelo teu contacto! A tua mensagem foi enviada com sucesso. Receberás um e-mail de confirmação.";

  form.reset();

} catch (error) {
  console.error("Erro no envio:", error);

  if (formspreeSent) {
    formStatus.textContent =
      "A tua mensagem foi recebida. No entanto, ocorreu um problema no envio da confirmação automática.";
    form.reset();
  } else {
    formStatus.textContent =
      "Não foi possível enviar a tua mensagem. Tenta novamente ou contacta-nos diretamente.";
  }

} finally {
  submitButton.disabled = false;
  submitButton.textContent = "Enviar mensagem";
}

});


/* ==========================================================
   ANO AUTOMÁTICO NO RODAPÉ
========================================================== */

document.getElementById("year").textContent =
  new Date().getFullYear();

// Janela da Política de Privacidade
const privacyDialog = document.getElementById("privacidade");
const privacyLink = document.querySelector('.consent a[href="#privacidade"]');
const privacyClose = document.querySelector(".privacy-close");

if (privacyDialog && privacyLink && privacyClose) {

  // Abrir a política
  privacyLink.addEventListener("click", function(event) {
    event.preventDefault();
    privacyDialog.showModal();
  });

  // Fechar pelo botão X
  privacyClose.addEventListener("click", function() {
    privacyDialog.close();
  });

  // Fechar ao clicar fora da janela
  privacyDialog.addEventListener("click", function(event) {
    if (event.target === privacyDialog) {
      privacyDialog.close();
    }
  });

} 