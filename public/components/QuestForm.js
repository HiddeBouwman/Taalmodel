const QUEST_STEP_DEFAULT_LOW = 5;
const QUEST_STEP_DEFAULT_HIGH = 8;

function QuestForm({ onCreateQuest, questLoading }) {
    const [qLocation, setQLocation] = React.useState("");
    const [qDifficulty, setQDifficulty] = React.useState("medium");
    const [qTheme, setQTheme] = React.useState("feest");
    const [qStepsLow, setQStepsLow] = React.useState(QUEST_STEP_DEFAULT_LOW);
    const [qStepsHigh, setQStepsHigh] = React.useState(QUEST_STEP_DEFAULT_HIGH);

    return (
        <div className="flex-1 flex flex-col justify-center gap-3 min-h-[min(50vh,280px)] p-4 border-b bg-gradient-to-b from-amber-50 to-white rounded-b-lg transition-opacity duration-300">
            <div className="text-sm text-gray-700 text-center">Maak een Mini‑Quiz</div>

            <div>
                <div className="text-xs text-gray-500 mb-1">
                    Thema voor de vragen. Optioneel.
                </div>
                <input
                    className="border rounded px-2 py-1 w-full"
                    placeholder="Bijv. Amsterdam, voetbal, geschiedenis..."
                    value={qLocation}
                    onChange={(e) => setQLocation(e.target.value)}
                />
            </div>

            <div>
                <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                    <div className="text-xs text-gray-500 min-w-0 flex-1">
                        Aantal vragen. Zelfde waarde? Precies dat aantal. Uit elkaar?
                        Willekeurig binnen het bereik.
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setQStepsLow(QUEST_STEP_DEFAULT_LOW);
                            setQStepsHigh(QUEST_STEP_DEFAULT_HIGH);
                        }}
                        className="shrink-0 rounded border border-amber-300 bg-white px-2 py-1 text-xs font-medium text-amber-900 shadow-sm hover:bg-amber-50"
                    >
                        Reset bereik
                    </button>
                </div>
                <StepRangeSlider
                    low={qStepsLow}
                    high={qStepsHigh}
                    onLowChange={(v) => setQStepsLow(Math.min(v, qStepsHigh))}
                    onHighChange={(v) => setQStepsHigh(Math.max(v, qStepsLow))}
                />
                <div className="mt-2 rounded-lg border border-amber-200 bg-white/90 px-3 py-2 text-center text-sm text-gray-800 shadow-sm">
                    {qStepsLow === qStepsHigh ? (
                        <>
                            <span className="font-semibold text-amber-800">{qStepsLow}</span>
                            <span> vragen (geen spreiding).</span>
                        </>
                    ) : (
                        <>
                            <span className="text-gray-600">Minimaal </span>
                            <span className="font-semibold text-amber-800">{qStepsLow}</span>
                            <span className="text-gray-600"> en maximaal </span>
                            <span className="font-semibold text-amber-800">{qStepsHigh}</span>
                            <span className="text-gray-600"> vragen (grenzen meegerekend).</span>
                        </>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <div className="text-xs text-gray-500 mb-1">
                        Moeilijkheid. Vereist.
                    </div>
                    <select
                        className="border rounded px-2 py-1 w-full"
                        value={qDifficulty}
                        onChange={(e) => setQDifficulty(e.target.value)}
                    >
                        <option value="easy">Makkelijk</option>
                        <option value="medium">Gemiddeld</option>
                        <option value="hard">Ingewikkeld</option>
                        <option value="expert">Expert</option>
                        <option value="master">Meester</option>
                    </select>
                </div>
                <div>
                    <div className="text-xs text-gray-500 mb-1">Thema. Vereist.</div>
                    <select
                        className="border rounded px-2 py-1 w-full"
                        value={qTheme}
                        onChange={(e) => setQTheme(e.target.value)}
                    >
                        <option value="feest">Feest</option>
                        <option value="natuur">Natuur</option>
                        <option value="historie">Geschiedenis</option>
                        <option value="economie">Economie</option>
                    </select>
                </div>
            </div>

            <div className="flex justify-center items-center pt-2">
                <button
                    onClick={() =>
                        onCreateQuest({
                            location: qLocation,
                            difficulty: qDifficulty,
                            theme: qTheme,
                            stepCountMin: qStepsLow,
                            stepCountMax: qStepsHigh,
                        })
                    }
                    disabled={questLoading}
                    className="px-4 py-2 bg-amber-600 text-white rounded-lg shadow-md hover:brightness-95 disabled:opacity-70"
                >
                    {questLoading ? "Even bezig..." : "Maak Quiz"}
                </button>
            </div>
        </div>
    );
}