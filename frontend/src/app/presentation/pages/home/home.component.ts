import { Component, computed, HostListener, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatToolbarModule } from "@angular/material/toolbar";
import { MatTooltipModule } from "@angular/material/tooltip";
import { IconsModule } from "../../../utils/tabler-icons.module";
import { ThemeService } from "../../../services/theme.service";
import { FadeInDirective } from "../../directives/fade-in.directive";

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
    RouterModule,
    IconsModule,
    FadeInDirective,
  ],
})
export class HomeComponent {
  protected readonly themeService = inject(ThemeService);

  currentTheme = computed(() => this.themeService.currentTheme());

  isSticky = false;
  isMobileMenuOpen = false;

  @HostListener("window:scroll")
  onScroll() {
    this.isSticky = window.scrollY > 50;
  }

  constructor() {}

  toggleTheme() {
    const newTheme = this.currentTheme().id === "light" ? "dark" : "light";
    this.themeService.setTheme(newTheme);
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }
}
