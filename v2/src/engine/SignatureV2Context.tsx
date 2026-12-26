import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { auditActiveTokens } from "./contrast";
import type { ContrastReport } from "./contrast";
import {
  DEFAULT_STATE,
  FLAVORS,
  getPreferredMotionMode,
  isValidHex,
  loadPersistedState,
  persistState,
  resolveTokens,
} from "./tokens";
import type {
  ColorTokenKey,
  DensityId,
  FlavorId,
  FontPairingId,
  MotionMode,
  MotionScale,
  RadiusId,
  SignatureV2State,
} from "./tokens";

interface SignatureV2ContextValue {
  state: SignatureV2State;
  resolvedTokens: Record<ColorTokenKey, string>;
  contrastReport: ContrastReport;
  overrideCount: number;
  setFlavor: (flavor: FlavorId) => void;
  setOverride: (key: ColorTokenKey, hex: string) => void;
  clearOverride: (key: ColorTokenKey) => void;
  resetOverrides: () => void;
  resetAll: () => void;
  setRadius: (radius: RadiusId) => void;
  setDensity: (density: DensityId) => void;
  setFont: (font: FontPairingId) => void;
  setMotionMode: (mode: MotionMode) => void;
  setMotionScale: (scale: MotionScale) => void;
}

const SignatureV2Context = createContext<SignatureV2ContextValue | null>(null);

function suppressTransitionsForFrame(): void {
  const root = document.documentElement;
  root.setAttribute("data-sig-switching", "true");
  // Force style flush so all color changes apply instantly without smear
  void root.offsetHeight;
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      root.removeAttribute("data-sig-switching");
    });
  });
}

export function SignatureV2Provider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SignatureV2State>(() => loadPersistedState());
  const managedKeysRef = useRef<Set<string>>(new Set());

  const resolvedTokens = useMemo(() => resolveTokens(state), [state]);
  const contrastReport = useMemo(() => auditActiveTokens(resolvedTokens), [resolvedTokens]);
  const overrideCount = useMemo(() => Object.keys(state.overrides).length, [state.overrides]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.sigFlavor = state.flavor;
    root.dataset.sigRadius = state.radius;
    root.dataset.sigDensity = state.density;
    root.dataset.sigFont = state.font;
    root.style.setProperty("--sig-motion-scale", String(state.motionScale));

    if (state.motionMode === "reduced") {
      root.setAttribute("data-sig-motion", "reduced");
    } else {
      root.setAttribute("data-sig-motion", "force");
    }

    // Clear previous inline token overrides that are no longer active
    for (const prevKey of managedKeysRef.current) {
      if (!Object.hasOwn(state.overrides, prevKey)) {
        root.style.removeProperty(prevKey);
        managedKeysRef.current.delete(prevKey);
      }
    }

    // Apply current valid inline overrides
    for (const [key, hex] of Object.entries(state.overrides)) {
      if (isValidHex(hex)) {
        root.style.setProperty(key, hex.toUpperCase());
        managedKeysRef.current.add(key);
      }
    }

    persistState(state);
  }, [state]);

  const setFlavor = useCallback((flavor: FlavorId) => {
    suppressTransitionsForFrame();
    setState((prev) => ({
      ...prev,
      flavor,
      // Reset overrides when switching flavors so every flavor displays cleanly
      overrides: {},
    }));
  }, []);

  const setOverride = useCallback((key: ColorTokenKey, hex: string) => {
    if (!isValidHex(hex)) return;
    setState((prev) => {
      const flavorDef = Object.hasOwn(FLAVORS, prev.flavor) ? FLAVORS[prev.flavor] : FLAVORS.mocha;
      const base = { ...flavorDef.core, ...flavorDef.chromatic };
      const upper = hex.toUpperCase();
      if (base[key].toUpperCase() === upper) {
        const nextOverrides = { ...prev.overrides };
        delete nextOverrides[key];
        return { ...prev, overrides: nextOverrides };
      }
      return { ...prev, overrides: { ...prev.overrides, [key]: upper } };
    });
  }, []);

  const clearOverride = useCallback((key: ColorTokenKey) => {
    setState((prev) => {
      const nextOverrides = { ...prev.overrides };
      delete nextOverrides[key];
      return { ...prev, overrides: nextOverrides };
    });
  }, []);

  const resetOverrides = useCallback(() => {
    setState((prev) => ({ ...prev, overrides: {} }));
  }, []);

  const resetAll = useCallback(() => {
    suppressTransitionsForFrame();
    setState({ ...DEFAULT_STATE, motionMode: getPreferredMotionMode() });
  }, []);

  const setRadius = useCallback((radius: RadiusId) => {
    setState((prev) => ({ ...prev, radius }));
  }, []);

  const setDensity = useCallback((density: DensityId) => {
    setState((prev) => ({ ...prev, density }));
  }, []);

  const setFont = useCallback((font: FontPairingId) => {
    setState((prev) => ({ ...prev, font }));
  }, []);

  const setMotionMode = useCallback((motionMode: MotionMode) => {
    setState((prev) => ({ ...prev, motionMode }));
  }, []);

  const setMotionScale = useCallback((motionScale: MotionScale) => {
    setState((prev) => ({ ...prev, motionScale }));
  }, []);

  const value = useMemo<SignatureV2ContextValue>(
    () => ({
      state,
      resolvedTokens,
      contrastReport,
      overrideCount,
      setFlavor,
      setOverride,
      clearOverride,
      resetOverrides,
      resetAll,
      setRadius,
      setDensity,
      setFont,
      setMotionMode,
      setMotionScale,
    }),
    [
      state,
      resolvedTokens,
      contrastReport,
      overrideCount,
      setFlavor,
      setOverride,
      clearOverride,
      resetOverrides,
      resetAll,
      setRadius,
      setDensity,
      setFont,
      setMotionMode,
      setMotionScale,
    ],
  );

  return (
    <SignatureV2Context.Provider value={value}>
      <MotionConfig reducedMotion={state.motionMode === "reduced" ? "always" : "never"}>
        {children}
      </MotionConfig>
    </SignatureV2Context.Provider>
  );
}

export function useSignatureV2(): SignatureV2ContextValue {
  const ctx = useContext(SignatureV2Context);
  if (!ctx) {
    throw new Error("useSignatureV2 must be used inside <SignatureV2Provider>");
  }
  return ctx;
}
