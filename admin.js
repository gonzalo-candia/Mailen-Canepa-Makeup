
/* ========================================
   CONFIGURACIÓN DE SUPABASE
======================================== */

const SUPABASE_URL = "https://rbpzdwliafwtxijejzlr.supabase.co";
const SUPABASE_KEY = "sb_publishable_2spj6BeE9c5cgOsfuKiHdg_-IhrOKdm";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// UID del único administrador autorizado
const ADMIN_UID = "a138e291-9ce1-4df2-a3bb-a32234e69f2d";


/* ========================================
   ELEMENTOS HTML
======================================== */

const loginSection = document.querySelector("#login-section");
const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");

const recoverySection = document.querySelector("#recovery-section");
const recoveryForm = document.querySelector("#recovery-form");
const recoveryMessage = document.querySelector("#recovery-message");

const adminPanel = document.querySelector("#admin-panel");
const logoutButton = document.querySelector("#logout-button");
const pendingReviews = document.querySelector("#pending-reviews");
const reviewCounter = document.querySelector("#review-counter");
const adminMessage = document.querySelector("#admin-message");

let recoveryMode = false;


/* ========================================
   MOSTRAR PANTALLAS
======================================== */

function showLogin() {
  recoveryMode = false;

  recoverySection.hidden = true;
  adminPanel.classList.remove("visible");

  loginSection.style.display = "block";
  logoutButton.hidden = true;

  loginForm.reset();
  recoveryForm.reset();

  loginMessage.textContent = "";
  recoveryMessage.textContent = "";
  adminMessage.textContent = "";
}

function showRecoveryForm() {
  recoveryMode = true;

  loginSection.style.display = "none";
  adminPanel.classList.remove("visible");
  logoutButton.hidden = true;

  recoverySection.hidden = false;

  recoveryMessage.textContent =
    "Ingresá tu nueva contraseña para recuperar tu cuenta.";
}


/* ========================================
   VERIFICAR ADMINISTRADOR
======================================== */

async function verifyAdmin(session) {
  if (!session || session.user.id !== ADMIN_UID) {
    await supabaseClient.auth.signOut();

    showLogin();

    loginMessage.textContent =
      "Esta cuenta no tiene permisos de administración.";

    return;
  }

  loginSection.style.display = "none";
  recoverySection.hidden = true;

  adminPanel.classList.add("visible");
  logoutButton.hidden = false;

  await loadPendingReviews();
}


/* ========================================
   ESCUCHAR RECUPERACIÓN DE CONTRASEÑA
======================================== */

supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") {
    if (!session || session.user.id !== ADMIN_UID) {
      recoveryMessage.textContent =
        "Esta cuenta no tiene permisos para recuperar el acceso.";

      recoverySection.hidden = false;

      queueMicrotask(() => {
        supabaseClient.auth.signOut();
      });

      return;
    }

    showRecoveryForm();
  }
});


/* ========================================
   VERIFICAR SESIÓN AL ABRIR EL PANEL
======================================== */

async function checkSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error("Error al comprobar sesión:", error.message);
    return;
  }

  if (recoveryMode) return;

  if (data.session) {
    await verifyAdmin(data.session);
  }
}


/* ========================================
   INICIAR SESIÓN
======================================== */

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginMessage.textContent = "Iniciando sesión...";

  const email = document.querySelector("#admin-email").value.trim();
  const password = document.querySelector("#admin-password").value;

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    loginMessage.textContent =
      "No se pudo iniciar sesión. Revisá tu correo y contraseña.";

    console.error("Error de inicio de sesión:", error.message);
    return;
  }

  await verifyAdmin(data.session);
});


/* ========================================
   ENVIAR CORREO DE RECUPERACIÓN
======================================== */

const forgotPasswordButton = document.querySelector("#forgot-password");

forgotPasswordButton.addEventListener("click", async () => {
  const email = document.querySelector("#admin-email").value.trim();

  if (!email) {
    loginMessage.textContent =
      "Primero escribí tu correo electrónico.";

    return;
  }

  forgotPasswordButton.disabled = true;

  loginMessage.textContent =
    "Enviando correo de recuperación...";

  const { error } = await supabaseClient.auth.resetPasswordForEmail(
    email,
    {
      redirectTo: `${window.location.origin}/admin.html`
    }
  );

  forgotPasswordButton.disabled = false;

  if (error) {
    loginMessage.textContent =
      "No se pudo enviar el correo. Intentá nuevamente.";

    console.error("Error de recuperación:", error.message);
    return;
  }

  loginMessage.textContent =
    "¡Correo enviado! Revisá tu bandeja de entrada.";
});


/* ========================================
   ESTABLECER NUEVA CONTRASEÑA
======================================== */

recoveryForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const newPassword = document.querySelector("#new-password").value;
  const confirmPassword = document.querySelector("#confirm-password").value;

  const submitButton = recoveryForm.querySelector(
    'button[type="submit"]'
  );

  if (newPassword.length < 8) {
    recoveryMessage.textContent =
      "La contraseña debe tener al menos 8 caracteres.";

    return;
  }

  if (newPassword !== confirmPassword) {
    recoveryMessage.textContent =
      "Las contraseñas no coinciden.";

    return;
  }

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "GUARDANDO...";
  }

  recoveryMessage.textContent = "";

  try {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
      throw new Error("La sesión de recuperación venció. Solicitá otro correo.");
    }

    if (sessionData.session.user.id !== ADMIN_UID) {
      throw new Error("Esta cuenta no está autorizada.");
    }

    const { error } = await supabaseClient.auth.updateUser({
      password: newPassword
    });

    if (error) {
      throw error;
    }

    recoveryMessage.textContent =
      "¡Contraseña actualizada correctamente! Volvé a iniciar sesión.";

    await supabaseClient.auth.signOut();

    showLogin();

    loginMessage.textContent =
      "Tu contraseña fue actualizada. Ya podés iniciar sesión.";

  } catch (error) {
    console.error("Error al actualizar contraseña:", error);

    recoveryMessage.textContent =
      error.message || "No se pudo actualizar la contraseña.";

  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "GUARDAR NUEVA CONTRASEÑA";
    }
  }
});


/* ========================================
   CARGAR OPINIONES PENDIENTES
======================================== */

async function loadPendingReviews() {
  pendingReviews.replaceChildren();

  reviewCounter.textContent = "Cargando opiniones...";

  const { data, error } = await supabaseClient
    .from("resenas")
    .select("id, nombre, puntuacion, experiencia, fecha")
    .eq("estado", "pendiente")
    .order("fecha", { ascending: false });

  if (error) {
    reviewCounter.textContent =
      "No se pudieron cargar las opiniones.";

    console.error("Error al cargar opiniones:", error.message);
    return;
  }

  reviewCounter.textContent =
    `${data.length} opiniones pendientes de revisión`;

  if (data.length === 0) {
    const emptyMessage = document.createElement("div");

    emptyMessage.className = "admin-empty";
    emptyMessage.textContent =
      "No hay opiniones pendientes. ♡";

    pendingReviews.appendChild(emptyMessage);
    return;
  }

  data.forEach((review) => {
    const card = document.createElement("article");
    card.className = "admin-review";

    const top = document.createElement("div");
    top.className = "admin-review-top";

    const name = document.createElement("h3");
    name.textContent = review.nombre;

    const stars = document.createElement("span");
    stars.className = "admin-stars";
    stars.textContent =
      "★".repeat(review.puntuacion) +
      "☆".repeat(5 - review.puntuacion);

    const comment = document.createElement("p");
    comment.className = "admin-comment";
    comment.textContent = review.experiencia;

    const date = document.createElement("p");
    date.className = "admin-date";
    date.textContent = review.fecha
      ? new Date(review.fecha).toLocaleDateString("es-AR")
      : "";

    const actions = document.createElement("div");
    actions.className = "admin-actions";

    const approveButton = document.createElement("button");
    approveButton.className = "admin-button";
    approveButton.textContent = "APROBAR";

    approveButton.addEventListener("click", () => {
      approveReview(review.id);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "admin-button admin-delete";
    deleteButton.textContent = "ELIMINAR";

    deleteButton.addEventListener("click", () => {
      deleteReview(review.id);
    });

    top.append(name, stars);
    actions.append(approveButton, deleteButton);

    card.append(top, comment, date, actions);

    pendingReviews.appendChild(card);
  });
}


/* ========================================
   APROBAR OPINIÓN
======================================== */

async function approveReview(id) {
  adminMessage.textContent = "Aprobando opinión...";

  const { error } = await supabaseClient
    .from("resenas")
    .update({ estado: "aprobada" })
    .eq("id", id);

  if (error) {
    adminMessage.textContent =
      "No se pudo aprobar la opinión.";

    console.error("Error al aprobar:", error.message);
    return;
  }

  adminMessage.textContent =
    "¡Opinión aprobada correctamente! ♡";

  await loadPendingReviews();
}


/* ========================================
   ELIMINAR OPINIÓN
======================================== */

async function deleteReview(id) {
  const confirmed = confirm(
    "¿Seguro que querés eliminar esta opinión?"
  );

  if (!confirmed) return;

  adminMessage.textContent = "Eliminando opinión...";

  const { error } = await supabaseClient
    .from("resenas")
    .delete()
    .eq("id", id);

  if (error) {
    adminMessage.textContent =
      "No se pudo eliminar la opinión.";

    console.error("Error al eliminar:", error.message);
    return;
  }

  adminMessage.textContent =
    "Opinión eliminada.";

  await loadPendingReviews();
}


/* ========================================
   CERRAR SESIÓN
======================================== */

logoutButton.addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    adminMessage.textContent =
      "No se pudo cerrar la sesión.";

    console.error(error.message);
    return;
  }

  showLogin();
});


/* ========================================
   INICIAR PANEL
======================================== */

checkSession();
