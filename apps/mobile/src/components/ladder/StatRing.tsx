import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { BADGE_CODES } from '@/lib/badgeCodes';
import type { StatKey } from '@/lib/profileStats';
import { statWaveOpacity } from '@/lib/ui/statWaveSpec';

const SIZE = 88;
const C = SIZE / 2;
const R = 38;
const ROUND = 2 * Math.PI * R;
const DAYS = 7;
/** The streak ring leaves 60 degrees open at the bottom for the flame. */
const OPEN = 60;

/** 2026-12-04, after the four different stat rings of the Ladder profile on Mobbin: each stat has its own ring in the gym colour.
 * Weeks in a row: a fading gradient arc with a flame. Days a week: seven arcs, one per day, the goal filled. Badges: a circle filled with a wave up to the share earned. */
export function StatRing({ kind, value }: { kind: StatKey; value: number }) {
  const accent = useAccent();
  return (
    <View style={styles.box}>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        {kind === 'streak' ? <GradientArc /> : kind === 'goal' ? <DayArcs filled={value} /> : <Wave share={value / BADGE_CODES.length} />}
      </Svg>
      <Text variant="stat-numeral">{value}</Text>
      {kind === 'streak' ? (
        <View style={styles.flame}>
          <Icon name="flame" size="sm" weight="fill" tint={accent.fill} />
        </View>
      ) : null}
    </View>
  );
}

function GradientArc() {
  const accent = useAccent();
  const arc = (ROUND * (360 - OPEN)) / 360;
  const turn = `rotate(${90 + OPEN / 2} ${C} ${C})`;
  return (
    <>
      <Defs>
        <LinearGradient id="statArc" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={accent.fill} stopOpacity="0.25" />
          <Stop offset="1" stopColor={accent.fill} stopOpacity="1" />
        </LinearGradient>
      </Defs>
      <Circle cx={C} cy={C} r={R - 8} fill={accent.fill} fillOpacity={0.1} />
      <G transform={turn}>
        <Circle cx={C} cy={C} r={R} stroke="url(#statArc)" strokeWidth={7} strokeLinecap="round" strokeDasharray={`${arc} ${ROUND}`} fill="none" />
      </G>
    </>
  );
}

function DayArcs({ filled }: { filled: number }) {
  const accent = useAccent();
  const { colors } = useTheme();
  const slot = ROUND / DAYS;
  // Round caps reach past each dash by half the stroke on both ends.
  const dash = slot - 13;
  return (
    <>
      {Array.from({ length: DAYS }, (_, day) => (
        <G key={day} transform={`rotate(${-90 + (day * 360) / DAYS + 9} ${C} ${C})`}>
          <Circle cx={C} cy={C} r={R} stroke={day < filled ? accent.fill : colors.border} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${dash} ${ROUND}`} fill="none" />
        </G>
      ))}
    </>
  );
}

function Wave({ share }: { share: number }) {
  const accent = useAccent();
  const { colors } = useTheme();
  // Fainter only for a gym colour that would swallow the numeral.
  const opacity = statWaveOpacity(accent.fill, colors.background, colors.textPrimary);
  const inner = R - 4;
  // The surface sits between a quarter and three quarters up, so the wave always shows.
  const level = C + inner - 2 * inner * Math.min(0.75, Math.max(0.25, share * 0.75));
  const water = (lift: number, swing: number) =>
    `M0 ${level + lift} C ${SIZE * 0.25} ${level + lift - swing}, ${SIZE * 0.45} ${level + lift + swing}, ${SIZE * 0.65} ${level + lift} S ${SIZE * 0.9} ${level + lift - swing}, ${SIZE} ${level + lift} V ${SIZE} H 0 Z`;
  return (
    <>
      <Defs>
        <ClipPath id="statWaveClip">
          <Circle cx={C} cy={C} r={inner} />
        </ClipPath>
      </Defs>
      <Circle cx={C} cy={C} r={R + 2} stroke={accent.fill} strokeOpacity={0.45} strokeWidth={2} fill="none" />
      <G clipPath="url(#statWaveClip)">
        <Path d={water(-5, 9)} fill={accent.fill} fillOpacity={opacity.back} />
        <Path d={water(3, -8)} fill={accent.fill} fillOpacity={opacity.front} />
      </G>
    </>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  flame: { position: 'absolute', bottom: -4 },
});
