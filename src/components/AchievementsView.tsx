import { Award, CheckCircle2, Lock } from 'lucide-react';
import type { MotoCard, ProgressionState } from '../types/moto';
import {
  ACHIEVEMENTS,
  getAchievementProgress,
  type LevelProgressInfo,
} from '../utils/progression';
import { LevelHeaderBar } from './LevelHeaderBar';

interface AchievementsViewProps {
  cards: MotoCard[];
  progression: ProgressionState;
  levelInfo: LevelProgressInfo;
}

export function AchievementsView({
  cards,
  progression,
  levelInfo,
}: AchievementsViewProps) {
  const unlockedCount = ACHIEVEMENTS.filter(
    (ach) => Boolean(progression.unlockedAchievements[ach.id])
  ).length;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pt-5 pb-28 lg:py-8">
      <LevelHeaderBar levelInfo={levelInfo} />

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-white/10">
        <div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight">
            Logros
          </h1>
          <p className="text-xs sm:text-sm text-white/65 mt-1">
            Completa hitos cazando motos en la calle para ganar +200 XP extra por cada medalla.
          </p>
        </div>
        <p className="font-mono text-sm font-bold text-purple-300 shrink-0">
          {unlockedCount} / {ACHIEVEMENTS.length} desbloqueados
        </p>
      </header>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {ACHIEVEMENTS.map((ach) => {
          const unlockedAt = progression.unlockedAchievements[ach.id];
          const isUnlocked = Boolean(unlockedAt);
          const progress = getAchievementProgress(ach.id, cards);
          const pct = Math.min(
            100,
            Math.round((progress.current / progress.target) * 100)
          );

          return (
            <article
              key={ach.id}
              className={`rounded-2xl p-5 border transition-colors ${
                isUnlocked
                  ? 'bg-[#151122] border-purple-400/40 shadow-[0_12px_30px_-12px_rgba(168,85,247,0.4)]'
                  : 'bg-[#111119]/90 border-white/[0.08]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                      isUnlocked
                        ? 'bg-gradient-to-br from-[#FF1E42] to-[#9333EA] text-white shadow-lg shadow-[#FF1E42]/20'
                        : 'bg-white/[0.05] text-white/35 border border-white/10'
                    }`}
                  >
                    {isUnlocked ? (
                      <Award className="w-6 h-6" />
                    ) : (
                      <Lock className="w-5 h-5" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-base text-white">
                      {ach.title}
                    </h2>
                    <p className="text-xs text-white/65 mt-1 leading-relaxed">
                      {ach.description}
                    </p>
                  </div>
                </div>

                <span
                  className={`font-mono text-xs font-bold shrink-0 ${
                    isUnlocked ? 'text-amber-300' : 'text-white/45'
                  }`}
                >
                  +{ach.xpBonus} XP
                </span>
              </div>

              {/* Progress / Unlocked Footer */}
              <div className="mt-4 pt-3 border-t border-white/[0.07]">
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  {isUnlocked ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completado</span>
                    </span>
                  ) : (
                    <span className="text-white/55">Progreso</span>
                  )}
                  <span className="font-mono text-white/75">
                    {progress.current} / {progress.target}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isUnlocked
                        ? 'bg-gradient-to-r from-[#FF1E42] to-[#A855F7]'
                        : 'bg-white/30'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
