// Every "landscape" image exported per space-station-image-naming-
// convention.md is delivered at a fixed 2688x1792 (confirmed across rings,
// suites, equipment, and Fidgewick art). A container that shows one of
// these images with a crop-to-fill resize mode (RN <Image resizeMode="cover">,
// or SVG preserveAspectRatio="xMidYMid slice") MUST have this same aspect
// ratio, or the crop-to-fill scaling will blow the image up far past the
// container and clip away most of it — e.g. a short, wide thumbnail box
// showing only a thin horizontal sliver of a much taller-relative-to-width
// source image. Always derive thumbnail height from this constant (RN
// `aspectRatio` style, or `width / LANDSCAPE_IMAGE_ASPECT_RATIO` for cases
// needing a literal pixel value, e.g. SVG geometry) — never hardcode a
// pixel height alongside a cover/slice resize mode.
export const LANDSCAPE_IMAGE_ASPECT_RATIO = 2688 / 1792;
