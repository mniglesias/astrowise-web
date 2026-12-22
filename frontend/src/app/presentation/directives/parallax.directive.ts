import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  NgZone,
} from "@angular/core";
import { prefersReducedMotion } from "../../utils/motion";

/**
 * Publica la posición del scroll como variables CSS para que los estilos
 * muevan cada capa a su velocidad.
 */
@Directive({ selector: "[appParallax]" })
export class ParallaxDirective {
  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (prefersReducedMotion()) return;

      let frame = 0;
      const update = () => {
        frame = 0;
        host.style.setProperty("--scroll-y", `${window.scrollY}`);
      };
      const onScroll = () => (frame ||= requestAnimationFrame(update));

      zone.runOutsideAngular(() =>
        window.addEventListener("scroll", onScroll, { passive: true })
      );
      destroyRef.onDestroy(() => {
        window.removeEventListener("scroll", onScroll);
        cancelAnimationFrame(frame);
      });
      update();
    });
  }
}
