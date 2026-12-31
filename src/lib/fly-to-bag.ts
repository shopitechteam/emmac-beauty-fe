export function flyToBag(source: HTMLElement | null, imageUrl?: string): void {
  if (!source || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const target = Array.from(document.querySelectorAll<HTMLElement>("[data-bag-target]")).find(
    (element) => element.getClientRects().length > 0,
  );
  if (!target) return;

  const sourceRect = source.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const size = 72;
  const startX = sourceRect.left + sourceRect.width / 2 - size / 2;
  const startY = sourceRect.top + sourceRect.height / 2 - size / 2;
  const dx = targetRect.left + targetRect.width / 2 - (startX + size / 2);
  const dy = targetRect.top + targetRect.height / 2 - (startY + size / 2);

  const particle = document.createElement("div");
  particle.className = "pdp-fly-to-bag";
  particle.style.left = `${startX}px`;
  particle.style.top = `${startY}px`;
  if (imageUrl) {
    const image = document.createElement("img");
    image.src = imageUrl;
    image.alt = "";
    particle.append(image);
  } else {
    particle.textContent = "emmac.";
  }
  document.body.append(particle);

  const animation = particle.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      {
        transform: `translate(${dx * 0.42}px, ${dy * 0.42 - 60}px) scale(0.78)`,
        opacity: 1,
        offset: 0.52,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(0.15)`, opacity: 0 },
    ],
    { duration: 720, easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)", fill: "forwards" },
  );
  animation.addEventListener(
    "finish",
    () => {
      particle.remove();
      target.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.22)", offset: 0.4 },
          { transform: "scale(1)" },
        ],
        { duration: 360, easing: "ease-out" },
      );
    },
    { once: true },
  );
  animation.addEventListener("cancel", () => particle.remove(), { once: true });
}
