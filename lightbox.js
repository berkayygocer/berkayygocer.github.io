/* Click any project image to view it full size.
   Arrow keys / buttons move between the images on the page, Esc or a click outside closes. */
(function () {
  const imgs = [...document.querySelectorAll("main img.detail-media")]
    .filter((img) => !img.closest("a"));
  if (!imgs.length) return;

  const box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.hidden = true;
  box.innerHTML = `
    <button class="lb-btn lb-close" aria-label="Close">×</button>
    <button class="lb-btn lb-prev" aria-label="Previous image">‹</button>
    <figure class="lb-figure">
      <img class="lb-img" alt="">
      <figcaption class="lb-caption"></figcaption>
    </figure>
    <button class="lb-btn lb-next" aria-label="Next image">›</button>`;
  document.body.appendChild(box);

  const bigImg = box.querySelector(".lb-img");
  const caption = box.querySelector(".lb-caption");
  let current = 0;
  let lastFocus = null;

  function captionFor(img) {
    const fc = img.closest("figure")?.querySelector("figcaption");
    return fc ? fc.textContent.trim() : img.alt;
  }

  function show(i) {
    current = (i + imgs.length) % imgs.length;
    const img = imgs[current];
    bigImg.src = img.currentSrc || img.src;
    bigImg.alt = img.alt;
    caption.textContent = captionFor(img) +
      (imgs.length > 1 ? `  ·  ${current + 1} / ${imgs.length}` : "");
  }

  function open(i) {
    lastFocus = document.activeElement;
    show(i);
    box.hidden = false;
    document.body.classList.add("lb-open");
    box.querySelector(".lb-close").focus();
  }

  function close() {
    box.hidden = true;
    document.body.classList.remove("lb-open");
    if (lastFocus) lastFocus.focus();
  }

  imgs.forEach((img, i) => {
    img.classList.add("zoomable");
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", "Enlarge image: " + captionFor(img));
    img.addEventListener("click", () => open(i));
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); }
    });
  });

  box.querySelector(".lb-close").addEventListener("click", close);
  box.querySelector(".lb-prev").addEventListener("click", () => show(current - 1));
  box.querySelector(".lb-next").addEventListener("click", () => show(current + 1));
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  if (imgs.length < 2) box.querySelectorAll(".lb-prev, .lb-next").forEach((b) => b.remove());

  document.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });
})();
