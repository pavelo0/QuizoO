import type { SessionsRange } from '@/entities/session';
import type { ModuleSessionActivity } from '@/entities/module';
import { useI18n } from '@/shared/i18n/useI18n';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildAccuracyPoints,
  buildActivityPoints,
  hasAccuracy,
  hasActivity,
  type AccuracyPoint,
  type ActivityPoint,
} from '../lib/statisticsSeries';

const MOTION_MS = 700;
const BAR_RADIUS = 6;

const tick = { fill: 'var(--text-secondary)', fontSize: 12 };

const grid = {
  vertical: false as const,
  stroke: 'var(--border-default)',
  strokeOpacity: 0.65,
};

const tooltipShell = {
  background: 'transparent',
  border: 'none',
  outline: 'none',
  boxShadow: 'none',
  padding: 0,
};

const hoverColumn = {
  fill: 'color-mix(in srgb, var(--text-primary) 6%, transparent)',
};

type BarShapeProps = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  payload?: { quizzes?: number };
};

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(media.matches);
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function useSeriesColors() {
  const [dark, setDark] = useState(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setDark(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return {
    cards: dark ? 'var(--accent-yellow)' : 'var(--secondary-accent)',
    quizzes: 'var(--primary-accent)',
  };
}

function motionProps(animate: boolean) {
  return {
    isAnimationActive: animate,
    animationBegin: 0,
    animationDuration: MOTION_MS,
    animationEasing: 'ease-out' as const,
  };
}

function RoundedTopBar(props: BarShapeProps) {
  const height = props.height ?? 0;
  if (height <= 0) return null;
  return <Rectangle {...props} radius={[BAR_RADIUS, BAR_RADIUS, 0, 0]} />;
}

function CardsBar(props: BarShapeProps) {
  const height = props.height ?? 0;
  if (height <= 0) return null;
  const quizzes = props.payload?.quizzes ?? 0;
  const radius = quizzes > 0 ? [0, 0, 0, 0] : [BAR_RADIUS, BAR_RADIUS, 0, 0];
  return (
    <Rectangle {...props} radius={radius as [number, number, number, number]} />
  );
}

function ChartFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-(--border-default) bg-(--bg-color) p-5">
      <h2 className="text-xl font-semibold text-(--text-primary)">{title}</h2>
      <p className="mt-1 mb-4 text-sm text-(--text-secondary)">{subtitle}</p>
      {children}
    </section>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="grid h-56 place-items-center rounded-2xl border border-dashed border-(--border-default) text-sm text-(--text-secondary)">
      {label}
    </div>
  );
}

function Swatch({ color }: { color: string }) {
  return (
    <span
      className="size-3 shrink-0 rounded-[4px]"
      style={{ backgroundColor: color }}
    />
  );
}

function SeriesLegend({ cards, quizzes }: { cards: string; quizzes: string }) {
  const { t } = useI18n();
  return (
    <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-(--text-primary)">
      <li className="inline-flex items-center gap-2">
        <Swatch color={cards} />
        {t('statistics.flashcards')}
      </li>
      <li className="inline-flex items-center gap-2">
        <Swatch color={quizzes} />
        {t('statistics.quiz')}
      </li>
    </ul>
  );
}

function Tip({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-(--border-default) bg-(--surface-color) px-3 py-2 text-sm text-(--text-primary) shadow-[0_8px_20px_color-mix(in_srgb,var(--text-primary)_12%,transparent)]">
      {children}
    </div>
  );
}

function ActivityTooltip({
  active,
  payload,
  label,
  cardsColor,
  quizzesColor,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string; value?: number }>;
  label?: string;
  cardsColor: string;
  quizzesColor: string;
}) {
  const { t } = useI18n();
  if (!active || !payload?.length) return null;
  const cards = payload.find((entry) => entry.dataKey === 'cards')?.value ?? 0;
  const quizzes =
    payload.find((entry) => entry.dataKey === 'quizzes')?.value ?? 0;
  return (
    <Tip>
      <p className="font-semibold">{label}</p>
      <p className="mt-1.5 flex items-center gap-2 text-(--text-secondary)">
        <Swatch color={cardsColor} />
        <span>
          {t('statistics.flashcards')}: {cards}
        </span>
      </p>
      <p className="mt-1 flex items-center gap-2 text-(--text-secondary)">
        <Swatch color={quizzesColor} />
        <span>
          {t('statistics.quiz')}: {quizzes}
        </span>
      </p>
      <p className="mt-1.5 text-(--text-primary)">
        {t('statistics.axisAttempts')}: {cards + quizzes}
      </p>
    </Tip>
  );
}

function ScoreTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value?: number | null }>;
  label?: string;
}) {
  const { t } = useI18n();
  const score = payload?.[0]?.value;
  if (!active || score == null) return null;
  return (
    <Tip>
      <p className="font-semibold">{label}</p>
      <p className="mt-1 text-(--text-secondary)">
        {t('statistics.axisPercent')}: {score}%
      </p>
    </Tip>
  );
}

export function StatisticsCharts({
  sessions,
  range,
  cardAttempts,
  quizAttempts,
}: {
  sessions: ModuleSessionActivity[];
  range: SessionsRange;
  cardAttempts: number;
  quizAttempts: number;
}) {
  const { locale, t } = useI18n();
  const reducedMotion = usePrefersReducedMotion();
  const colors = useSeriesColors();
  const activity = buildActivityPoints(sessions, range, locale);
  const accuracy = buildAccuracyPoints(sessions, range, locale);
  const animate = !reducedMotion;

  return (
    <div className="mb-6 grid gap-4">
      <ChartFrame
        title={t('statistics.activityTitle')}
        subtitle={
          range === '7d'
            ? t('statistics.activityDay')
            : t('statistics.activityWeek')
        }
      >
        <p className="mb-2 text-xs font-medium text-(--text-secondary)">
          {t('statistics.axisAttempts')}
        </p>
        {hasActivity(activity) ? (
          <>
            <SeriesLegend cards={colors.cards} quizzes={colors.quizzes} />
            <ActivityPlot
              key={range}
              points={activity}
              animate={animate}
              cardsColor={colors.cards}
              quizzesColor={colors.quizzes}
            />
          </>
        ) : (
          <EmptyChart label={t('statistics.emptyActivity')} />
        )}
      </ChartFrame>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartFrame
          title={t('statistics.accuracyTitle')}
          subtitle={t('statistics.accuracyHint')}
        >
          <p className="mb-2 text-xs font-medium text-(--text-secondary)">
            {t('statistics.axisPercent')}
          </p>
          {hasAccuracy(accuracy) ? (
            <AccuracyPlot
              key={range}
              points={accuracy}
              animate={animate}
              quizzesColor={colors.quizzes}
            />
          ) : (
            <EmptyChart label={t('statistics.emptyAccuracy')} />
          )}
        </ChartFrame>

        <ChartFrame
          title={t('statistics.mixTitle')}
          subtitle={t('statistics.mixHint')}
        >
          <p className="mb-2 text-xs font-medium text-(--text-secondary)">
            {t('statistics.axisAttempts')}
          </p>
          {cardAttempts + quizAttempts > 0 ? (
            <MixPlot
              key={range}
              cards={cardAttempts}
              quizzes={quizAttempts}
              cardsLabel={t('statistics.flashcards')}
              quizzesLabel={t('statistics.quiz')}
              cardsColor={colors.cards}
              quizzesColor={colors.quizzes}
              animate={animate}
            />
          ) : (
            <EmptyChart label={t('statistics.emptyActivity')} />
          )}
        </ChartFrame>
      </div>
    </div>
  );
}

function ActivityPlot({
  points,
  animate,
  cardsColor,
  quizzesColor,
}: {
  points: ActivityPoint[];
  animate: boolean;
  cardsColor: string;
  quizzesColor: string;
}) {
  const motion = motionProps(animate);
  return (
    <div
      className="stats-chart h-64 w-full"
      data-stats-chart="activity"
      role="img"
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 720, height: 256 }}
      >
        <BarChart
          data={points}
          barCategoryGap="28%"
          margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
        >
          <CartesianGrid {...grid} />
          <XAxis
            dataKey="label"
            tick={tick}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            interval={0}
          />
          <YAxis
            allowDecimals={false}
            width={32}
            tick={tick}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={
              <ActivityTooltip
                cardsColor={cardsColor}
                quizzesColor={quizzesColor}
              />
            }
            cursor={hoverColumn}
            wrapperStyle={tooltipShell}
          />
          <Bar
            dataKey="cards"
            stackId="attempts"
            fill={cardsColor}
            maxBarSize={36}
            shape={CardsBar}
            {...motion}
          />
          <Bar
            dataKey="quizzes"
            stackId="attempts"
            fill={quizzesColor}
            maxBarSize={36}
            shape={RoundedTopBar}
            {...motion}
          />
        </BarChart>
      </ResponsiveContainer>
      <ul className="sr-only">
        {points.map((point) => (
          <li key={point.key}>
            {point.label}: {point.cards + point.quizzes}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AccuracyPlot({
  points,
  animate,
  quizzesColor,
}: {
  points: AccuracyPoint[];
  animate: boolean;
  quizzesColor: string;
}) {
  return (
    <div
      className="stats-chart h-56 w-full"
      data-stats-chart="accuracy"
      role="img"
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 480, height: 224 }}
      >
        <BarChart
          data={points}
          barCategoryGap="28%"
          margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
        >
          <CartesianGrid {...grid} />
          <XAxis
            dataKey="label"
            tick={tick}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            interval={0}
          />
          <YAxis
            domain={[0, 100]}
            width={40}
            tick={tick}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => `${value}%`}
          />
          <Tooltip
            content={<ScoreTooltip />}
            cursor={hoverColumn}
            wrapperStyle={tooltipShell}
          />
          <Bar
            dataKey="score"
            fill={quizzesColor}
            maxBarSize={36}
            shape={RoundedTopBar}
            {...motionProps(animate)}
          />
        </BarChart>
      </ResponsiveContainer>
      <ul className="sr-only">
        {points.map((point) => (
          <li key={point.key}>
            {point.label}: {point.score == null ? '—' : `${point.score}%`}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MixPlot({
  cards,
  quizzes,
  cardsLabel,
  quizzesLabel,
  cardsColor,
  quizzesColor,
  animate,
}: {
  cards: number;
  quizzes: number;
  cardsLabel: string;
  quizzesLabel: string;
  cardsColor: string;
  quizzesColor: string;
  animate: boolean;
}) {
  const { t } = useI18n();
  const data = [
    { name: cardsLabel, attempts: cards, fill: cardsColor },
    { name: quizzesLabel, attempts: quizzes, fill: quizzesColor },
  ];
  return (
    <div className="stats-chart h-56 w-full" data-stats-chart="mix" role="img">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 480, height: 224 }}
      >
        <BarChart
          data={data}
          layout="vertical"
          barCategoryGap="32%"
          margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
        >
          <CartesianGrid
            horizontal={false}
            stroke="var(--border-default)"
            strokeOpacity={0.65}
          />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={tick}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={96}
            tick={tick}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={hoverColumn}
            wrapperStyle={tooltipShell}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0]?.payload as {
                name?: string;
                attempts?: number;
                fill?: string;
              };
              return (
                <Tip>
                  <p className="flex items-center gap-2 font-semibold">
                    <Swatch color={row.fill ?? quizzesColor} />
                    {row.name}
                  </p>
                  <p className="mt-1 text-(--text-secondary)">
                    {t('statistics.axisAttempts')}: {row.attempts}
                  </p>
                </Tip>
              );
            }}
          />
          <Bar
            dataKey="attempts"
            maxBarSize={28}
            radius={[0, BAR_RADIUS, BAR_RADIUS, 0]}
            {...motionProps(animate)}
          >
            {data.map((row) => (
              <Cell key={row.name} fill={row.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
