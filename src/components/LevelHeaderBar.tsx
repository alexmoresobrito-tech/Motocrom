import { Trophy } from 'lucide-react';
import type { LevelProgressInfo } from '../utils/progression';

interface LevelHeaderBarProps {
  levelInfo: LevelProgressInfo;
}

export function LevelHeaderBar({ levelInfo }: LevelHeaderBarProps) {
  return (
    <section
      aria-label="Progreso de coleccionista"
      className="w-full rounded-2xl bg-[#111119]/90 border border-white/[0.08] px-4 py-3.5 mb-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF1E42]/20 to-[#9333EA]/25 border border-white/10 flex items-center justify-center text-[#FF4D6A] shrink-0">
            <Trophy className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-white truncate">
              <span className="font-mono text-[#FF4D6A]">
                Nivel {levelInfo.level}
              </span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="truncate">{levelInfo.rank}</span>
            </div>
            <p className="text-[11px] text-white/55 font-mono">
              Faltan {levelInfo.xpRemaining.toLocaleString('es-ES')} XP para Nivel{' '}
              {levelInfo.level + 1}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono text-xs font-bold text-white">
            {levelInfo.xpIntoLevel.toLocaleString('es-ES')} /{' '}
            {levelInfo.xpRequiredForNext.toLocaleString('es-ES')} XP
          </p>
          <p className="font-mono text-[11px] text-white/50">
            Total {levelInfo.totalXp.toLocaleString('es-ES')} XP
          </p>
        </div>
      </div>

      {/* Progress Track */}
      <div
        className="mt-2.5 h-2 w-full rounded-full bg-white/[0.07] overflow-hidden"
        role="progressbar"
        aria-valuenow={levelInfo.xpIntoLevel}
        aria-valuemin={0}
        aria-valuemax={levelInfo.xpRequiredForNext}
        aria-label={`Progreso de nivel: ${levelInfo.progressPercent}%`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#FF1E42] via-[#D91B5C] to-[#A855F7] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ width: `${levelInfo.progressPercent}%` }}
        />
      </div>
    </section>
  );
}
