/** Separación de la rejilla; debe coincidir con la de los estilos. */
const SPACING = 28;
/** Distancia al cursor a la que un punto se enciende. */
const REACH = 100;
/** Tiempo que tarda en apagarse un punto. */
const FADE_MS = 1400;

/** Red que teje un clic: tamaño y tiempos de crecer, quedarse y apagarse. */
const WEB_RADIUS = 200;
const GROW_MS = 800;
const HOLD_MS = 400;
const OUT_MS = 500;

/** Radio de la luz que recorre el contorno de la palabra bajo el cursor. */
const WORD_GLOW_RADIUS = 240;
/** Opacidad con la que la palabra se ve cuando la portada está a la vista. */
const WORD_OPACITY = 0.05;

interface Point {
  x: number;
  y: number;
}

/** Línea que se traza desde `from` hacia `to` entre los instantes indicados. */
interface Thread {
  from: Point;
  to: Point;
  begin: number;
  end: number;
}

interface Web {
  start: number;
  threads: Thread[];
}

/**
 * Enciende los puntos de la rejilla por los que pasa el cursor y los une con
 * líneas; cada clic teje además una red circular que crece de punto en punto.
 * La red queda por detrás de la palabra del fondo, cuyo contorno se ilumina al
 * pasar por encima. Solo dibuja mientras queda algo encendido.
 */
export class Constellation {
  private readonly context: CanvasRenderingContext2D;
  /** Intensidad (0 a 1) de cada punto encendido, por índice en la rejilla. */
  private readonly lit = new Map<number, number>();
  private webs: Web[] = [];
  private pointer: Point = { x: 0, y: 0 };
  /** Intensidad (0 a 1) del brillo de la palabra. */
  private glow = 0;
  private columns = 0;
  private rows = 0;
  private stroke: CanvasGradient | string = "";
  private last: { x: number; y: number } | undefined;
  private frame = 0;
  private time = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly word: () => HTMLElement | null
  ) {
    this.context = canvas.getContext("2d")!;
    this.resize();
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    const ratio = window.devicePixelRatio || 1;
    this.canvas.width = width * ratio;
    this.canvas.height = height * ratio;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const gradient = this.context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#f09819");
    gradient.addColorStop(1, "#ff5857");
    this.stroke = gradient;

    this.columns = Math.ceil(width / SPACING);
    this.rows = Math.ceil(height / SPACING);
    this.lit.clear();
    this.webs = [];
  }

  /** Une la posición anterior con la nueva para que un gesto rápido no salte. */
  moveTo(x: number, y: number) {
    const from = this.last ?? { x, y };
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot(x - from.x, y - from.y) / (REACH / 2))
    );
    for (let step = 1; step <= steps; step++) {
      this.light(
        from.x + ((x - from.x) * step) / steps,
        from.y + ((y - from.y) * step) / steps
      );
    }
    this.last = { x, y };
    this.shine(x, y);
    this.start();
  }

  /** Teje una red alrededor de la posición indicada. */
  weave(x: number, y: number) {
    const threads = this.plan(x, y);
    if (!threads.length) return;
    this.webs.push({ start: performance.now(), threads });
    this.shine(x, y);
    this.start();
  }

  /** Corta la estela: el siguiente movimiento empieza de cero. */
  lift() {
    this.last = undefined;
  }

  destroy() {
    cancelAnimationFrame(this.frame);
  }

  private shine(x: number, y: number) {
    this.pointer = { x, y };
    this.glow = 1;
  }

  private start() {
    if (this.frame) return;
    this.time = performance.now();
    this.frame = requestAnimationFrame(this.draw);
  }

  private light(x: number, y: number) {
    const reach = Math.ceil(REACH / SPACING);
    const column = Math.floor(x / SPACING);
    const row = Math.floor(y / SPACING);

    for (let r = row - reach; r <= row + reach; r++) {
      for (let c = column - reach; c <= column + reach; c++) {
        if (c < 0 || r < 0 || c >= this.columns || r >= this.rows) continue;

        const distance = Math.hypot(this.position(c) - x, this.position(r) - y);
        const intensity = 1 - distance / REACH;
        const index = r * this.columns + c;
        if (intensity > (this.lit.get(index) ?? 0)) {
          this.lit.set(index, intensity);
        }
      }
    }
  }

  private readonly draw = (now: number) => {
    const elapsed = Math.max(now - this.time, 0);
    this.time = now;
    const context = this.context;
    context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    context.strokeStyle = this.stroke;
    context.fillStyle = this.stroke;
    context.lineWidth = 1;

    for (const [index, previous] of this.lit) {
      const intensity = previous - elapsed / FADE_MS;
      if (intensity <= 0) this.lit.delete(index);
      else this.lit.set(index, intensity);
    }

    for (const [index, intensity] of this.lit) {
      const c = index % this.columns;
      const r = Math.floor(index / this.columns);
      const x = this.position(c);
      const y = this.position(r);

      context.globalAlpha = Math.min(intensity * 1.6, 1);
      this.dot(x, y, 1 + intensity * 1.6);

      // Cada punto se une solo con algunos vecinos, para que el dibujo se vea
      // como una constelación y no como una cuadrícula
      const seed = this.seed(c, r);
      if (seed & 1) this.link(x, y, c + 1, r, intensity);
      if (seed & 2) this.link(x, y, c, r + 1, intensity);
      this.link(x, y, seed & 4 ? c + 1 : c - 1, r + 1, intensity);
    }

    this.webs = this.webs.filter(
      (web) => now - web.start < GROW_MS + HOLD_MS + OUT_MS
    );
    for (const web of this.webs) this.drawWeb(web, now - web.start);

    this.glow = Math.max(this.glow - elapsed / FADE_MS, 0);
    this.drawWord();

    context.globalAlpha = 1;
    const pending = this.lit.size || this.webs.length || this.glow;
    this.frame = pending ? requestAnimationFrame(this.draw) : 0;
  };

  /** Recorta la red con la forma de las letras y enciende su contorno. */
  private drawWord() {
    const element = this.word();
    if (!element) return;
    const style = getComputedStyle(element);
    const visibility = Math.min(Number(style.opacity) / WORD_OPACITY, 1);
    if (visibility <= 0) return;

    const context = this.context;
    const box = element.getBoundingClientRect();
    const text = element.textContent?.trim() ?? "";
    const spacing = parseFloat(style.letterSpacing) || 0;

    context.save();
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const metrics = context.measureText(text);
    const ascent = metrics.fontBoundingBoxAscent;
    const height = ascent + metrics.fontBoundingBoxDescent;
    const baseline = box.top + (box.height - height) / 2 + ascent;

    // Letra a letra: no todos los navegadores admiten interletrado en canvas
    const letters: { char: string; x: number }[] = [];
    let x = box.left;
    for (const char of text) {
      letters.push({ char, x });
      x += context.measureText(char).width + spacing;
    }

    context.globalCompositeOperation = "destination-out";
    context.globalAlpha = visibility;
    for (const { char, x } of letters) context.fillText(char, x, baseline);

    if (this.glow > 0) {
      const { x: px, y: py } = this.pointer;
      const light = context.createRadialGradient(
        px, py, 0,
        px, py, WORD_GLOW_RADIUS
      );
      light.addColorStop(0, "#f09819");
      light.addColorStop(0.5, "#ff5857");
      light.addColorStop(1, "rgba(255, 88, 87, 0)");

      context.strokeStyle = light;
      context.lineWidth = 4;
      context.globalCompositeOperation = "source-over";
      context.globalAlpha = this.glow * visibility;
      for (const { char, x } of letters) context.strokeText(char, x, baseline);

      // Se vacía el interior: queda solo el borde exterior, sin los trazos que
      // se cruzan dentro de algunas letras de la tipografía
      context.globalCompositeOperation = "destination-out";
      context.globalAlpha = 1;
      context.fillStyle = "#000";
      for (const { char, x } of letters) context.fillText(char, x, baseline);
    }
    context.restore();
  }

  private drawWeb({ threads }: Web, age: number) {
    const fading = Math.max(age - GROW_MS - HOLD_MS, 0) / OUT_MS;
    const alpha = Math.max(1 - fading, 0);

    for (const { from, to, begin, end } of threads) {
      if (age < begin) continue;
      const drawn = Math.min((age - begin) / (end - begin), 1);

      this.context.globalAlpha = alpha * 0.7;
      this.context.beginPath();
      this.context.moveTo(from.x, from.y);
      this.context.lineTo(
        from.x + (to.x - from.x) * drawn,
        from.y + (to.y - from.y) * drawn
      );
      this.context.stroke();

      this.context.globalAlpha = alpha;
      this.dot(from.x, from.y, 2);
      if (drawn === 1) this.dot(to.x, to.y, 2);
    }
  }

  /**
   * Decide el orden en que crece la red: parte del punto más cercano al clic y
   * alcanza cada vecino por el camino más corto, con tramos de duración al azar
   * para que las ramas avancen de forma irregular.
   */
  private plan(x: number, y: number): Thread[] {
    const pending = new Map<string, Point & { c: number; r: number }>();
    const reach = Math.ceil(WEB_RADIUS / SPACING);
    const column = Math.floor(x / SPACING);
    const row = Math.floor(y / SPACING);

    for (let r = row - reach; r <= row + reach; r++) {
      for (let c = column - reach; c <= column + reach; c++) {
        if (c < 0 || r < 0 || c >= this.columns || r >= this.rows) continue;
        const point = { c, r, x: this.position(c), y: this.position(r) };
        if (Math.hypot(point.x - x, point.y - y) <= WEB_RADIUS) {
          pending.set(`${c},${r}`, point);
        }
      }
    }

    const origin = `${column},${row}`;
    const times = new Map<string, number>([[origin, 0]]);
    const parents = new Map<string, string>();
    const reached = new Map<string, Point & { c: number; r: number }>();

    while (pending.size) {
      let key = "";
      let time = Infinity;
      for (const candidate of pending.keys()) {
        const value = times.get(candidate) ?? Infinity;
        if (value < time) [key, time] = [candidate, value];
      }
      if (!key) break;

      const point = pending.get(key)!;
      pending.delete(key);
      reached.set(key, point);

      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const next = `${point.c + dc},${point.r + dr}`;
        const arrival = time + Math.hypot(dc, dr) * (0.3 + Math.random() * 1.7);
        if (pending.has(next) && arrival < (times.get(next) ?? Infinity)) {
          times.set(next, arrival);
          parents.set(next, key);
        }
      }
    }

    const scale = GROW_MS / Math.max(...[...reached.keys()].map((k) => times.get(k)!), 1);
    const at = (key: string) => times.get(key)! * scale;
    const threads: Thread[] = [];

    for (const [key, point] of reached) {
      const parent = parents.get(key);
      if (parent) {
        threads.push({ from: reached.get(parent)!, to: point, begin: at(parent), end: at(key) });
      }

      // Una diagonal extra por punto cierra la malla cuando ambos extremos ya están
      const side = this.seed(point.c, point.r) & 4 ? 1 : -1;
      const other = `${point.c + side},${point.r + 1}`;
      if (reached.has(other) && parents.get(other) !== key && parent !== other) {
        const begin = Math.max(at(key), at(other));
        threads.push({ from: point, to: reached.get(other)!, begin, end: begin + 110 });
      }
    }

    return threads;
  }

  private dot(x: number, y: number, radius: number) {
    this.context.beginPath();
    this.context.arc(x, y, radius, 0, Math.PI * 2);
    this.context.fill();
  }

  private link(x: number, y: number, c: number, r: number, intensity: number) {
    if (c < 0 || c >= this.columns) return;
    const other = this.lit.get(r * this.columns + c);
    if (!other) return;

    this.context.globalAlpha = Math.min(intensity, other) * 0.8;
    this.context.beginPath();
    this.context.moveTo(x, y);
    this.context.lineTo(this.position(c), this.position(r));
    this.context.stroke();
  }

  private position(cell: number): number {
    return cell * SPACING + SPACING / 2;
  }

  /** Valor pseudoaleatorio pero fijo para cada punto. */
  private seed(column: number, row: number): number {
    return (((column * 73856093) ^ (row * 19349663)) >>> 3) & 7;
  }
}
