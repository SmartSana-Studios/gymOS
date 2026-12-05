import type { ReactNode } from 'react';

/** Story 35.2 (FR-266, UX-DR35 image 3): the stock image slot of the Available empty state. It ships empty on purpose: the empty state then draws its 48-pt
 * `calendar-blank` glyph, and reads correctly with no image. An image is added here only after the owner has chosen it, its licence is recorded and the owner has
 * approved its duotone treatment and placement on a device; the slot's size is fixed so adding it moves nothing. */
export const classesEmptyImage: ReactNode = null;
