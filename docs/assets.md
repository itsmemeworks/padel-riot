# Art and type

The nine example players in [club.webp](../public/club.webp) are fictional. The portrait grid was made with built-in image generation and saved as WebP for the demo. A player's own image stays in their squad. No user photos, private recordings or real bookings are included.

## Portrait generation prompt

> Use case: photorealistic-natural. Asset type: one square 3-by-3 grid portrait sprite sheet to use as the nine fictional friends in a padel league demo. Make one square with EXACTLY NINE full-bleed square tiles, each of equal size in exactly three rows of three. No borders, padding or gutters at all. Each tile is a distinct, close-up, authentic, unretouched colour headshot of one fictional adult recreational padel player smiling or looking playfully competitive towards camera, like nine friends snapped during the same sports campaign. Each face fills its tile, centred with top of hair and full chin visible for a circular crop. Just head and top of shoulders, different unbranded sports tops. Sharp high quality editorial photography, beautiful warm daylight, luminous eyes, distinct natural expressions and individual hair, against simple softly defocused outdoor backgrounds in hues of cobalt, sky blue, mint, lavender or warm peach. Top row left to right: South Asian woman aged 30 with dark ponytail and a genuine grin in a bright lime shirt, white man aged 33 with brown wavy curls, short beard and a happy smile in a blue shirt, Black British man aged 31 with a tight fade smiling widely in mint. Middle row left to right: ginger-haired woman aged 35 with freckles in a black top, East Asian woman aged 29 with a black bob in cobalt, olive-skinned man aged 40 with short greying hair, dark eyebrows and stubble in an orange shirt. Bottom row left to right: dark-skinned Black woman aged 36 with braids in lavender, Latino man aged 29 with dark hair and a white headband in navy, brunette white woman aged 38 in a coral top. All nine tiles are equal, independent portraits. No text or symbols, no studio formality, no equipment, no white lines.

## Other assets

- [Ball artwork](../artwork/ball.svg) and [app icon](../public/logo.svg) are original vector drawings. The site uses local raster exports for the textured ball and installed app icons.
- DM Sans and Anton from Fontsource are distributed under the SIL Open Font License. The [DM Sans](../public/fonts/variable-dm-sans-OFL.txt) and [Anton](../public/fonts/anton-OFL.txt) license files ship with the fonts.
- The GitHub link uses the [Octicons](https://github.com/primer/octicons) mark-github-24 symbol under its [MIT licence](../artwork/octicons-LICENSE.txt).
- Other UI icons are from lucide-react. See the [Lucide license](https://lucide.dev/license).

- [The website portraits](screens/portraits.webp) are a smaller export of the same fictional grid. [English](screens/share-en.jpg) and [Spanish](screens/share-es.jpg) link cards show the example team draw. To capture them again, run `npm run build:website`, then `node scripts/riot-covers.mjs` with Playwright Chromium installed. Inspect both images before rebuilding.
- Screenshot reading uses the [Tesseract English model](../artwork/tessdata-LICENSE.txt). Web recognition runs in a separate worker on the device. The booking form receives only the extracted schedule fields. See [third-party notices](../public/notices.txt).
