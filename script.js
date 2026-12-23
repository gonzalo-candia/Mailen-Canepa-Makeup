
/* ==================================
   CONFIGURACIÓN SUPABASE
================================== */

const SUPABASE_URL = "https://rbpzdwliafwtxijejzlr.supabase.co";
const SUPABASE_KEY = "sb_publishable_2spj6BeE9c5cgOsfuKiHdg_-IhrOKdm";

const SUPABASE_HEADERS = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json"
};


/* ==================================
   MENÚ RESPONSIVE
================================== */

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".nav-links");

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("open");

    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute(
      "aria-label",
      isOpen ? "Cerrar menú" : "Abrir menú"
    );
    menuButton.textContent = isOpen ? "×" : "☰";
  });

  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navigation.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Abrir menú");
      menuButton.textContent = "☰";
    });
  });
}


/* ==================================
   GALERÍA LIGHTBOX
================================== */

const lightbox = document.querySelector(".lightbox");
const lightboxImage = lightbox?.querySelector("img");
const closeLightbox = document.querySelector(".lightbox-close");

if (lightbox && lightboxImage) {
  document.querySelectorAll(".gallery-card").forEach((card) => {
    card.addEventListener("click", () => {
      const image = card.querySelector("img");

      if (!image) return;

      lightboxImage.src = card.dataset.full;
      lightboxImage.alt = image.alt;
      lightbox.showModal();
    });
  });

  closeLightbox?.addEventListener("click", () => lightbox.close());

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  lightbox.addEventListener("close", () => {
    lightboxImage.src = "";
  });
}


/* ==================================
   AÑO AUTOMÁTICO
================================== */

const yearElement = document.querySelector("#year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}


/* ==================================
   MEJORAS INTERACTIVAS - MAILEN
================================== */

document.documentElement.classList.add("js-reveal-enabled");


/* ==================================
   COMPARADOR ANTES Y DESPUÉS
================================== */

const comparison = document.querySelector(".comparison");
const comparisonBefore = document.querySelector("#comparison-before");
const comparisonRange = document.querySelector("#comparison-range");
const comparisonDivider = document.querySelector("#comparison-divider");

if (comparison && comparisonBefore && comparisonRange && comparisonDivider) {
  const beforeImage = comparisonBefore.querySelector("img");

  function updateComparison() {
    const value = Number(comparisonRange.value);

    comparison.style.setProperty("--position", `${value}%`);
    comparisonBefore.style.width = `${value}%`;
    comparisonDivider.style.left = `${value}%`;

    if (beforeImage) {
      beforeImage.style.width = `${comparison.clientWidth}px`;
      beforeImage.style.maxWidth = "none";
    }
  }

  comparisonRange.addEventListener("input", updateComparison);
  window.addEventListener("resize", updateComparison);

  beforeImage?.addEventListener("load", updateComparison);

  updateComparison();
}


/* ==================================
   MENSAJE SORPRESA
================================== */

const surpriseButton = document.querySelector("#surprise-button");
const surpriseMessage = document.querySelector("#surprise-message");

if (surpriseButton && surpriseMessage) {
  const messages = [
    "Un poquito de amor para vos ♡",
    "Hoy es un buen día para brillar ✨",
    "La belleza también está en los pequeños detalles ♡",
    "Sonreí, tu luz es única ✨"
  ];

  let lastMessage = -1;

  surpriseButton.addEventListener("click", () => {
    let index = Math.floor(Math.random() * messages.length);

    if (messages.length > 1 && index === lastMessage) {
      index = (index + 1) % messages.length;
    }

    lastMessage = index;
    surpriseMessage.textContent = messages[index];
    surpriseMessage.classList.add("is-visible");

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const rect = surpriseButton.getBoundingClientRect();

      for (let i = 0; i < 5; i++) {
        const heart = document.createElement("span");

        heart.className = "heart-sparkle";
        heart.textContent = i % 2 === 0 ? "♡" : "✧";
        heart.style.left = `${rect.left + rect.width / 2 + (Math.random() * 70 - 35)}px`;
        heart.style.top = `${rect.top + rect.height / 2}px`;

        document.body.appendChild(heart);

        heart.addEventListener("animationend", () => heart.remove(), {
          once: true
        });
      }
    }
  });
}


/* ==================================
   ANIMACIONES AL DESPLAZARSE
================================== */

if ("IntersectionObserver" in window) {
  const revealElements = document.querySelectorAll(".reveal");

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12
  });

  revealElements.forEach((element) => {
    revealObserver.observe(element);
  });
} else {
  document.querySelectorAll(".reveal").forEach((element) => {
    element.classList.add("is-revealed");
  });
}


/* ==================================
   SISTEMA DE OPINIONES - SUPABASE
================================== */

const reviewForm = document.querySelector("#review-form");
const reviewsList = document.querySelector("#reviews-list");
const reviewMessage = document.querySelector("#review-message");


/* ==================================
   CARGAR OPINIONES PÚBLICAS
================================== */

async function loadReviews() {
  if (!reviewsList) return;

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/resenas?select=id,nombre,puntuacion,experiencia,fecha&estado=eq.aprobada&order=fecha.desc`,
      {
        method: "GET",
        headers: SUPABASE_HEADERS
      }
    );

    if (!response.ok) {
      throw new Error("No se pudieron cargar las opiniones.");
    }

    const reviews = await response.json();

    reviewsList.replaceChildren();

    if (reviews.length === 0) {
      const emptyMessage = document.createElement("p");

      emptyMessage.id = "reviews-empty";
      emptyMessage.textContent =
        "Todavía no hay opiniones. ¡Podés ser la primera en compartir tu experiencia! ♡";

      reviewsList.appendChild(emptyMessage);
      return;
    }

    reviews.forEach((review) => {
      const article = document.createElement("article");
      article.className = "testimonial-card";

      const stars = document.createElement("p");
      stars.className = "review-stars";
      stars.textContent =
        "★".repeat(review.puntuacion) +
        "☆".repeat(5 - review.puntuacion);

      stars.setAttribute(
        "aria-label",
        `${review.puntuacion} de 5 estrellas`
      );

      const comment = document.createElement("p");
      comment.className = "review-comment";
      comment.textContent = review.experiencia;

      const name = document.createElement("h3");
      name.className = "review-author";
      name.textContent = review.nombre;

      article.append(stars, comment, name);
      reviewsList.appendChild(article);
    });

  } catch (error) {
    console.error("Error al cargar opiniones:", error);

    reviewsList.textContent =
      "No se pudieron cargar las opiniones. Intentá nuevamente.";
  }
}


/* ==================================
   PUBLICAR OPINIÓN INMEDIATAMENTE
================================== */

if (reviewForm) {
  reviewForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!reviewMessage) return;

    const submitButton = reviewForm.querySelector(
      'button[type="submit"]'
    );

    const nombre = document.querySelector("#review-name").value.trim();

    const puntuacion = Number(
      document.querySelector("#review-rating").value
    );

    const experiencia = document.querySelector(
      "#review-comment"
    ).value.trim();

    if (
      !nombre ||
      !experiencia ||
      puntuacion < 1 ||
      puntuacion > 5 ||
      !Number.isInteger(puntuacion)
    ) {
      reviewMessage.textContent =
        "Completá todos los campos correctamente.";
      return;
    }

    if (nombre.length > 60 || experiencia.length > 1000) {
      reviewMessage.textContent =
        "El nombre o la opinión superan el límite permitido.";
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "PUBLICANDO...";
    }

    reviewMessage.textContent = "";

    try {
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/resenas`,
        {
          method: "POST",
          headers: {
            ...SUPABASE_HEADERS,
            Prefer: "return=minimal"
          },
          body: JSON.stringify({
            nombre,
            puntuacion,
            experiencia,
            estado: "aprobada"
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();

        console.error("Error de Supabase:", errorData);

        throw new Error("No se pudo publicar la opinión.");
      }

      reviewForm.reset();

      reviewMessage.textContent =
        "¡Tu opinión ya está publicada! Muchas gracias por compartir tu experiencia. ♡";

      await loadReviews();

    } catch (error) {
      console.error("Error al publicar opinión:", error);

      reviewMessage.textContent =
        "Hubo un problema al publicar tu opinión. Intentá nuevamente.";

    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "ENVIAR MI OPINIÓN ↗";
      }
    }
  });
}


/* ==================================
   CARGAR OPINIONES AL ABRIR
================================== */

loadReviews();
