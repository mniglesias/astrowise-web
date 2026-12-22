import {
  afterNextRender,
  Component,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { prefersReducedMotion } from "../../../utils/motion";

const ROTATION_MS = 2600;

@Component({
  selector: "app-kinetic-title",
  templateUrl: "./kinetic-title.component.html",
  styleUrl: "./kinetic-title.component.scss",
})
export class KineticTitleComponent {
  protected readonly words = ["Experiencia", "digital", "para"];
  protected readonly endings = ["su negocio", "su marca", "su equipo"];
  protected readonly active = signal(0);

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (prefersReducedMotion()) return;

      const timer = setInterval(
        () => this.active.update((i) => (i + 1) % this.endings.length),
        ROTATION_MS
      );
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }
}
