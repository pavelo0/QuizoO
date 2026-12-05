import { cn } from '@/shared/lib/utils';

type QMascotMood = 'happy' | 'sad';

type QMascotProps = {
  className?: string;
  /** Подпись для скринридеров. Декоративные сцены оставляют пустой. */
  label?: string;
  /** happy на лендинге и во входе, sad на 404. */
  mood?: QMascotMood;
};

const INK = '#24315C';
const HALO = '#FFFFFF';
const PAPER_FILL = '#F4EEFC';
const FOLD_FILL = '#F6CE61';

const PAPER =
  'M38 28c0-8 6-14 14-14h48l28 28v78c0 8-6 14-14 14H52c-8 0-14-6-14-14V28z';
const FOLD = 'M100 14v22c0 6 5 10 12 10h16';
const ARM_LEFT = 'M30 78c-8 2-12 10-8 16';
const ARM_RIGHT = 'M130 78c8 2 12 10 8 16';
const ARM_LEFT_SAD = 'M34 82c-6 14-2 26 8 28';
const ARM_RIGHT_SAD = 'M126 82c6 14 2 26-8 28';
const LEGS = 'M58 124c2 8 8 12 14 12h8c6 0 12-4 14-12';
const MOUTH_HAPPY = 'M68 84c4 4 12 4 16 0';
const MOUTH_SAD = 'M68 90c4-5 12-5 16 0';

/**
 * Статичный маскот Q: светлая карточка с тёмным контуром и светлым ободком,
 * чтобы силуэт читался и на светлой странице, и на тёмной карточке.
 */
export function QMascot({
  className,
  label = '',
  mood = 'happy',
}: QMascotProps) {
  const sad = mood === 'sad';
  const armLeft = sad ? ARM_LEFT_SAD : ARM_LEFT;
  const armRight = sad ? ARM_RIGHT_SAD : ARM_RIGHT;
  const eyeY = sad ? 74 : 68;
  const eyeR = sad ? 3 : 4;
  return (
    <svg
      viewBox="0 0 160 148"
      className={cn('h-auto w-36', className)}
      role={label ? 'img' : 'presentation'}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    >
      <ellipse cx="80" cy="138" rx="34" ry="5" fill={INK} opacity="0.16" />
      <ellipse cx="80" cy="138" rx="38" ry="6.5" fill={HALO} opacity="0.28" />
      <g fill="none" strokeLinecap="round">
        <path d={armLeft} stroke={HALO} strokeWidth="10" />
        <path d={armRight} stroke={HALO} strokeWidth="10" />
        <path d={LEGS} stroke={HALO} strokeWidth="10" />
        <path d={armLeft} stroke={INK} strokeWidth="4.5" />
        <path d={armRight} stroke={INK} strokeWidth="4.5" />
        <path d={LEGS} stroke={INK} strokeWidth="4.5" />
      </g>
      <path
        d={PAPER}
        fill="none"
        stroke={HALO}
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <path
        d={PAPER}
        fill={PAPER_FILL}
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d={FOLD}
        fill="none"
        stroke={HALO}
        strokeWidth="8"
        strokeLinejoin="round"
      />
      <path
        d={FOLD}
        fill={FOLD_FILL}
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="62" cy={eyeY} r={eyeR} fill={INK} />
      <circle cx="90" cy={eyeY} r={eyeR} fill={INK} />
      <path
        d={sad ? MOUTH_SAD : MOUTH_HAPPY}
        fill="none"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
