const QUEST_STEP_MIN = 5;
const QUEST_STEP_MAX = 15;

function clampQuestSteps(n) {
    const x = Math.round(Number(n));
    if (!Number.isFinite(x)) return QUEST_STEP_MIN;
    return Math.max(QUEST_STEP_MIN, Math.min(QUEST_STEP_MAX, x));
}

function StepRangeSlider({ low, high, onLowChange, onHighChange }) {
    const lowRef = React.useRef(null);
    const highRef = React.useRef(null);
    const [lifted, setLifted] = React.useState(null);

    const equal = low === high;

    React.useEffect(() => {
        if (!lifted) return;
        const clear = () => setLifted(null);
        document.addEventListener("pointerup", clear);
        document.addEventListener("pointercancel", clear);
        return () => {
            document.removeEventListener("pointerup", clear);
            document.removeEventListener("pointercancel", clear);
        };
    }, [lifted]);

    let zLow = 20;
    let zHigh = 21;
    if (lifted === "low") {
        zLow = 42;
        zHigh = 18;
    } else if (lifted === "high") {
        zHigh = 42;
        zLow = 18;
    } else if (equal) {
        if (low === QUEST_STEP_MAX) {
            zLow = 36;
            zHigh = 35;
        } else if (low === QUEST_STEP_MIN) {
            zLow = 35;
            zHigh = 36;
        } else {
            zLow = 34;
            zHigh = 33;
        }
    }

    const span = QUEST_STEP_MAX - QUEST_STEP_MIN;
    const pct = (v) => ((v - QUEST_STEP_MIN) / span) * 100;
    const leftPct = pct(low);
    const widthPct = Math.max(0, pct(high) - pct(low));

    return (
        <div className="select-none">
            <div className="relative h-9 mx-0.5">
                <div className="pointer-events-none absolute left-0 right-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-gray-200" />
                <div
                    className="pointer-events-none absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-amber-400 transition-[left,width] duration-75"
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                />
                <input
                    ref={lowRef}
                    type="range"
                    min={QUEST_STEP_MIN}
                    max={QUEST_STEP_MAX}
                    step={1}
                    value={low}
                    aria-label="Minimum aantal vragen"
                    onPointerDown={() => setLifted("low")}
                    onFocus={() => setLifted("low")}
                    onBlur={(e) => {
                        if (e.relatedTarget !== highRef.current) setLifted(null);
                    }}
                    onChange={(e) => onLowChange(clampQuestSteps(e.target.value))}
                    className="dual-range-input absolute inset-x-0 top-1/2 w-full -translate-y-1/2 h-7 bg-transparent appearance-none"
                    style={{ zIndex: zLow }}
                />
                <input
                    ref={highRef}
                    type="range"
                    min={QUEST_STEP_MIN}
                    max={QUEST_STEP_MAX}
                    step={1}
                    value={high}
                    aria-label="Maximum aantal vragen"
                    onPointerDown={() => setLifted("high")}
                    onFocus={() => setLifted("high")}
                    onBlur={(e) => {
                        if (e.relatedTarget !== lowRef.current) setLifted(null);
                    }}
                    onChange={(e) => onHighChange(clampQuestSteps(e.target.value))}
                    className="dual-range-input absolute inset-x-0 top-1/2 w-full -translate-y-1/2 h-7 bg-transparent appearance-none"
                    style={{ zIndex: zHigh }}
                />
            </div>
            <div className="flex justify-between text-[11px] text-gray-500 mt-1 px-0.5">
                <span>{QUEST_STEP_MIN}</span>
                <span>{QUEST_STEP_MAX}</span>
            </div>
        </div>
    );
}