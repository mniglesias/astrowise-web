import { NgModule } from "@angular/core";

import {
  TablerIconComponent,
  provideTablerIcons,
  IconSun,
  IconMoon,
  IconMail,
  IconDevicesCode,
  IconHome,
  IconPlus,
  IconUsers,
  IconMenu,
  IconChevronDown,
  IconX,
} from "@tabler/icons-angular";

const ICONS = {
  IconSun,
  IconMoon,
  IconPlus,
  IconMail,
  IconDevicesCode,
  IconHome,
  IconUsers,
  IconMenu,
  IconChevronDown,
  IconX,
};

@NgModule({
  imports: [TablerIconComponent],
  exports: [TablerIconComponent],
  providers: [provideTablerIcons(ICONS)],
})
export class IconsModule {}
