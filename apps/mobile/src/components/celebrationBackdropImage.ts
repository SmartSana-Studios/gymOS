import type { ImageSource } from 'expo-image';

/** Story 35.10 (FR-266, UX-DR35 image 2, MA-20): the stock image slot behind the milestone celebration. It ships empty on purpose: with no image the screen shows the
 * plain `background` and reads correctly. An image is added here (a `require()` of the file) only after the owner has chosen it, its licence is recorded and the owner has
 * approved the image, its duotone and its look under the 75% scrim on a device in both themes. The file is delivered already treated as a single-colour duotone in
 * `brand-navy` (grey to navy): the app never filters an image at run time, which would cost the weakest phone. The slot is absolutely positioned, so adding the image
 * moves nothing. */
export const celebrationBackdropImage: ImageSource | number | null = null;
