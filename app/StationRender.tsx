import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { Ring, RingType } from '../types';
import { MANDATORY_RING_SLOTS } from '../types';
import { RING_ART } from './ringArt';
import { LANDSCAPE_IMAGE_ASPECT_RATIO } from './imageAspectRatio';

const ALL_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8];
const MANDATORY_SLOTS = new Set(Object.values(MANDATORY_RING_SLOTS) as number[]);

interface StationRenderProps {
  rings: Ring[];
  onTapEmptySlot: (slotIndex: number) => void;
  onTapRing: (ring: Ring) => void;
}

// space-station-phase4-rings.md: the outside-view station render — the
// spindle with all 8 slots, mandatory rings shown fully built, open slots
// shown bare (no ring geometry) until construction starts. Rendered as a
// vertical list, slot 1 (docking bay end) at top through slot 8
// (environment/comms end) at bottom, matching the fixed mandatory-slot
// layout from space-station-phase1-data-model.md section 2.2a.
export default function StationRender({ rings, onTapEmptySlot, onTapRing }: StationRenderProps) {
  const { width } = useWindowDimensions();
  // Capped well below the screen width (was 520) — this list isn't
  // virtualized (only ever up to 8 slots, all always mounted), and it sits
  // resident in memory for as long as the app is open, including the whole
  // time any modal (Purchase, Mining, News, Disclosures) is on top of it.
  // Decode memory scales with area, so this cap matters a lot for the same
  // Android image-decoder memory pool the Purchase screen ran into.
  const cardWidth = Math.min(width - 40, 360);
  const cardHeight = cardWidth / LANDSCAPE_IMAGE_ASPECT_RATIO;

  return (
    <View style={styles.spindleColumn}>
      <View style={styles.spindleLine} />
      {ALL_SLOTS.map((slot) => {
        const ring = rings.find((r) => r.slotIndex === slot);
        return (
          <View key={slot} style={styles.slotRow}>
            <View style={styles.spindleDot} />
            {ring ? (
              <RingThumb ring={ring} width={cardWidth} height={cardHeight} onPress={() => onTapRing(ring)} />
            ) : (
              <EmptySlot slotIndex={slot} width={cardWidth} height={cardHeight} onPress={() => onTapEmptySlot(slot)} />
            )}
          </View>
        );
      })}
    </View>
  );
}

function EmptySlot({
  slotIndex,
  width,
  height,
  onPress,
}: {
  slotIndex: number;
  width: number;
  height: number;
  onPress: () => void;
}) {
  return (
    <Pressable style={[styles.emptySlot, { width, height }]} onPress={onPress}>
      <Text style={styles.emptySlotText}>Slot {slotIndex} — Empty</Text>
      <Text style={styles.emptySlotSubtext}>Tap to build</Text>
    </Pressable>
  );
}

function RingThumb({
  ring,
  width,
  height,
  onPress,
}: {
  ring: Ring;
  width: number;
  height: number;
  onPress: () => void;
}) {
  const art = RING_ART[ring.type as RingType].landscape;
  const progress = ring.status === 'active' ? 100 : ring.constructionProgressPercent;
  // Reveal via a circle grown from the image center, radius scaled to the
  // rect's half-diagonal so it fully covers the corners at 100% — an
  // approximation of the elliptical-arc reveal described in the data model
  // doc, since no per-image alpha/vector silhouette exists to trace exactly.
  // Built with plain Image/View (overflow:hidden circular clip) rather than
  // react-native-svg: an SVG clipPath wrapping an <Image> href rendered
  // blank on a real Android release build even though it looked fine in
  // dev-client testing — clipPath-on-raster-image is a known flaky
  // combination on Android, so avoid it entirely rather than chase it.
  const halfDiagonal = Math.sqrt((width / 2) ** 2 + (height / 2) ** 2);
  const revealDiameter = (progress / 100) * halfDiagonal * 2;
  const revealLeft = width / 2 - revealDiameter / 2;
  const revealTop = height / 2 - revealDiameter / 2;
  // A completed ring's reveal circle fully covers the card, making the
  // dimmed base layer entirely invisible underneath it — so skip decoding
  // it at all rather than paying for two full image copies (up to 8 rings
  // × 2 images add up against Android's native image-decoder memory pool,
  // which this app has genuinely run into — see PurchaseScreen's zoom view).
  const fullyRevealed = ring.status === 'active';

  return (
    <Pressable onPress={onPress} style={{ width, height, overflow: 'hidden' }}>
      {!fullyRevealed && (
        <>
          {/* Unbuilt layer: dimmed + darkened stand-in for "desaturated". */}
          <Image source={art} style={{ width, height, opacity: 0.3 }} resizeMode="cover" />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: 0.35 }]} />
        </>
      )}
      {/* Built layer: full color, revealed by a growing circular window
          (or the whole card, once fully revealed). */}
      {fullyRevealed ? (
        <Image source={art} style={{ width, height }} resizeMode="cover" />
      ) : (
        revealDiameter > 0 && (
          <View
            style={{
              position: 'absolute',
              left: revealLeft,
              top: revealTop,
              width: revealDiameter,
              height: revealDiameter,
              borderRadius: revealDiameter / 2,
              overflow: 'hidden',
            }}
          >
            <Image
              source={art}
              style={{ position: 'absolute', left: -revealLeft, top: -revealTop, width, height }}
              resizeMode="cover"
            />
          </View>
        )
      )}
      <View style={styles.thumbLabel}>
        <Text style={styles.thumbLabelText}>
          Slot {ring.slotIndex} — {ring.name}
        </Text>
        {ring.status === 'under-construction' && (
          <Text style={styles.thumbLabelSubtext}>{Math.round(progress)}% built</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  spindleColumn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  spindleLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: '#2a3444',
  },
  slotRow: {
    alignItems: 'center',
    marginBottom: 14,
  },
  spindleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ea8de',
    marginBottom: 4,
  },
  emptySlot: {
    borderWidth: 1,
    borderColor: '#2a3444',
    borderStyle: 'dashed',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySlotText: {
    color: '#5a6478',
    fontSize: 14,
  },
  emptySlotSubtext: {
    color: '#3d4658',
    fontSize: 12,
    marginTop: 4,
  },
  thumbLabel: {
    position: 'absolute',
    left: 8,
    bottom: 8,
  },
  thumbLabelText: {
    color: '#e8f4ff',
    fontSize: 13,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 4,
  },
  thumbLabelSubtext: {
    color: '#cfe8ff',
    fontSize: 11,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 4,
  },
});
