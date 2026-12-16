import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  loadPreferences,
  savePreferences,
  type AppPreferences,
  type ImageQualityMode,
  type UnitSystem,
} from '../utils/preferences';

interface PreferencesContextValue {
  preferences: AppPreferences;
  setUnitSystem: (unitSystem: UnitSystem) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setSoundVolume: (volume: number) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setImageQualityMode: (mode: ImageQualityMode) => void;
  setSaveOriginalPhotosToGallery: (enabled: boolean) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<AppPreferences>(() =>
    loadPreferences()
  );
  const prefsRef = useRef<AppPreferences>(preferences);

  const updatePreferences = useCallback(
    (updater: (prev: AppPreferences) => AppPreferences) => {
      const next = updater(prefsRef.current);
      prefsRef.current = next;
      savePreferences(next);
      setPreferences(next);
    },
    []
  );

  const setUnitSystem = useCallback(
    (unitSystem: UnitSystem) => {
      updatePreferences((prev) => ({ ...prev, unitSystem }));
    },
    [updatePreferences]
  );

  const setSoundEnabled = useCallback(
    (soundEnabled: boolean) => {
      updatePreferences((prev) => ({ ...prev, soundEnabled }));
    },
    [updatePreferences]
  );

  const setSoundVolume = useCallback(
    (volume: number) => {
      const clamped = Number.isFinite(volume)
        ? Math.max(0, Math.min(100, Math.round(volume)))
        : 80;
      updatePreferences((prev) => ({ ...prev, soundVolume: clamped }));
    },
    [updatePreferences]
  );

  const setHapticsEnabled = useCallback(
    (hapticsEnabled: boolean) => {
      updatePreferences((prev) => ({ ...prev, hapticsEnabled }));
    },
    [updatePreferences]
  );

  const setImageQualityMode = useCallback(
    (imageQualityMode: ImageQualityMode) => {
      updatePreferences((prev) => ({ ...prev, imageQualityMode }));
    },
    [updatePreferences]
  );

  const setSaveOriginalPhotosToGallery = useCallback(
    (saveOriginalPhotosToGallery: boolean) => {
      updatePreferences((prev) => ({ ...prev, saveOriginalPhotosToGallery }));
    },
    [updatePreferences]
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      setUnitSystem,
      setSoundEnabled,
      setSoundVolume,
      setHapticsEnabled,
      setImageQualityMode,
      setSaveOriginalPhotosToGallery,
    }),
    [
      preferences,
      setUnitSystem,
      setSoundEnabled,
      setSoundVolume,
      setHapticsEnabled,
      setImageQualityMode,
      setSaveOriginalPhotosToGallery,
    ]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences debe usarse dentro de PreferencesProvider');
  }
  return ctx;
}
