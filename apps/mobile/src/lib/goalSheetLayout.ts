import { FONT_SCALE_STACK } from '@/lib/a11y';
import type { PillView, SheetViewModel } from '@/lib/weeklyGoalSheet';

/** Story 35.8 (UX-DR155, UX-DR131): the one layout rule the goal sheet adds to the frozen view model. `vm.pillRows` already splits by window width
 * (one row of seven from 404 wide, otherwise 1 to 4 and 5 to 7); at a font scale above 1.3 the pills wrap to those same two rows whatever the width, because a
 * numeral at that size no longer fits seven across. The font scale comes in as an argument (the screen reads it from `useWindowDimensions`), so this stays plain. */
export function goalPillRows(vm: Pick<SheetViewModel, 'pills' | 'pillRows'>, fontScale: number): PillView[][] {
  if (fontScale <= FONT_SCALE_STACK) return vm.pillRows;
  return [vm.pills.slice(0, 4), vm.pills.slice(4)].filter((row) => row.length > 0);
}
