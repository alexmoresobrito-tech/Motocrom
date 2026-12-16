import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, BookOpen, Camera, CloudUpload, LayoutGrid } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import type {
  CaptureRewardSummary,
  CatalogMoto,
  MotoCard,
  ProgressionState,
} from './types/moto';
import { ensureSupabaseClient, supabase } from './lib/supabase';
import {
  clearAllLocalAppData,
  clearLocalCardsCache,
  deleteCardFromStorage,
  loadAllCards,
  saveCardToStorage,
} from './utils/storage';
import {
  ACHIEVEMENTS,
  applyCaptureProgression,
  computeProgressionFromCards,
  getLevelInfo,
  initOrLoadProgression,
  loadProgression,
  mergeProgressionStates,
  saveProgression,
} from './utils/progression';
import {
  deleteCloudCard,
  deleteCloudUserData,
  fetchCloudCards,
  fetchOrInitCloudProfile,
  mapDbRowToMotoCard,
  saveCloudCard,
  syncCloudProfile,
  updateCloudRiderProfile,
} from './utils/cloudSync';
import {
  loadGuestProfile,
  normalizeBadgeId,
  sanitizeDisplayName,
  saveGuestProfile,
  type BikerBadgeId,
  type GarageBackupPayload,
  type RiderProfile,
} from './utils/preferences';
import { matchCardToCatalog } from './data/motoCatalog';
import { ScannerView } from './components/ScannerView';
import { GarageView } from './components/GarageView';
import { CatalogView } from './components/CatalogView';
import { AchievementsView } from './components/AchievementsView';
import { SettingsView } from './components/SettingsView';
import { PackOpeningModal } from './components/PackOpeningModal';
import { CardDetailModal } from './components/CardDetailModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { AuthScreen } from './components/AuthScreen';
import { ProfileButton } from './components/ProfileButton';

type ActiveTab = 'scanner' | 'garage' | 'catalog' | 'achievements' | 'settings';

const GUEST_MODE_KEY = 'motodex_guest_mode_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('scanner');
  const [previousTab, setPreviousTab] = useState<Exclude<ActiveTab, 'settings'>>('scanner');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    try {
      return localStorage.getItem(GUEST_MODE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [cards, setCards] = useState<MotoCard[]>([]);
  const [isLoadingGarage, setIsLoadingGarage] = useState(true);
  const [progression, setProgression] = useState<ProgressionState>(
    () => loadProgression() ?? { totalXp: 0, unlockedAchievements: {} }
  );
  const [riderProfile, setRiderProfile] = useState<RiderProfile>(() =>
    loadGuestProfile()
  );
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [localCardsToMigrate, setLocalCardsToMigrate] = useState<MotoCard[]>([]);
  const [isMigratingLocal, setIsMigratingLocal] = useState(false);

  const [captureModalData, setCaptureModalData] = useState<{
    card: MotoCard;
    rewardSummary: CaptureRewardSummary;
    catalogMatch: CatalogMoto | null;
  } | null>(null);
  const [selectedCardState, setSelectedCardState] = useState<{
    card: MotoCard;
    autoFlipOnOpen: boolean;
  } | null>(null);

  const authUserId = authUser?.id ?? null;
  const authUserRef = useRef<User | null>(authUser);
  authUserRef.current = authUser;

  const navigateTab = useCallback(
    (nextTab: ActiveTab) => {
      if (nextTab === 'settings') {
        if (activeTab !== 'settings') {
          setPreviousTab(activeTab);
        }
        setActiveTab('settings');
      } else {
        setPreviousTab(nextTab);
        setActiveTab(nextTab);
      }
    },
    [activeTab]
  );

  // Listen to Supabase Auth session and refresh stale tokens proactively
  useEffect(() => {
    let mounted = true;
    let unsubscribe: (() => void) | undefined;

    ensureSupabaseClient()
      .then(async (client) => {
        if (!mounted) return;
        if (!client) {
          setIsAuthChecking(false);
          return;
        }

        try {
          const { data } = await client.auth.getSession();
          let session = data.session;
          if (session) {
            const nowSec = Math.floor(Date.now() / 1000);
            if (!session.expires_at || session.expires_at - nowSec < 90) {
              const refreshed = await client.auth.refreshSession();
              if (refreshed.data.session) {
                session = refreshed.data.session;
              }
            }
          }
          if (mounted) {
            setAuthUser(session?.user ?? null);
            setIsAuthChecking(false);
          }
        } catch {
          if (mounted) {
            setIsAuthChecking(false);
          }
        }

        const { data: subscription } = client.auth.onAuthStateChange(
          (_event, session) => {
            if (!mounted) return;
            const nextUser = session?.user ?? null;
            setAuthUser(nextUser);
            if (nextUser) {
              setShowAuthModal(false);
            }
          }
        );
        unsubscribe = () => subscription.subscription.unsubscribe();
      })
      .catch(() => {
        if (mounted) {
          setIsAuthChecking(false);
        }
      });

    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, []);

  // Load cards & progression from Supabase (cloud) or IndexedDB/localStorage (guest)
  const loadAccountData = useCallback(async (user: User) => {
    setIsLoadingGarage(true);
    setCloudSyncError(null);
    try {
      const [cardsResult, profileResult] = await Promise.allSettled([
        fetchCloudCards(user.id),
        fetchOrInitCloudProfile(
          user.id,
          user.email,
          user.user_metadata?.full_name as string | undefined,
          user.user_metadata?.biker_badge,
          user.user_metadata
        ),
      ]);

      const profileSnapshot =
        profileResult.status === 'fulfilled'
          ? profileResult.value
          : {
              progression: { totalXp: 0, unlockedAchievements: {} },
              riderProfile: {
                displayName: sanitizeDisplayName(
                  (user.user_metadata?.full_name as string | undefined) ?? ''
                ),
                badgeId: normalizeBadgeId(user.user_metadata?.biker_badge),
              },
              profileTableAvailable: false,
            };

      setRiderProfile(profileSnapshot.riderProfile);

      if (cardsResult.status === 'fulfilled') {
        const cloudCards = cardsResult.value;
        const fromCards = computeProgressionFromCards(cloudCards);
        const mergedProg = mergeProgressionStates(
          profileSnapshot.progression,
          fromCards
        );

        setCards(cloudCards);
        setProgression(mergedProg);

        if (cloudCards.length === 0) {
          const localGuestCards = await loadAllCards();
          setLocalCardsToMigrate(localGuestCards);
        } else {
          setLocalCardsToMigrate([]);
        }
      } else {
        // Fallback to locally cached cards if cloud cards table failed, and surface diagnostic error
        const localFallbackCards = await loadAllCards();
        const fromCards = computeProgressionFromCards(localFallbackCards);
        setCards(localFallbackCards);
        setProgression(
          mergeProgressionStates(profileSnapshot.progression, fromCards)
        );
        setLocalCardsToMigrate([]);

        const reason = cardsResult.reason;
        setCloudSyncError(
          reason instanceof Error
            ? reason.message
            : 'No se pudo sincronizar tu garaje en la nube.'
        );
      }
    } catch (err: unknown) {
      setCloudSyncError(
        err instanceof Error
          ? err.message
          : 'No se pudo sincronizar tu garaje en la nube.'
      );
    } finally {
      setIsLoadingGarage(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthChecking) return;

    if (authUserId && authUserRef.current) {
      void loadAccountData(authUserRef.current);
      return;
    }

    if (isGuest) {
      let active = true;
      setIsLoadingGarage(true);
      setLocalCardsToMigrate([]);
      setRiderProfile(loadGuestProfile());
      loadAllCards()
        .then((loaded) => {
          if (active) {
            setCards(loaded);
            setProgression(initOrLoadProgression(loaded));
            setIsLoadingGarage(false);
          }
        })
        .catch(() => {
          if (active) {
            setIsLoadingGarage(false);
          }
        });
      return () => {
        active = false;
      };
    }
  }, [authUserId, isGuest, isAuthChecking, loadAccountData]);

  // Real-time sync subscription for logged-in users across devices
  useEffect(() => {
    if (!supabase || !authUserId) return;
    const client = supabase;

    const channel = client
      .channel(`motodex-sync-${authUserId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${authUserId}`,
        },
        (payload) => {
          const next = payload.new as {
            total_xp?: number;
            unlocked_achievements?: ProgressionState['unlockedAchievements'];
            display_name?: string | null;
            avatar_badge?: string | null;
          } | null;
          if (next && typeof next.total_xp === 'number') {
            setProgression((prev) =>
              mergeProgressionStates(prev, {
                totalXp: Math.max(0, next.total_xp ?? 0),
                unlockedAchievements: next.unlocked_achievements ?? {},
              })
            );
          }
          if (next && (next.display_name !== undefined || next.avatar_badge !== undefined)) {
            setRiderProfile((prev) => ({
              displayName:
                next.display_name !== undefined
                  ? sanitizeDisplayName(next.display_name ?? '')
                  : prev.displayName,
              badgeId:
                next.avatar_badge !== undefined
                  ? normalizeBadgeId(next.avatar_badge)
                  : prev.badgeId,
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'cards',
          filter: `user_id=eq.${authUserId}`,
        },
        (payload) => {
          const inserted = mapDbRowToMotoCard(
            payload.new as Parameters<typeof mapDbRowToMotoCard>[0]
          );
          setCards((prev) => {
            if (prev.some((c) => c.id === inserted.id)) return prev;
            return [inserted, ...prev];
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'cards',
          filter: `user_id=eq.${authUserId}`,
        },
        (payload) => {
          const deletedId = (payload.old as { id?: string } | null)?.id;
          if (deletedId) {
            setCards((prev) => prev.filter((c) => c.id !== deletedId));
          }
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [authUserId]);

  const levelInfo = useMemo(
    () => getLevelInfo(progression.totalXp),
    [progression.totalXp]
  );

  const unlockedAchievementsCount = useMemo(
    () =>
      ACHIEVEMENTS.filter((a) => Boolean(progression.unlockedAchievements[a.id]))
        .length,
    [progression.unlockedAchievements]
  );

  const handleEnterGuest = () => {
    try {
      localStorage.setItem(GUEST_MODE_KEY, '1');
    } catch {
      // Ignore
    }
    setIsGuest(true);
    setShowAuthModal(false);
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    try {
      localStorage.removeItem(GUEST_MODE_KEY);
    } catch {
      // Ignore
    }
    setAuthUser(null);
    setIsGuest(false);
    setCards([]);
    setProgression({ totalXp: 0, unlockedAchievements: {} });
    setRiderProfile(loadGuestProfile());
    setLocalCardsToMigrate([]);
    setActiveTab('scanner');
  };

  const handleMigrateGuestToCloud = async () => {
    if (!authUser || localCardsToMigrate.length === 0 || isMigratingLocal) return;
    setIsMigratingLocal(true);
    setCloudSyncError(null);
    try {
      let runningCards = [...cards];
      let runningProg = { ...progression };
      const chronological = [...localCardsToMigrate].sort(
        (a, b) =>
          new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime()
      );

      for (const item of chronological) {
        const { updatedCard, updatedProgression } = applyCaptureProgression(
          runningProg,
          runningCards,
          item,
          false
        );
        await saveCloudCard(authUser.id, updatedCard);
        runningCards = [updatedCard, ...runningCards];
        runningProg = updatedProgression;
      }

      await syncCloudProfile(authUser.id, runningProg, authUser.email);
      setCards(runningCards);
      setProgression(runningProg);
      setLocalCardsToMigrate([]);
    } catch (err: unknown) {
      setCloudSyncError(
        err instanceof Error
          ? err.message
          : 'No se pudieron importar los cromos locales.'
      );
    } finally {
      setIsMigratingLocal(false);
    }
  };

  const handleSaveRiderProfile = async (
    displayName: string,
    badgeId: BikerBadgeId
  ) => {
    const cleanProfile: RiderProfile = {
      displayName: sanitizeDisplayName(displayName),
      badgeId: normalizeBadgeId(badgeId),
    };

    if (authUser) {
      const updated = await updateCloudRiderProfile(
        authUser.id,
        cleanProfile.displayName,
        cleanProfile.badgeId,
        authUser.email
      );
      setRiderProfile(updated);
    } else {
      saveGuestProfile(cleanProfile);
      setRiderProfile(cleanProfile);
    }
  };

  const handleSyncNow = async (): Promise<{ count: number }> => {
    if (!authUser) {
      throw new Error('Inicia sesión para sincronizar con la nube.');
    }
    setCloudSyncError(null);
    const [cloudCards, snapshot] = await Promise.all([
      fetchCloudCards(authUser.id),
      fetchOrInitCloudProfile(
        authUser.id,
        authUser.email,
        authUser.user_metadata?.full_name as string | undefined,
        authUser.user_metadata?.biker_badge,
        authUser.user_metadata
      ),
    ]);

    const cloudIds = new Set(cloudCards.map((c) => c.id));
    const missingInCloud = cards.filter((c) => !cloudIds.has(c.id));
    for (const card of missingInCloud) {
      await saveCloudCard(authUser.id, card);
    }

    const mergedCards = [...missingInCloud, ...cloudCards].sort(
      (a, b) =>
        new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime()
    );
    const fromCards = computeProgressionFromCards(mergedCards);
    const mergedProgression = mergeProgressionStates(
      mergeProgressionStates(progression, snapshot.progression),
      fromCards
    );

    await syncCloudProfile(authUser.id, mergedProgression, authUser.email);
    setCards(mergedCards);
    setProgression(mergedProgression);
    setRiderProfile(snapshot.riderProfile);
    return { count: mergedCards.length };
  };

  const handleRestoreBackup = async (
    backup: GarageBackupPayload
  ): Promise<{ importedCount: number }> => {
    const existingIds = new Set(cards.map((c) => c.id));
    const newCards = backup.cards.filter((c) => !existingIds.has(c.id));

    if (authUser) {
      for (const card of newCards) {
        await saveCloudCard(authUser.id, card);
      }
    } else {
      for (const card of newCards) {
        await saveCardToStorage(card);
      }
    }

    const mergedCards = [...newCards, ...cards].sort(
      (a, b) =>
        new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime()
    );

    const mergedProgression: ProgressionState = {
      totalXp: Math.max(progression.totalXp, backup.progression.totalXp),
      unlockedAchievements: {
        ...backup.progression.unlockedAchievements,
        ...progression.unlockedAchievements,
      },
    };

    if (authUser) {
      await syncCloudProfile(authUser.id, mergedProgression, authUser.email);
    } else {
      saveProgression(mergedProgression);
    }

    setCards(mergedCards);
    setProgression(mergedProgression);
    return { importedCount: newCards.length };
  };

  const handleClearLocalCache = async () => {
    await clearLocalCardsCache();
    setLocalCardsToMigrate([]);
    if (authUser) {
      await loadAccountData(authUser);
    } else {
      setCards([]);
      setProgression({ totalXp: 0, unlockedAchievements: {} });
    }
  };

  const handleDeleteAccount = async () => {
    if (authUser && supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      let authDeleted = false;

      if (accessToken) {
        try {
          const res = await fetch('/api/delete-account', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          });
          if (res.ok) {
            const payload = (await res.json()) as { authDeleted?: boolean };
            authDeleted = Boolean(payload.authDeleted);
          }
        } catch {
          // Fall back to RLS-protected client cleanup
        }
      }

      if (!authDeleted) {
        await deleteCloudUserData(authUser.id);
      }

      await supabase.auth.signOut();
    }

    await clearAllLocalAppData();
    setAuthUser(null);
    setIsGuest(false);
    setCards([]);
    setProgression({ totalXp: 0, unlockedAchievements: {} });
    setRiderProfile({ displayName: '', badgeId: 'helmet' });
    setLocalCardsToMigrate([]);
    setActiveTab('scanner');
  };

  const handleCardCaptured = async (rawCard: MotoCard) => {
    const isCloud = Boolean(authUser);
    const { updatedCard, updatedProgression, rewardSummary } =
      applyCaptureProgression(progression, cards, rawCard, !isCloud);
    const catalogMatch = matchCardToCatalog(updatedCard);

    setCards((prev) => [updatedCard, ...prev]);
    setProgression(updatedProgression);
    setCaptureModalData({
      card: updatedCard,
      rewardSummary,
      catalogMatch,
    });

    if (authUser) {
      const [cardRes, profileRes] = await Promise.allSettled([
        saveCloudCard(authUser.id, updatedCard),
        syncCloudProfile(authUser.id, updatedProgression, authUser.email),
      ]);
      if (cardRes.status === 'rejected') {
        await saveCardToStorage(updatedCard);
        saveProgression(updatedProgression);
        setCloudSyncError(
          cardRes.reason instanceof Error
            ? `${cardRes.reason.message} Guardada localmente como respaldo.`
            : 'No se pudo guardar la captura en la nube; guardada localmente.'
        );
      } else if (profileRes.status === 'rejected') {
        saveProgression(updatedProgression);
      }
    } else {
      await saveCardToStorage(updatedCard);
    }
  };

  const handleDeleteCard = async (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
    setSelectedCardState(null);

    if (authUser) {
      try {
        await deleteCloudCard(authUser.id, id);
      } catch (err: unknown) {
        setCloudSyncError(
          err instanceof Error
            ? err.message
            : 'No se pudo eliminar la carta de la nube.'
        );
      }
    } else {
      await deleteCardFromStorage(id);
    }
  };

  if (isAuthChecking) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#09090D] bg-asphalt-grid text-white gap-3">
        <img src="/icons/icon.svg" alt="MotoCromo" className="w-12 h-12 rounded-xl" />
        <p className="font-display font-semibold text-sm text-white/70">
          Cargando MotoCromo...
        </p>
      </div>
    );
  }

  // Show clean initial Auth screen if not signed in and not in Guest mode
  if (!authUser && !isGuest) {
    return <AuthScreen onEnterGuest={handleEnterGuest} />;
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#09090D] bg-asphalt-grid text-[#F4F4F6]">
      {/* Top Bar: Clean 3-zone structure */}
      <header className="border-b border-white/[0.08] bg-[#09090D]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => navigateTab('scanner')}
            className="font-display font-extrabold text-xl tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1E42] rounded-lg"
          >
            <span
              className="w-2.5 h-6 rounded-full bg-gradient-to-b from-[#FF1E42] to-[#9333EA]"
              aria-hidden="true"
            />
            <span>MotoCromo</span>
          </button>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Navegación principal"
          >
            <button
              type="button"
              onClick={() => navigateTab('scanner')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'scanner'
                  ? 'text-white border-b-2 border-[#FF1E42]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Escáner
            </button>
            <button
              type="button"
              onClick={() => navigateTab('garage')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'garage'
                  ? 'text-white border-b-2 border-[#A855F7]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Mi Garaje
            </button>
            <button
              type="button"
              onClick={() => navigateTab('catalog')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'catalog'
                  ? 'text-white border-b-2 border-[#FF1E42]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Catálogo
            </button>
            <button
              type="button"
              onClick={() => navigateTab('achievements')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'achievements'
                  ? 'text-white border-b-2 border-[#A855F7]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Logros
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <ProfileButton
              user={authUser}
              riderProfile={riderProfile}
              level={levelInfo.level}
              rank={levelInfo.rank}
              isSettingsActive={activeTab === 'settings'}
              onOpenSettings={() =>
                navigateTab(activeTab === 'settings' ? previousTab : 'settings')
              }
              onOpenAuthModal={() => setShowAuthModal(true)}
              onSignOut={() => void handleSignOut()}
            />
          </div>
        </div>
      </header>

      <OfflineBanner />

      {/* Cloud sync notice or local migration offer */}
      {cloudSyncError && (
        <div
          role="alert"
          className="max-w-6xl mx-auto w-full px-4 pt-3"
        >
          <div className="rounded-xl bg-[#FF1E42]/10 border border-[#FF1E42]/35 px-4 py-2.5 text-xs text-red-200 flex items-center justify-between gap-3">
            <span>{cloudSyncError}</span>
            <button
              type="button"
              onClick={() => setCloudSyncError(null)}
              className="text-white/70 hover:text-white font-semibold shrink-0"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {authUser && localCardsToMigrate.length > 0 && (
        <div className="max-w-6xl mx-auto w-full px-4 pt-3">
          <div className="rounded-2xl bg-purple-500/10 border border-purple-400/35 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-white/85">
              Tienes{' '}
              <strong className="font-mono text-purple-300">
                {localCardsToMigrate.length}
              </strong>{' '}
              {localCardsToMigrate.length === 1
                ? 'cromo guardado'
                : 'cromos guardados'}{' '}
              en este navegador. ¿Quieres importarlos a tu cuenta?
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLocalCardsToMigrate([])}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/10 text-xs font-medium text-white/75 hover:text-white"
              >
                Ahora no
              </button>
              <button
                type="button"
                disabled={isMigratingLocal}
                onClick={() => void handleMigrateGuestToCloud()}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>
                  {isMigratingLocal ? 'Importando...' : 'Importar a mi cuenta'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'scanner' && (
          <ScannerView
            levelInfo={levelInfo}
            totalCaptured={cards.length}
            recentCards={cards}
            onCardCaptured={(card) => void handleCardCaptured(card)}
            onOpenGarage={() => navigateTab('garage')}
            onSelectCard={(card) =>
              setSelectedCardState({ card, autoFlipOnOpen: false })
            }
          />
        )}

        {activeTab === 'garage' && (
          <GarageView
            levelInfo={levelInfo}
            cards={cards}
            isLoading={isLoadingGarage}
            onSelectCard={(card) =>
              setSelectedCardState({ card, autoFlipOnOpen: true })
            }
            onGoToScanner={() => navigateTab('scanner')}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogView
            cards={cards}
            onSelectCard={(card) =>
              setSelectedCardState({ card, autoFlipOnOpen: false })
            }
          />
        )}

        {activeTab === 'achievements' && (
          <AchievementsView
            cards={cards}
            progression={progression}
            levelInfo={levelInfo}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            user={authUser}
            riderProfile={riderProfile}
            levelInfo={levelInfo}
            cards={cards}
            progression={progression}
            localCardsCount={!authUser ? cards.length : localCardsToMigrate.length}
            onBack={() => navigateTab(previousTab)}
            onOpenAuthModal={() => setShowAuthModal(true)}
            onSaveRiderProfile={handleSaveRiderProfile}
            onSignOut={handleSignOut}
            onSyncNow={handleSyncNow}
            onRestoreBackup={handleRestoreBackup}
            onClearLocalCache={handleClearLocalCache}
            onDeleteAccount={handleDeleteAccount}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone: 4 destinations) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0B11]/92 backdrop-blur-lg border-t border-white/10 pb-safe"
        aria-label="Navegación inferior"
      >
        <div className="grid grid-cols-4 h-16">
          <button
            type="button"
            onClick={() => navigateTab('scanner')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'scanner'
                ? 'text-[#FF4D6A]'
                : 'text-white/55 hover:text-white'
            }`}
          >
            <Camera className="w-[21px] h-[21px]" />
            <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
              Escáner
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigateTab('garage')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'garage'
                ? 'text-purple-400'
                : 'text-white/55 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-[21px] h-[21px]" />
            <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
              Mi Garaje ({cards.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigateTab('catalog')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'catalog'
                ? 'text-[#FF4D6A]'
                : 'text-white/55 hover:text-white'
            }`}
          >
            <BookOpen className="w-[21px] h-[21px]" />
            <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
              Catálogo
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigateTab('achievements')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'achievements'
                ? 'text-amber-300'
                : 'text-white/55 hover:text-white'
            }`}
          >
            <Award className="w-[21px] h-[21px]" />
            <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
              Logros ({unlockedAchievementsCount}/{ACHIEVEMENTS.length})
            </span>
          </button>
        </div>
      </nav>

      {/* Pack Opening Modal */}
      {captureModalData && (
        <PackOpeningModal
          card={captureModalData.card}
          rewardSummary={captureModalData.rewardSummary}
          catalogMatch={captureModalData.catalogMatch}
          onGoToGarage={() => {
            setCaptureModalData(null);
            navigateTab('garage');
          }}
          onScanAnother={() => {
            setCaptureModalData(null);
            navigateTab('scanner');
          }}
          onClose={() => setCaptureModalData(null)}
        />
      )}

      {/* Detail Flip Modal */}
      {selectedCardState && (
        <CardDetailModal
          card={selectedCardState.card}
          autoFlipOnOpen={selectedCardState.autoFlipOnOpen}
          onDelete={(id) => void handleDeleteCard(id)}
          onClose={() => setSelectedCardState(null)}
        />
      )}

      {/* Optional Login Modal opened from Guest Mode */}
      {showAuthModal && (
        <AuthScreen
          isModal
          onEnterGuest={() => setShowAuthModal(false)}
          onAuthSuccess={() => setShowAuthModal(false)}
          onCloseModal={() => setShowAuthModal(false)}
        />
      )}
    </div>
  );
}
