import { Component, computed, HostListener, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatToolbarModule } from "@angular/material/toolbar";
import { MatTooltipModule } from "@angular/material/tooltip";
import { IconsModule } from "../../../utils/tabler-icons.module";
import { ThemeService } from "../../../services/theme.service";
import { FadeInDirective } from "../../directives/fade-in.directive";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";

@Component({
  selector: "app-home",
  templateUrl: "./home.component.html",
  styleUrl: "./home.component.scss",
  standalone: true,
  imports: [
    CommonModule,
    MatToolbarModule,
    MatButtonModule,
    MatTooltipModule,
    RouterModule,
    IconsModule,
    FadeInDirective,
    ReactiveFormsModule,
  ],
})
export class HomeComponent {
  protected readonly themeService = inject(ThemeService);
  private readonly fb = inject(FormBuilder);

  currentTheme = computed(() => this.themeService.currentTheme());

  isSticky = false;
  isMobileMenuOpen = false;

  contactForm: FormGroup;

  constructor() {
    this.contactForm = this.fb.group({
      name: ["", [Validators.required, Validators.minLength(2)]],
      email: ["", [Validators.required, Validators.email]],
      message: ["", [Validators.required, Validators.minLength(10)]],
    });
  }

  @HostListener("window:scroll")
  onScroll() {
    this.isSticky = window.scrollY > 50;
  }

  toggleTheme() {
    const newTheme = this.currentTheme().id === "light" ? "dark" : "light";
    this.themeService.setTheme(newTheme);
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  onSubmit() {
    if (this.contactForm.valid) {
      const { name, email, message } = this.contactForm.value;
      const recipient = "matiasnicolasiglesiasseliman@gmail.com";
      const subject = `Nuevo mensaje de contacto de ${name}`;
      const body = `Nombre: ${name}%0D%0AEmail: ${email}%0D%0A%0D%0AMensaje:%0D%0A${message}`;

      // Abrir cliente de email con los datos prellenados
      window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(
        subject
      )}&body=${body}`;

      // Resetear formulario
      this.contactForm.reset();
    } else {
      // Marcar todos los campos como tocados para mostrar errores
      Object.keys(this.contactForm.controls).forEach((key) => {
        this.contactForm.get(key)?.markAsTouched();
      });
    }
  }
}
