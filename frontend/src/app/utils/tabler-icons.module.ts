import { NgModule } from "@angular/core";

import { TablerIconsModule } from "angular-tabler-icons";
import {
  IconSun,
  IconMoon,
  IconMail,
  IconDevicesCode,
  IconHome,
  IconPlus,
  IconUsers,
  IconMenu,
  IconChevronDown,
} from "angular-tabler-icons/icons";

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
} as const;

@NgModule({
  imports: [TablerIconsModule.pick(ICONS)],
  exports: [TablerIconsModule],
})
export class IconsModule {}
