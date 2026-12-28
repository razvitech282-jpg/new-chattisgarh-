interface PauseModalProps {
  money: number;
  regionName: string;
  dayCount: number;
  onResume: () => void;
  onReset: () => void;
  onTitle: () => void;
}

export function PauseModal({ money, regionName, dayCount, onResume, onReset, onTitle }: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18130e]/75 p-4">
      <div className="w-full max-w-sm rounded-lg border-2 border-[#d4aa63] bg-[#231b14] p-6 text-center text-[#f7ebd4] shadow-2xl">
        <h2 className="font-serif text-2xl font-black tracking-wide text-[#f4c66a]">PAUSED</h2>
        <p className="mt-1 text-xs text-[#cbb592]">{regionName}</p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded border border-[#5a452d] bg-[#2d231a] p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#b89f78]">Balance</div>
            <div className="tabular-nums text-lg font-black text-[#ffd26a]">
              ₹{money.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="rounded border border-[#5a452d] bg-[#2d231a] p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#b89f78]">Village Day</div>
            <div className="tabular-nums text-lg font-black text-[#f7ebd4]">{dayCount}</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="cursor-pointer rounded border border-[#f4cb7a] bg-[#b84c24] py-2.5 text-sm font-bold text-[#fff8eb] hover:bg-[#cc5629]"
          >
            Resume Village Life
          </button>
          <button
            type="button"
            onClick={onReset}
            className="cursor-pointer rounded border border-[#6e5534] bg-[#2e241b] py-2 text-xs font-bold text-[#e6d5b8] hover:bg-[#3f3124]"
          >
            Reset Progress
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="cursor-pointer rounded border border-[#523f27] bg-transparent py-2 text-xs font-semibold text-[#bba686] hover:text-[#f7ebd4]"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}
