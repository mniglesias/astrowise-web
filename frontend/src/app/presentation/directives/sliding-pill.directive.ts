import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
} from "@angular/core";

/**
 * Publica como variables CSS la posición de una cápsula que se desliza entre
 * los enlaces: sigue al cursor o al foco y, si no, marca la sección a la vista.
 */
@Directive({
  selector: "[appSlidingPill]",
  host: {
    "(pointerover)": "point($event)",
    "(pointerleave)": "release()",
    "(focusin)": "point($event)",
    "(focusout)": "release()",
  },
})
export class SlidingPillDirective {
  /** Id de la sección de cada enlace, en el mismo orden que los enlaces. */
  readonly sections = input.required<string[]>({ alias: "appSlidingPill" });

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private pointed: HTMLElement | undefined;
  private current = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const onScroll = () => {
        const index = this.sectionInView();
        if (index === this.current) return;
        this.current = index;
        this.place();
      };
      // Los enlaces cambian de tamaño al cargar la fuente o al pasar a móvil
      const observer = new ResizeObserver(() => this.place());
      this.items().forEach((item) => observer.observe(item));

      window.addEventListener("scroll", onScroll, { passive: true });
      destroyRef.onDestroy(() => {
        window.removeEventListener("scroll", onScroll);
        observer.disconnect();
      });
      onScroll();
    });
  }

  point(event: Event) {
    const item = this.items().find((i) => i.contains(event.target as Node));
    if (!item) return;
    this.pointed = item;
    this.place();
  }

  release() {
    this.pointed = undefined;
    this.place();
  }

  private place() {
    const item = this.pointed ?? this.items()[this.current];
    if (!item) return;
    const style = this.host.style;
    style.setProperty("--pill-x", `${item.offsetLeft}px`);
    style.setProperty("--pill-y", `${item.offsetTop}px`);
    style.setProperty("--pill-width", `${item.offsetWidth}px`);
    style.setProperty("--pill-height", `${item.offsetHeight}px`);
  }

  /** La última sección cuyo comienzo ya pasó la mitad de la pantalla. */
  private sectionInView(): number {
    const ids = this.sections();
    const { scrollHeight } = document.documentElement;
    // La última sección es corta y puede no llegar nunca a la mitad
    if (window.scrollY + window.innerHeight >= scrollHeight - 2) {
      return ids.length - 1;
    }

    const middle = window.innerHeight / 2;
    return ids.reduce((found, id, index) => {
      const top = document.getElementById(id)?.getBoundingClientRect().top;
      return top !== undefined && top <= middle ? index : found;
    }, 0);
  }

  private items(): HTMLElement[] {
    return Array.from(this.host.children) as HTMLElement[];
  }
}
