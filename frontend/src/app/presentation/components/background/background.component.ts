import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  NgZone,
  viewChild,
} from "@angular/core";
import { prefersReducedMotion } from "../../../utils/motion";
import { Constellation } from "./constellation";

/**
 * - `halo`: una luz suave y centrada detrás del contenido.
 * - `cursor`: una luz sigue al ratón, une los puntos por donde pasa y cada clic
 *   teje una red circular.
 * - `tinte`: un degradado diagonal parejo, sin foco de luz.
 */
export type BackgroundVariant = "halo" | "cursor" | "tinte";

@Component({
  selector: "app-background",
  templateUrl: "./background.component.html",
  styleUrl: "./background.component.scss",
  host: {
    "aria-hidden": "true",
    "[class.halo]": "variant() === 'halo'",
    "[class.cursor]": "variant() === 'cursor'",
    "[class.tinte]": "variant() === 'tinte'",
  },
})
export class BackgroundComponent {
  readonly variant = input<BackgroundVariant>("cursor");

  private readonly canvas =
    viewChild<ElementRef<HTMLCanvasElement>>("canvas");

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (prefersReducedMotion()) return;

      const canvas = this.canvas()?.nativeElement;
      if (!canvas) return;
      // La palabra grande de la portada tapa la red y reacciona al cursor
      const constellation = new Constellation(canvas, () =>
        document.querySelector<HTMLElement>("[data-backdrop-word]")
      );

      // La luz solo sigue al ratón; la constelación responde también al dedo
      const onMove = (event: PointerEvent) => {
        constellation.moveTo(event.clientX, event.clientY);
        if (event.pointerType !== "mouse") return;
        host.style.setProperty("--x", `${event.clientX}px`);
        host.style.setProperty("--y", `${event.clientY}px`);
      };
      const onLift = () => constellation.lift();
      const onClick = (event: MouseEvent) => {
        // `detail` es 0 cuando el clic viene del teclado y no hay posición
        if (event.detail) constellation.weave(event.clientX, event.clientY);
      };
      const onResize = () => constellation.resize();
      const root = document.documentElement;

      zone.runOutsideAngular(() => {
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("pointerup", onLift);
        window.addEventListener("pointercancel", onLift);
        window.addEventListener("resize", onResize);
        window.addEventListener("click", onClick);
        root.addEventListener("pointerleave", onLift);
      });
      destroyRef.onDestroy(() => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onLift);
        window.removeEventListener("pointercancel", onLift);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("click", onClick);
        root.removeEventListener("pointerleave", onLift);
        constellation.destroy();
      });
    });
  }
}
