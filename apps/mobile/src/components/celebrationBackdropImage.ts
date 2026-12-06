import type { ImageSource } from 'expo-image';

import { PHOTOS } from '@/components/ladder/photos';

/** Story 35.10 (FR-266, UX-DR35 image 2, MA-20): the stock image slot behind the milestone celebration. It shipped empty until the owner approved an image. Ladder look
 * (2026-12-06): the slot is filled with the `sprint` photo that is already bundled (`PHOTOS`, credits in assets/photos-preview/CREDITS.md), so no new asset and no new person
 * beyond the model-release item already open for the seven photos. It is drawn under `celebration-scrim` (`background` at 75%), so the words on top keep their contrast; the
 * app never filters an image at run time, which would cost the weakest phone. The slot is absolutely positioned, so the image moves nothing. Set it back to `null` to show the
 * plain `background` again. */
export const celebrationBackdropImage: ImageSource | number | null = PHOTOS.sprint;
