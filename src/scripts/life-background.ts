import { Life } from "@/scripts/life";

const CELL_PX = 9;
/** Lado do quadrado no centro de cada célula. As mortas formam uma malha fina e fraca, de onde as vivas se destacam. */
const DEAD_DOT_PX = 1;
const DEAD_ALPHA = 0.09;
const LIVE_DOT_PX = 3;
const LIVE_ALPHA = 0.18;
const STEP_MS = 170;
const DENSITY = 0.22;
/** Gerações calculadas antes da primeira aparecer, para o ruído do sorteio já ter virado padrões reconhecíveis. */
const WARMUP_STEPS = 30;
/**
 * Abaixo desta fração de células vivas, ou depois deste número de passos sem mudança, um glider é inserido para agitar
 * a grade.
 */
const MIN_POPULATION = 0.04;
const MAX_QUIET_STEPS = 10;

/**
 * O Jogo da Vida de Conway na cor de destaque, no `canvas.life-background` atrás do rodapé. Só roda enquanto está na
 * tela.
 */
export function initLifeBackground(): () => void {
  const canvas = document.querySelector<HTMLCanvasElement>(
    "canvas.life-background",
  );
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return () => {};
  const styles = getComputedStyle(canvas);
  const deadColor = styles.getPropertyValue("--color-paper").trim();
  const liveColor = styles.getPropertyValue("--color-accent").trim();
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  let life = new Life(1, 1);
  let frame = 0;
  let lastStep = 0;

  const drawDot = (i: number, size: number, alpha: number) => {
    const inset = (CELL_PX - size) / 2;
    context.globalAlpha = alpha;
    context.fillRect(
      (i % life.cols) * CELL_PX + inset,
      Math.floor(i / life.cols) * CELL_PX + inset,
      size,
      size,
    );
  };

  const draw = () => {
    context.clearRect(0, 0, life.cols * CELL_PX, life.rows * CELL_PX);
    context.fillStyle = deadColor;
    life.brightness.forEach((_, i) => drawDot(i, DEAD_DOT_PX, DEAD_ALPHA));
    context.fillStyle = liveColor;
    life.brightness.forEach((value, i) => {
      if (value >= 0.05) drawDot(i, LIVE_DOT_PX, value * LIVE_ALPHA);
    });
  };

  const stirIfSettled = () => {
    if (
      life.population >= life.cols * life.rows * MIN_POPULATION &&
      life.quietSteps < MAX_QUIET_STEPS
    )
      return;
    const random = (max: number) => Math.floor(Math.random() * max);
    life.addGlider(
      random(life.cols),
      random(life.rows),
      Math.random() < 0.5,
      Math.random() < 0.5,
    );
  };

  const tick = (now: number) => {
    if (now - lastStep >= STEP_MS) {
      lastStep = now;
      life.step();
      stirIfSettled();
      draw();
    }
    frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const cols = Math.ceil(canvas.clientWidth / CELL_PX);
    const rows = Math.ceil(canvas.clientHeight / CELL_PX);
    if (cols === life.cols && rows === life.rows) return;
    life = new Life(cols, rows);
    life.randomize(DENSITY);
    for (let i = 0; i < WARMUP_STEPS; i++) life.step();
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(cols * CELL_PX * scale);
    canvas.height = Math.round(rows * CELL_PX * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  // Com movimento reduzido, a primeira geração desenhada fica como um padrão parado.
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry?.isIntersecting && !reducedMotion)
      frame = requestAnimationFrame(tick);
  });
  visibility.observe(canvas);
  return () => {
    resizeObserver.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(frame);
  };
}
