/** Marca com `data-playing` os previews das redes que estão na tela. As animações ficam em `styles.css`. */
export function initSocialPreviews(): () => void {
  const visibility = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) =>
      target.toggleAttribute("data-playing", isIntersecting),
    );
  });
  document.querySelectorAll("[data-social-preview]").forEach((preview) => {
    visibility.observe(preview);
  });
  return () => visibility.disconnect();
}
