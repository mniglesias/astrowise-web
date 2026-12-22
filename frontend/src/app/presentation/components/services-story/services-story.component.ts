import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from "@angular/core";

@Component({
  selector: "app-services-story",
  templateUrl: "./services-story.component.html",
  styleUrl: "./services-story.component.scss",
  host: { "[style.--steps]": "services.length" },
})
export class ServicesStoryComponent {
  protected readonly services = [
    { icon: "💼", text: "Aplicaciones web que crecen con tu negocio" },
    { icon: "⚙️", text: "Automatización inteligente de procesos" },
    { icon: "🎨", text: "Diseño UI/UX que enamora a tus usuarios" },
    { icon: "🔌", text: "Integraciones y APIs robustas" },
  ];
  protected readonly active = signal(0);

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const update = () => {
        const index = Math.floor(this.progress() * this.services.length);
        this.active.set(Math.min(index, this.services.length - 1));
      };

      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      destroyRef.onDestroy(() => {
        window.removeEventListener("scroll", update);
        window.removeEventListener("resize", update);
      });
      update();
    });
  }

  /** Lleva el scroll al punto medio del tramo que muestra ese servicio. */
  protected goTo(index: number) {
    const top = window.scrollY + this.host.getBoundingClientRect().top;
    const ratio = (index + 0.5) / this.services.length;
    window.scrollTo({ top: top + ratio * this.distance(), behavior: "smooth" });
  }

  private distance(): number {
    return Math.max(this.host.offsetHeight - window.innerHeight, 1);
  }

  private progress(): number {
    const scrolled = -this.host.getBoundingClientRect().top;
    return Math.min(Math.max(scrolled / this.distance(), 0), 1);
  }
}
