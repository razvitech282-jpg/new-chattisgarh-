import {
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Flame,
  Fuel,
  Home,
  Package,
  Pause,
  Play,
  ShoppingBag,
  Sun,
  Truck,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
  CloudFog,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { HOUSE_TIERS, REGIONS, SHOP_ITEMS, VEHICLE_SPECS } from '../game/worldData';
import type {
  CameraMode,
  HudSnapshot,
  RegionId,
  SeasonMode,
  VehicleTypeId,
  WeatherMode,
} from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onBindMinimap: (canvas: HTMLCanvasElement | null) => void;
  onPause: () => void;
  onToggleMute: () => void;
  onCycleCamera: () => void;
  onSetCamera: (mode: CameraMode) => void;
  onSetWeather: (weather: WeatherMode) => void;
  onSetSeason: (season: SeasonMode) => void;
  onSetTime: (hour: number) => void;
  onTeleport: (regionId: RegionId) => void;
  onBuyItem: (itemId: string) => void;
  onUpgradeHouse: () => void;
  onSelectVehicle: (specId: VehicleTypeId) => void;
  onSellRice: () => void;
  onCloseDialogue: () => void;
  onToggleHeadlights: () => void;
  onHorn: () => void;
}

type DockTab = 'world' | 'vehicles' | 'shop' | 'homestead' | 'missions';

function formatClock(hourFloat: number): string {
  const h = Math.floor(((hourFloat % 24) + 24) % 24);
  const m = Math.floor((hourFloat % 1) * 60);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${suffix}`;
}

export function GameHud({
  hud,
  onBindMinimap,
  onPause,
  onToggleMute,
  onCycleCamera,
  onSetCamera,
  onSetWeather,
  onSetSeason,
  onSetTime,
  onTeleport,
  onBuyItem,
  onUpgradeHouse,
  onSelectVehicle,
  onSellRice,
  onCloseDialogue,
  onToggleHeadlights,
  onHorn,
}: GameHudProps) {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const [dockOpen, setDockOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DockTab>('world');

  useEffect(() => {
    onBindMinimap(minimapRef.current);
    return () => onBindMinimap(null);
  }, [onBindMinimap]);

  const activeMission = hud.missions.find((m) => !m.completed);
  const completedCount = hud.missions.filter((m) => m.completed).length;

  const vehicleList: VehicleTypeId[] = [
    'thar',
    'scorpio',
    'dzire',
    'ertiga',
    'royal_enfield',
    'splendor',
    'tractor',
    'bicycle',
    'bus',
    'truck',
  ];

  const nextHouse = HOUSE_TIERS.find((t) => t.tier === hud.houseTier + 1);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Mini-map & Region (Left) + Money, Vitals & Utility Buttons (Right) */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Mini-Map + Location/Time */}
        <div className="flex items-start gap-2.5">
          <div className="relative h-[108px] w-[108px] overflow-hidden rounded-full border-2 border-[#d4aa63] bg-[#263225] shadow-[0_6px_16px_rgba(0,0,0,0.5)]">
            <canvas ref={minimapRef} width={116} height={116} className="h-full w-full" aria-label="Village Minimap" />
            <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-bold text-[#f4d799]">
              N
            </span>
          </div>

          <div className="flex flex-col gap-1.5 pt-1">
            <div className="rounded border border-[#c99b52]/70 bg-[#231b14]/90 px-3 py-1.5 text-[#f7ebd4] shadow-md">
              <div className="text-xs font-bold tracking-wide text-[#f4c66a]">{hud.regionName}</div>
              <div className="text-[10px] text-[#d6c2a2]">
                {hud.regionLocalName} · Day {hud.dayCount} · {formatClock(hud.timeOfDay)}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#b7cfbe]">
                {hud.weather === 'monsoon' ? (
                  <CloudRain className="h-3 w-3 text-[#7dc4e4]" />
                ) : hud.weather === 'thunderstorm' ? (
                  <Zap className="h-3 w-3 text-[#f2c14e]" />
                ) : hud.weather === 'fog' ? (
                  <CloudFog className="h-3 w-3 text-[#d0d9d4]" />
                ) : (
                  <Sun className="h-3 w-3 text-[#f4c66a]" />
                )}
                <span>{hud.weather}</span>
                <span>·</span>
                <span>{hud.season}</span>
                {hud.festivalActive && (
                  <>
                    <span>·</span>
                    <Flame className="h-3 w-3 text-[#ff9f43]" />
                    <span className="text-[#ffcf70]">Madai Festival</span>
                  </>
                )}
              </div>
            </div>

            {/* Slim Single-Line Active Mission Tracker */}
            {activeMission && (
              <div className="rounded border border-[#c99b52]/55 bg-[#231b14]/88 px-2.5 py-1 text-[11px] text-[#f5ead4] shadow">
                <span className="font-bold text-[#f4c66a]">
                  [{completedCount}/{hud.missions.length}]
                </span>{' '}
                {activeMission.title}{' '}
                <span className="text-[#d6be96]">({activeMission.current}/{activeMission.targetCount})</span>
              </div>
            )}
          </div>
        </div>

        {/* Top-Right: Money, Health/Stamina & Utility Square Buttons */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <div className="rounded border border-[#d4aa63]/80 bg-[#231b14]/92 px-3 py-1.5 text-right shadow-md">
              <div className="text-[9px] font-bold uppercase tracking-widest text-[#d1b484]">Rupees</div>
              <div className="tabular-nums text-lg leading-none font-black text-[#ffd26a]">
                ₹{hud.money.toLocaleString('en-IN')}
              </div>
            </div>

            {/* Utility Square Icon Buttons */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCycleCamera();
                }}
                aria-label="Switch Camera Mode"
                title={`Camera: ${hud.cameraMode} (C)`}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-[#c99b52]/70 bg-[#231b14]/92 text-[#f6ebd4] hover:bg-[#3a2c1f]"
              >
                <Camera className="h-4 w-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
                title="Mute / Unmute (M)"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-[#c99b52]/70 bg-[#231b14]/92 text-[#f6ebd4] hover:bg-[#3a2c1f]"
              >
                {hud.muted ? <VolumeX className="h-4 w-4 text-[#e07a5f]" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                aria-label="Pause Game"
                title="Pause (Esc)"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-[#c99b52]/70 bg-[#231b14]/92 text-[#f6ebd4] hover:bg-[#3a2c1f]"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Compact Health & Stamina Bars */}
          <div className="flex w-44 flex-col gap-1 rounded border border-[#c99b52]/60 bg-[#231b14]/88 p-2 shadow">
            <div className="flex items-center justify-between text-[10px] font-bold text-[#f2d4c4]">
              <span>HP</span>
              <span className="tabular-nums">{hud.health}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-[#3b2f26]">
              <div
                className="h-full bg-[#c94a38] transition-all duration-150"
                style={{ width: `${hud.health}%` }}
              />
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[10px] font-bold text-[#d7ead3]">
              <span>{hud.swimming ? 'SWIM STAMINA' : 'STAMINA'}</span>
              <span className="tabular-nums">{hud.stamina}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-[#3b2f26]">
              <div
                className="h-full bg-[#6fa84f] transition-all duration-150"
                style={{ width: `${hud.stamina}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Transient Event Toast */}
      {hud.toast && (
        <div className="pointer-events-none fixed top-24 left-1/2 z-30 -translate-x-1/2 rounded border border-[#e3b868] bg-[#241b13]/95 px-4 py-2 text-center text-xs font-bold text-[#fbf1dd] shadow-lg sm:text-sm">
          {hud.toast}
        </div>
      )}

      {/* NPC Hindi / Chhattisgarhi Dialogue Card */}
      {hud.dialogue && (
        <div className="pointer-events-auto fixed bottom-24 left-1/2 z-30 w-[min(92vw,540px)] -translate-x-1/2 rounded-md border-2 border-[#d4aa63] bg-[#241a12]/96 p-4 text-[#f8eedb] shadow-[0_12px_32px_rgba(0,0,0,0.65)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-[#f4c66a]">{hud.dialogue.name}</div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[#bda683]">
                {hud.dialogue.role}
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseDialogue}
              aria-label="Close Dialogue"
              className="cursor-pointer rounded border border-[#8e6d3d] px-2 py-0.5 text-xs font-bold text-[#f5e1b8] hover:bg-[#3d2d1d]"
            >
              Close [Esc]
            </button>
          </div>
          <p className="mt-2.5 text-sm font-semibold leading-relaxed text-[#ffdf94]">{hud.dialogue.cg}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#ead9ba]">{hud.dialogue.hi}</p>
          <p className="mt-1.5 border-t border-[#5a462f] pt-1.5 text-xs italic text-[#cab796]">
            “{hud.dialogue.en}”
          </p>
        </div>
      )}

      {/* Bottom Area: Contextual Interact Prompt + Collapsible Bottom Dock + Vehicle Cluster */}
      <div className="flex flex-col items-center gap-2">
        {/* Contextual Interact Prompt */}
        {hud.interactPrompt && !hud.dialogue && (
          <div className="rounded border border-[#e3b868] bg-[#231b14]/94 px-3.5 py-1.5 text-xs font-bold text-[#fbf1dd] shadow-lg">
            <span className="mr-2 rounded bg-[#d4aa63] px-1.5 py-0.5 text-[#1f160f]">
              {hud.interactPrompt.key}
            </span>
            {hud.interactPrompt.label}
            {hud.interactPrompt.sublabel && (
              <span className="ml-2 font-normal text-[#cab693]">· {hud.interactPrompt.sublabel}</span>
            )}
          </div>
        )}

        {/* Vehicle Speedometer / Fuel / Gear / Damage (Bottom-Right when driving) */}
        {hud.activeVehicle && (
          <div className="pointer-events-auto fixed right-4 bottom-16 z-20 flex w-56 flex-col gap-1.5 rounded-md border-2 border-[#d4aa63] bg-[#1e1812]/94 p-3 text-[#f8eedb] shadow-xl">
            <div className="flex items-baseline justify-between">
              <span className="truncate text-[11px] font-bold text-[#f4c66a]">{hud.activeVehicle.name}</span>
              <span className="rounded bg-[#3b2f23] px-1.5 py-0.5 text-[10px] font-black text-[#ffd26a]">
                G {hud.activeVehicle.gear}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="tabular-nums text-3xl leading-none font-black text-[#fff6e5]">
                {hud.activeVehicle.speedKmh}
              </span>
              <span className="text-[10px] font-bold tracking-widest text-[#b9a684]">KM/H</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-[#d6c5a7]">
              <Fuel className="h-3 w-3 text-[#e09f3e]" />
              <div className="h-2 flex-1 overflow-hidden rounded-sm bg-[#3a3026]">
                <div
                  className="h-full bg-[#e09f3e]"
                  style={{
                    width: `${Math.min(100, (hud.activeVehicle.fuel / Math.max(1, hud.activeVehicle.fuelCapacity)) * 100)}%`,
                  }}
                />
              </div>
              <span className="tabular-nums">{hud.activeVehicle.fuel}L</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-[#d6c5a7]">
              <Wrench className="h-3 w-3 text-[#c95a38]" />
              <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-[#3a3026]">
                <div
                  className="h-full bg-[#c95a38]"
                  style={{ width: `${hud.activeVehicle.damage}%` }}
                />
              </div>
              <span className="tabular-nums">DMG {hud.activeVehicle.damage}%</span>
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px]">
              <button
                type="button"
                onClick={onHorn}
                className="flex-1 cursor-pointer rounded border border-[#7c6138] bg-[#2e241a] py-0.5 font-bold hover:bg-[#3f3122]"
              >
                Horn [H]
              </button>
              <button
                type="button"
                onClick={onToggleHeadlights}
                className="flex-1 cursor-pointer rounded border border-[#7c6138] bg-[#2e241a] py-0.5 font-bold hover:bg-[#3f3122]"
              >
                {hud.activeVehicle.headlightsOn ? 'Lights On' : 'Lights [L]'}
              </button>
            </div>
          </div>
        )}

        {/* Unified Collapsible Bottom Control Dock (Zero Mid-Screen Occlusion) */}
        <div className="pointer-events-auto flex flex-col items-center">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setDockOpen((o) => !o);
            }}
            aria-expanded={dockOpen}
            className="flex cursor-pointer items-center gap-1.5 rounded-t border border-b-0 border-[#c99b52]/80 bg-[#231b14]/94 px-4 py-1 text-[11px] font-bold tracking-wider text-[#f4d48e] uppercase hover:bg-[#36281c]"
          >
            {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            {dockOpen ? 'Hide Village Menu' : 'Village Menu · Locations · Vehicles · Shop'}
          </button>

          {dockOpen && (
            <div className="w-[min(96vw,880px)] rounded-b rounded-tr border border-[#c99b52]/80 bg-[#1e1711]/96 p-3 text-[#f7ebd4] shadow-[0_10px_28px_rgba(0,0,0,0.65)]">
              {/* Dock Tabs */}
              <div className="mb-2.5 flex flex-wrap gap-1.5 border-b border-[#4c3b27] pb-2">
                {(
                  [
                    ['world', 'World & Weather', Compass],
                    ['vehicles', 'Vehicles (10)', Truck],
                    ['shop', 'Haat & Chai Shop', ShoppingBag],
                    ['homestead', 'House & Inventory', Home],
                    ['missions', `Missions (${completedCount}/${hud.missions.length})`, Play],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`flex cursor-pointer items-center gap-1.5 rounded px-3 py-1 text-xs font-bold transition-colors ${
                      activeTab === id
                        ? 'bg-[#b84c24] text-[#fff6e5]'
                        : 'bg-[#2f251b] text-[#d6c2a2] hover:bg-[#3f3124]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              {activeTab === 'world' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[#cfa862]">
                      Quick Travel — Chhattisgarh Regions
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {REGIONS.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => onTeleport(r.id)}
                          className={`cursor-pointer rounded border px-2 py-1 text-[11px] font-semibold ${
                            hud.regionId === r.id
                              ? 'border-[#f4c66a] bg-[#4c3620] text-[#ffe19c]'
                              : 'border-[#5a452d] bg-[#2a2118] text-[#e2d2b6] hover:bg-[#3b2d1f]'
                          }`}
                        >
                          {r.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <div>
                      <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[#cfa862]">
                        Weather & Time
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(['clear', 'monsoon', 'thunderstorm', 'fog'] as WeatherMode[]).map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => onSetWeather(w)}
                            className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] capitalize ${
                              hud.weather === w
                                ? 'border-[#f4c66a] bg-[#4f6d7a] text-white'
                                : 'border-[#5a452d] bg-[#2a2118] text-[#e2d2b6]'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {([
                          [6.5, 'Dawn'],
                          [12.5, 'Noon'],
                          [17.6, 'Sunset'],
                          [20.5, 'Night'],
                        ] as const).map(([hr, lbl]) => (
                          <button
                            key={lbl}
                            type="button"
                            onClick={() => onSetTime(hr)}
                            className="cursor-pointer rounded border border-[#5a452d] bg-[#2a2118] px-2.5 py-0.5 text-[11px] text-[#f4d48e] hover:bg-[#3b2d1f]"
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#cfa862]">Camera:</span>
                      {(['third', 'first', 'driving', 'cinematic'] as CameraMode[]).map((cm) => (
                        <button
                          key={cm}
                          type="button"
                          onClick={() => onSetCamera(cm)}
                          className={`cursor-pointer rounded px-2 py-0.5 text-[11px] capitalize ${
                            hud.cameraMode === cm ? 'bg-[#b84c24] text-white' : 'bg-[#2a2118] text-[#d6c2a2]'
                          }`}
                        >
                          {cm}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#cfa862]">Season:</span>
                      {(['monsoon', 'winter', 'summer'] as SeasonMode[]).map((sm) => (
                        <button
                          key={sm}
                          type="button"
                          onClick={() => onSetSeason(sm)}
                          className={`cursor-pointer rounded px-2 py-0.5 text-[11px] capitalize ${
                            hud.season === sm ? 'bg-[#4f772d] text-white' : 'bg-[#2a2118] text-[#d6c2a2]'
                          }`}
                        >
                          {sm}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'vehicles' && (
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                  {vehicleList.map((vid) => {
                    const spec = VEHICLE_SPECS[vid];
                    const owned = hud.ownedVehicles.includes(vid);
                    return (
                      <button
                        key={vid}
                        type="button"
                        onClick={() => onSelectVehicle(vid)}
                        className="flex cursor-pointer flex-col items-start rounded border border-[#5a452d] bg-[#2a2118] p-2 text-left hover:border-[#f4c66a] hover:bg-[#3a2c1e]"
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="truncate text-[11px] font-bold text-[#f7ebd4]">{spec.name}</span>
                        </div>
                        <span className="text-[10px] text-[#bfa782] uppercase">{spec.category}</span>
                        <span
                          className={`mt-1 text-[10px] font-bold ${
                            owned ? 'text-[#87c765]' : 'text-[#ffd26a]'
                          }`}
                        >
                          {owned ? 'Drive Now' : `Buy ₹${spec.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'shop' && (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {SHOP_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onBuyItem(item.id)}
                      className="flex cursor-pointer flex-col items-start rounded border border-[#5a452d] bg-[#2a2118] p-2.5 text-left hover:border-[#f4c66a] hover:bg-[#3a2c1e]"
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xs font-bold text-[#f7ebd4]">{item.name}</span>
                        <span className="tabular-nums text-xs font-black text-[#ffd26a]">₹{item.price}</span>
                      </div>
                      <span className="text-[10px] text-[#e0b86b]">{item.localName}</span>
                      <span className="mt-1 text-[10px] text-[#cbb89a]">{item.description}</span>
                    </button>
                  ))}
                </div>
              )}

              {activeTab === 'homestead' && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Package className="h-4 w-4 text-[#f4c66a]" />
                    <span className="rounded bg-[#2e241a] px-2 py-1">Rice Sacks: {hud.inventory.riceSacks}</span>
                    <span className="rounded bg-[#2e241a] px-2 py-1">Seeds: {hud.inventory.seeds}</span>
                    <span className="rounded bg-[#2e241a] px-2 py-1">Fish Caught: {hud.inventory.fish}</span>
                    <span className="rounded bg-[#2e241a] px-2 py-1">Timber: {hud.inventory.timber}</span>
                    <button
                      type="button"
                      onClick={onSellRice}
                      className="cursor-pointer rounded bg-[#4f772d] px-3 py-1 font-bold text-white hover:bg-[#5e8f35]"
                    >
                      Sell Rice (₹320/sack)
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#e0c8a0]">
                      Homestead Tier {hud.houseTier}/3
                    </span>
                    {nextHouse && (
                      <button
                        type="button"
                        onClick={onUpgradeHouse}
                        className="cursor-pointer rounded border border-[#f4c66a] bg-[#b84c24] px-3 py-1 text-xs font-bold text-white hover:bg-[#cc5629]"
                      >
                        Upgrade to {nextHouse.name} (₹{nextHouse.cost})
                      </button>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'missions' && (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {hud.missions.map((m) => (
                    <div
                      key={m.id}
                      className={`flex items-center justify-between rounded border px-3 py-2 text-xs ${
                        m.completed
                          ? 'border-[#5c8d45] bg-[#24331d] text-[#c7e6b3]'
                          : 'border-[#5a452d] bg-[#2a2118] text-[#f5ead4]'
                      }`}
                    >
                      <div>
                        <div className="font-bold">{m.title}</div>
                        <div className="text-[10px] text-[#ccb58f]">{m.localHint}</div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="font-black text-[#ffd26a]">₹{m.reward}</div>
                        <div className="text-[10px]">
                          {m.completed ? 'Done' : `${m.current}/${m.targetCount}`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
