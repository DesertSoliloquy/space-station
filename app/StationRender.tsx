import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Ring, RingType } from '../types';
import { MANDATORY_RING_SLOTS } from '../types';
import { RING_ART } from './ringArt';
import { colors, spacing, radius, shadow, font, RING_TYPE_FAMILY, RING_FAMILY_COLOR } from './theme';

const ALL_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8];
const MANDATORY_SLOTS = new Set(Object.values(MANDATORY_RING_SLOTS) as number[]);

// Station Command redesign — the mockup's 8 circles in a horizontal row.
// Fixed-size circles + flexWrap (rather than replicating the mockup's
// literal 8/4/2 CSS-grid breakpoints) reflow naturally at any width,
// achieving the same responsive collapse without hardcoding thresholds.
const SLOT_DIAMETER = 104;
const BORDER_WIDTH = 13;

interface StationRenderProps {
  rings: Ring[];
  selectedRingId: string | null;
  onTapEmptySlot: (slotIndex: number) => void;
  onTapRing: (ring: Ring) => void;
}

export default function StationRender({ rings, selectedRingId, onTapEmptySlot, onTapRing }: StationRenderProps) {
  return (
    <View style={styles.row}>
      {ALL_SLOTS.map((slot) => {
        const ring = rings.find((r) => r.slotIndex === slot);
        return (
          <View key={slot} style={styles.slotColumn}>
            {ring ? (
              <RingCircle ring={ring} selected={ring.id === selectedRingId} onPress={() => onTapRing(ring)} />
            ) : (
              <EmptyCircle slotIndex={slot} onPress={() => onTapEmptySlot(slot)} />
            )}
            <SlotLabel
              slotIndex={slot}
              name={ring ? ring.name : 'Open slot'}
              statusText={
                !ring
                  ? 'Tap to build'
                  : ring.status === 'active'
                    ? 'Active'
                    : `${Math.round(ring.constructionProgressPercent)}% built`
              }
              progressPercent={ring ? (ring.status === 'active' ? 100 : ring.constructionProgressPercent) : 0}
            />
          </View>
        );
      })}
    </View>
  );
}

function EmptyCircle({ slotIndex, onPress }: { slotIndex: number; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.circleBase, styles.circleEmpty]}
      accessibilityLabel={`Slot ${slotIndex}, empty — tap to build`}
    >
      <Text style={styles.plusGlyph}>+</Text>
    </Pressable>
  );
}

function RingCircle({ ring, selected, onPress }: { ring: Ring; selected: boolean; onPress: () => void }) {
  const art = RING_ART[ring.type as RingType].landscape;
  const progress = ring.status === 'active' ? 100 : ring.constructionProgressPercent;
  const family = RING_TYPE_FAMILY[ring.type as RingType];
  const borderColor = RING_FAMILY_COLOR[family];
  const building = ring.status !== 'active';

  // A circular reveal growing from center — unlike the previous rectangular
  // card version, a circular slot needs no corner-overshoot math: the
  // reveal exactly matches the outer boundary at 100%.
  const revealDiameter = (progress / 100) * SLOT_DIAMETER;
  const revealOffset = (SLOT_DIAMETER - revealDiameter) / 2;
  const fullyRevealed = ring.status === 'active';

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.circleBase,
        { borderColor, borderStyle: building ? 'dashed' : 'solid' },
        selected && shadow.emphasis,
      ]}
    >
      <View style={styles.circleClip}>
        {!fullyRevealed && (
          <>
            <Image source={art} style={[styles.circleImage, { opacity: 0.3 }]} resizeMode="cover" />
            <View style={[StyleSheet.absoluteFill, styles.dimOverlay]} />
          </>
        )}
        {fullyRevealed ? (
          <Image source={art} style={styles.circleImage} resizeMode="cover" />
        ) : (
          revealDiameter > 0 && (
            <View
              style={[
                styles.revealWindow,
                {
                  left: revealOffset,
                  top: revealOffset,
                  width: revealDiameter,
                  height: revealDiameter,
                  borderRadius: revealDiameter / 2,
                },
              ]}
            >
              <Image
                source={art}
                style={{ position: 'absolute', left: -revealOffset, top: -revealOffset, width: SLOT_DIAMETER, height: SLOT_DIAMETER }}
                resizeMode="cover"
              />
            </View>
          )
        )}
      </View>
    </Pressable>
  );
}

function SlotLabel({
  slotIndex,
  name,
  statusText,
  progressPercent,
}: {
  slotIndex: number;
  name: string;
  statusText: string;
  progressPercent: number;
}) {
  return (
    <View style={styles.labelBlock}>
      <Text style={styles.slotIndexText}>SLOT {slotIndex}</Text>
      <Text style={styles.slotNameText}>{name}</Text>
      <Text style={styles.slotStatusText}>{statusText}</Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing[3],
  },
  slotColumn: {
    width: SLOT_DIAMETER + spacing[2],
    alignItems: 'center',
    gap: spacing[2],
  },
  circleBase: {
    width: SLOT_DIAMETER,
    height: SLOT_DIAMETER,
    borderRadius: SLOT_DIAMETER / 2,
    borderWidth: BORDER_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  circleEmpty: {
    borderColor: colors.neutral[400],
    borderStyle: 'dashed',
  },
  plusGlyph: {
    color: colors.neutral[400],
    fontSize: 28,
    fontFamily: font.heading600,
  },
  // Inner clip — the outer Pressable already has BORDER_WIDTH, so the
  // clipped image area is the circle inside that border.
  circleClip: {
    width: SLOT_DIAMETER - BORDER_WIDTH * 2,
    height: SLOT_DIAMETER - BORDER_WIDTH * 2,
    borderRadius: (SLOT_DIAMETER - BORDER_WIDTH * 2) / 2,
    overflow: 'hidden',
  },
  circleImage: {
    width: SLOT_DIAMETER - BORDER_WIDTH * 2,
    height: SLOT_DIAMETER - BORDER_WIDTH * 2,
  },
  dimOverlay: {
    backgroundColor: '#000',
    opacity: 0.35,
  },
  revealWindow: {
    position: 'absolute',
    overflow: 'hidden',
  },
  labelBlock: {
    alignItems: 'center',
    minHeight: 56,
  },
  slotIndexText: {
    color: colors.neutral[500],
    fontSize: 11,
    letterSpacing: 0.6,
    fontFamily: font.body,
  },
  slotNameText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontFamily: font.bodySemiBold,
    textAlign: 'center',
    lineHeight: 16,
  },
  slotStatusText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: font.body,
  },
  progressTrack: {
    width: SLOT_DIAMETER,
    height: 4,
    marginTop: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.neutral[800],
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.accent[500],
  },
});
