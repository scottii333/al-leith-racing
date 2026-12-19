/** Where the round mark (the logo or the horse's photo) sits on the swirl, as the flow canvas draws it. */
export type HorseCircle = {
  /** Width and height of the cream circle. */
  size: number;
  /** Width and height of the logo inside it. */
  logo: number;
  /** Space above the circle; left out, the circle sits in the middle of its box. */
  top?: number;
};

/** The thin cream ring that frames a photo inside the circle (3 on the canvas). */
export const PHOTO_RING = 3;

/** The big horse card: canvas 208.5 tall, circle 98.6, logo 52, 7 from the top. */
export function cardCircle(height: number): HorseCircle {
  return { size: height * 0.473, logo: height * 0.2494, top: height * 0.0338 };
}

/** The Horses tab tile on an account: canvas 179 across, circle 88.784, logo 52, in the middle. */
export function tileCircle(side: number): HorseCircle {
  return { size: side * 0.496, logo: side * 0.2905 };
}

/** The horse picker tile (canvas 159 tall): circle 76, logo 46, 20 from the top. */
export const PICKER_CIRCLE: HorseCircle = { size: 76, logo: 46, top: 20 };

/** The tall page cover (canvas): a 152 circle with a 120 logo, set below the Back button. */
export function pageCircle(top: number): HorseCircle {
  return { size: 152, logo: 120, top };
}

export type HorseLook = 'photo-fills' | 'photo-in-circle' | 'logo-in-circle';

/**
 * What a horse is drawn with. Only the page lets a photo fill the cover; everywhere else the photo
 * sits in the circle over the swirl, and a horse with no photo (or one that failed) shows the logo.
 */
export function horseLook(hasPhoto: boolean, fillsCover: boolean): HorseLook {
  if (!hasPhoto) return 'logo-in-circle';
  return fillsCover ? 'photo-fills' : 'photo-in-circle';
}
