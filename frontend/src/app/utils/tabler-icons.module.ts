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
  IconX,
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
  IconX
} as const;

@NgModule({
  imports: [TablerIconsModule.pick(ICONS)],
  exports: [TablerIconsModule],
})
export class IconsModule {}
