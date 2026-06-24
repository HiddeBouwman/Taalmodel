function QuestPanel({
                        currentQuest,
                        currentStep,
                        stepIndex,
                        totalSteps,
                        totalTokens,
                        currentHintCount,
                        stepTransition,
                        onSkipStep,
                        onEndQuest,
                    }) {
    return (
        <div className="p-4 border-t-2 border-purple-200 bg-gradient-to-r from-purple-50 to-gray-50">
            <div className="flex items-start justify-between mb-3">
                <div>
                    <div className="font-bold text-xl text-purple-900">
                        {currentQuest.title}
                    </div>
                    <div className="text-sm text-gray-700 mt-1">
                        {currentQuest.summary}
                    </div>
                </div>
                <div className="text-right">
                    <div className="bg-gradient-to-r from-orange-500 to-yellow-500 text-white px-3 py-1 rounded-lg font-bold mb-2 shadow-md">
                        {totalTokens} tokens gebruikt
                    </div>
                    <button
                        onClick={onEndQuest}
                        className="mt-2 px-2 py-1 bg-red-100 text-red-700 rounded text-sm"
                    >
                        Beeindig spel
                    </button>
                </div>
            </div>

            <div
                className={`mt-3 transition-all duration-300 ${
                    stepTransition ? "opacity-50 scale-95" : "opacity-100 scale-100"
                }`}
            >
                {currentStep ? (
                    <div className="p-4 border-2 border-purple-300 bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg shadow-md">
                        <div className="flex items-center justify-between mb-2">
                            <div className="font-semibold text-lg text-purple-700">
                                Vraag {stepIndex + 1} van {totalSteps}
                            </div>
                            <div className="px-3 py-1 bg-purple-200 text-purple-800 rounded-full text-xs font-bold">
                                {(((stepIndex + 1) / totalSteps) * 100).toFixed(0)}%
                            </div>
                        </div>
                        <div className="h-1 bg-gray-200 rounded-full overflow-hidden mb-3">
                            <div
                                className="h-full bg-gradient-to-r from-orange-500 to-yellow-500 transition-all duration-300"
                                style={{ width: `${((stepIndex + 1) / totalSteps) * 100}%` }}
                            />
                        </div>
                        <div className="font-bold text-purple-900 mb-2">
                            {currentStep.clue ||
                                currentStep.riddle?.slice?.(0, 80) ||
                                "Vraag"}
                        </div>
                        <div className="text-sm text-gray-800 bg-white/50 p-2 rounded mb-3 border-l-4 border-purple-400">
                            {currentStep.riddle}
                        </div>
                        <div className="mt-3 flex gap-3 items-center flex-wrap">
                            <div className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded">
                                Type "hint" om een hint te krijgen ({currentHintCount}/3)
                            </div>
                            <div className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                                Geef antwoord onderaan
                            </div>
                            <div className="ml-auto">
                                <button
                                    onClick={onSkipStep}
                                    disabled={stepTransition}
                                    className="px-3 py-1 bg-orange-100 text-orange-700 rounded border border-orange-300 text-sm font-semibold hover:bg-orange-200 disabled:opacity-50"
                                >
                                    Sla over
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="p-4 text-sm text-gray-600 bg-gray-100 rounded">
                        Geen vragen beschikbaar.
                    </div>
                )}
            </div>

            <div className="mt-2 text-xs text-gray-500">
                {currentQuest.safetyNotes}
            </div>
        </div>
    );
}