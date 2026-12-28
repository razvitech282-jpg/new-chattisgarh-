import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { ChhattisgarhEngine } from './game/engine';
import type { HudSnapshot } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ChhattisgarhEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new ChhattisgarhEngine(el, (snapshot) => {
      setHud(snapshot);
    }, autostart);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleBindMinimap = useCallback((canvas: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(canvas);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#201c17]">
      {/* Isolated WebGL canvas container — React HUD re-renders never tear down Three.js */}
      <div
        ref={mountRef}
        data-testid="game-viewport"
        className="absolute inset-0 h-full w-full"
      />

      {hud?.screen === 'title' && (
        <TitleScreen onStart={() => engineRef.current?.startGame()} />
      )}

      {hud && (hud.screen === 'playing' || hud.screen === 'paused') && (
        <GameHud
          hud={hud}
          onBindMinimap={handleBindMinimap}
          onPause={() => engineRef.current?.setPaused(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onCycleCamera={() => engineRef.current?.cycleCameraMode()}
          onSetCamera={(m) => engineRef.current?.setCameraMode(m)}
          onSetWeather={(w) => engineRef.current?.setWeather(w)}
          onSetSeason={(s) => engineRef.current?.setSeason(s)}
          onSetTime={(hr) => engineRef.current?.setTimeOfDay(hr)}
          onTeleport={(id) => engineRef.current?.teleportToRegion(id)}
          onBuyItem={(id) => engineRef.current?.buyShopItem(id)}
          onUpgradeHouse={() => engineRef.current?.upgradeHouse()}
          onSelectVehicle={(id) => engineRef.current?.buyOrSummonVehicle(id)}
          onSellRice={() => engineRef.current?.sellAllRice()}
          onCloseDialogue={() => engineRef.current?.closeDialogue()}
          onToggleHeadlights={() => engineRef.current?.toggleHeadlights()}
          onHorn={() => engineRef.current?.soundHorn()}
        />
      )}

      {hud?.screen === 'paused' && (
        <PauseModal
          money={hud.money}
          regionName={hud.regionName}
          dayCount={hud.dayCount}
          onResume={() => engineRef.current?.setPaused(false)}
          onReset={() => engineRef.current?.resetProgress()}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}
    </main>
  );
}
