function QuizResults({ correct, skipped, total, onNewQuiz }) {
    const incorrect = total - correct - skipped;
    const correctPct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const incorrectPct = total > 0 ? Math.round((incorrect / total) * 100) : 0;
    const skippedPct = total > 0 ? Math.round((skipped / total) * 100) : 0;

    return (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 p-6 bg-gradient-to-b from-purple-50 to-white">
            <div className="text-2xl font-extrabold text-purple-900">Quiz voltooid! 🎉</div>
            <div className="text-sm text-gray-600">
                Je had <span className="font-semibold text-green-700">{correct}</span> van de{" "}
                <span className="font-semibold">{total}</span> vragen goed.
            </div>

            {/* Score balk */}
            <div className="w-full max-w-sm">
                <div className="flex rounded-full overflow-hidden h-7 shadow-inner border border-gray-200">
                    {correct > 0 && (
                        <div
                            className="bg-green-500 flex items-center justify-center text-white text-xs font-bold transition-all duration-500"
                            style={{ width: `${correctPct}%` }}
                        >
                            {correctPct}%
                        </div>
                    )}
                    {incorrect > 0 && (
                        <div
                            className="bg-red-400 flex items-center justify-center text-white text-xs font-bold transition-all duration-500"
                            style={{ width: `${incorrectPct}%` }}
                        >
                            {incorrectPct}%
                        </div>
                    )}
                    {skipped > 0 && (
                        <div
                            className="bg-gray-300 flex items-center justify-center text-gray-600 text-xs font-bold transition-all duration-500"
                            style={{ width: `${skippedPct}%` }}
                        >
                            {skippedPct}%
                        </div>
                    )}
                </div>

                {/* Legenda */}
                <div className="flex justify-between mt-3 text-sm">
                    <div className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-green-500" />
                        <span className="text-gray-700">{correct} goed</span>
                    </div>
                    {incorrect > 0 && (
                        <div className="flex items-center gap-1.5">
                            <div className="w-3 h-3 rounded-full bg-red-400" />
                            <span className="text-gray-700">{incorrect} fout</span>
                        </div>
                    )}
                    {skipped > 0 && (
                        <div className="flex items-center gap-1.5">
                            <div className="w-3 h-3 rounded-full bg-gray-300" />
                            <span className="text-gray-700">{skipped} overgeslagen</span>
                        </div>
                    )}
                </div>
            </div>

            <button
                onClick={onNewQuiz}
                className="mt-2 px-6 py-2 bg-amber-600 text-white rounded-lg shadow-md hover:brightness-95 font-semibold"
            >
                Nieuwe quiz
            </button>
        </div>
    );
}