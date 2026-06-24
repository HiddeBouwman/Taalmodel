const { useState, useEffect, useRef } = React;

function normalizeTokens(value) {
  if (value == null) return null;
  if (typeof value === "number" || typeof value === "string") return value;
  if (typeof value === "object") {
    if (value.total_tokens != null) return value.total_tokens;
    if (value.totalTokens != null) return value.totalTokens;
    if (value.tokens != null) return normalizeTokens(value.tokens);
    if (value.value != null) return value.value;
    if (value.usage_metadata?.total_tokens != null) {
      return value.usage_metadata.total_tokens;
    }
  }
  return null;
}

function App() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const [currentQuest, setCurrentQuest] = useState(null);
  const [questLoading, setQuestLoading] = useState(false);
  const [revealedHints, setRevealedHints] = useState({});
  const [pendingQuestion, setPendingQuestion] = useState(null);
  const [pendingOpts, setPendingOpts] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [stepTransition, setStepTransition] = useState(false);
  const [totalTokens, setTotalTokens] = useState(0);

  // Score tracking
  const [correctCount, setCorrectCount] = useState(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [quizResults, setQuizResults] = useState(null); // { correct, skipped, total }

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, questLoading]);

  useEffect(() => {
    if (currentQuest) {
      setStepIndex(0);
      setRevealedHints({});
      setCorrectCount(0);
      setSkippedCount(0);
    }
    setStepTransition(false);
  }, [currentQuest]);

  const currentStep = currentQuest?.steps?.[stepIndex] ?? null;
  const totalSteps = currentQuest?.steps?.length ?? 0;
  const currentHintCount = currentStep
      ? revealedHints[currentStep.id ?? stepIndex] || 0
      : 0;

  const finishQuiz = (finalCorrect, finalSkipped) => {
    setQuizResults({ correct: finalCorrect, skipped: finalSkipped, total: totalSteps });
    setCurrentQuest(null);
    setRevealedHints({});
  };

  const completeStep = (currentCorrect) => {
    const next = stepIndex + 1;
    setStepTransition(true);
    setTimeout(() => {
      if (next >= totalSteps) {
        finishQuiz(currentCorrect, skippedCount);
      } else {
        setStepIndex(next);
        setRevealedHints({});
        setStepTransition(false);
        const nextStep = currentQuest?.steps?.[next];
        if (nextStep) {
          setTimeout(() => {
            setMessages((m) => [
              ...m,
              { type: "bot", text: `Volgende vraag: ${nextStep.riddle}` },
            ]);
          }, 400);
        }
      }
    }, 500);
  };

  const skipStep = () => {
    const next = stepIndex + 1;
    const newSkipped = skippedCount + 1;
    setSkippedCount(newSkipped);

    const answerText = currentStep?.answer
        ? `Het antwoord was: <strong>${DOMPurify.sanitize(currentStep.answer)}</strong>`
        : "Geen antwoord beschikbaar.";

    setStepTransition(true);
    setTimeout(() => {
      setMessages((m) => [
        ...m,
        { type: "bot", text: `Vraag ${stepIndex + 1} overgeslagen.` },
        { type: "bot", text: answerText },
      ]);
      if (next >= totalSteps) {
        finishQuiz(correctCount, newSkipped);
      } else {
        setStepIndex(next);
        setRevealedHints({});
        setStepTransition(false);
        const nextStep = currentQuest?.steps?.[next];
        if (nextStep) {
          setTimeout(() => {
            setMessages((m) => [
              ...m,
              { type: "bot", text: `Volgende vraag: ${nextStep.riddle}` },
            ]);
          }, 400);
        }
      }
    }, 500);
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    const text = input.trim();
    if (!text) return;

    if (pendingQuestion && pendingOpts) {
      setMessages((m) => [...m, { type: "user", text }]);
      setInput("");
      setPendingQuestion(null);
      const merged = { ...pendingOpts, clarification: text };
      setPendingOpts(null);
      await createQuest(merged);
      return;
    }

    if (currentStep && currentStep.hints) {
      const lowerText = text.toLowerCase().trim();
      if (lowerText === "hint" || lowerText.includes("hint")) {
        setMessages((m) => [...m, { type: "user", text: "hint" }]);
        setInput("");
        const hintIndex = revealedHints[currentStep.id ?? stepIndex] || 0;
        if (hintIndex < 3) {
          const hint = currentStep.hints[hintIndex];
          setRevealedHints((prev) => ({
            ...prev,
            [currentStep.id ?? stepIndex]: hintIndex + 1,
          }));
          setMessages((m) => [
            ...m,
            { type: "bot", text: `Hint ${hintIndex + 1}/3: ${hint}` },
          ]);
        } else {
          setMessages((m) => [
            ...m,
            {
              type: "bot",
              text: "Je hebt alle hints al gebruikt! Probeer nu het antwoord te geven of klik 'Sla over'.",
            },
          ]);
        }
        return;
      }
    }

    if (currentStep && currentStep.answer) {
      setMessages((m) => [...m, { type: "user", text }]);
      setInput("");
      const correctAnswer = String(currentStep.answer).trim().toLowerCase();
      const userAnswer = text.toLowerCase().trim();
      const isCorrect =
          userAnswer === correctAnswer ||
          correctAnswer.includes(userAnswer) ||
          userAnswer.includes(correctAnswer);

      if (isCorrect) {
        const newCorrect = correctCount + 1;
        setCorrectCount(newCorrect);
        setMessages((m) => [
          ...m,
          { type: "bot", text: "Correct! Goed gedaan!" },
        ]);
        setTimeout(() => completeStep(newCorrect), 500);
      } else {
        setMessages((m) => [
          ...m,
          {
            type: "bot",
            text: `Helaas, dat is niet juist. Probeer nog een keer of klik "Sla over".`,
          },
        ]);
      }
      return;
    }

    const botId =
        typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : String(Date.now()) + Math.random().toString(16).slice(2);

    setMessages((m) => [...m, { type: "user", text }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text }),
      });

      setMessages((m) => [
        ...m,
        { id: botId, type: "bot", text: "", raw: "", footerText: "" },
      ]);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let finished = false;

      const updateBotMessage = (updater) => {
        setMessages((prev) => {
          const copy = [...prev];
          let updated = false;
          for (let i = copy.length - 1; i >= 0; i--) {
            if (copy[i]?.id === botId) {
              copy[i] = updater(copy[i]);
              updated = true;
              break;
            }
          }
          if (!updated) {
            for (let i = copy.length - 1; i >= 0; i--) {
              if (copy[i]?.type === "bot") {
                copy[i] = updater(copy[i]);
                break;
              }
            }
          }
          return copy;
        });
      };

      while (!finished) {
        const { value, done } = await reader.read();
        if (value) {
          buf += decoder.decode(value, { stream: true });
          const parts = buf.split("\n\n");
          for (let i = 0; i < parts.length - 1; i++) {
            const raw = parts[i].trim();
            if (!raw.startsWith("data:")) continue;
            const payload = JSON.parse(raw.replace(/^data:\s*/, ""));
            if (payload.error) {
              updateBotMessage((message) => ({
                ...message,
                text: "Error: " + payload.error,
              }));
              finished = true;
              reader.cancel();
              break;
            }
            if (payload.done) {
              const tokenValue = normalizeTokens(payload.tokens);
              if (tokenValue != null) {
                updateBotMessage((message) => ({
                  ...message,
                  footerText: `${tokenValue}${payload.tokensEstimated ? " (est.)" : ""} tokens gebruikt`,
                }));
              }
              finished = true;
              break;
            }
            updateBotMessage((message) => {
              const nextRaw = (message.raw || "") + payload.text;
              return {
                ...message,
                raw: nextRaw,
                text: DOMPurify.sanitize(marked.parse(nextRaw)),
              };
            });
          }
          buf = parts[parts.length - 1];
        }
        if (done) break;
      }
    } catch (err) {
      setMessages((m) => [
        ...m,
        { type: "bot", text: "Error: " + err.message },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const createQuest = async (opts) => {
    setQuizResults(null);
    setQuestLoading(true);
    try {
      const res = await fetch("/api/quest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(opts),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (data.question) {
        setPendingQuestion(data.question);
        setPendingOpts(opts);
        setMessages((m) => [
          ...m,
          {
            type: "bot",
            text: data.question,
            footerText: "Vul antwoord in onderaan",
          },
        ]);
        setQuestLoading(false);
        return;
      }
      const quest = data.quest;
      const tokens = data.tokens ?? null;
      setCurrentQuest({ ...quest, tokens });
      setTotalTokens(tokens ?? 0);
      setRevealedHints({});
      await fetch("/api/reset-context", { method: "POST" });
      const msgs = [
        {
          type: "bot",
          text: `Quiz gemaakt: <strong>${quest.title}</strong>. Zie paneel hierboven voor details.`,
          footerText:
              tokens != null ? `Quiz ready | ${tokens} tokens gebruikt` : "Quiz ready",
        },
      ];
      if (quest.steps && quest.steps.length > 0) {
        msgs.push({
          type: "bot",
          text: `Vraag 1 van ${quest.steps.length}: ${quest.steps[0].riddle}`,
        });
      }
      setMessages((m) => [...m, ...msgs]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { type: "bot", text: "Error: " + err.message },
      ]);
    } finally {
      setQuestLoading(false);
    }
  };

  const showChatMain =
      questLoading ||
      Boolean(currentQuest) ||
      Boolean(pendingQuestion) ||
      messages.length > 0;

  return (
      <div className="min-h-screen flex flex-col p-2 sm:p-4 bg-gradient-to-br from-purple-100 via-blue-50 to-purple-50">
        <div className="max-w-2xl w-full mx-auto flex-1 flex flex-col bg-white rounded-xl shadow-lg overflow-hidden border border-purple-200">

          <header className="p-4 border-b-2 border-purple-200 flex items-center justify-between gap-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center text-2xl">
                🧠
              </div>
              <div>
                <h1 className="text-lg font-extrabold">SjoerdGPT Quest Master</h1>
                <div className="text-xs text-purple-100">
                  Antwoorden zijn niet altijd accuraat. Kan slop zijn.
                </div>
              </div>
            </div>
          </header>

          {loading ? (
              <div className="p-2 bg-white/90 flex items-center justify-center gap-2 border-b">
                <svg className="animate-spin h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                <div className="text-sm text-gray-700">Sjoerd denkt...</div>
              </div>
          ) : null}

          {/* Resultaten scherm na voltooide quiz */}
          {quizResults ? (
              <QuizResults
                  correct={quizResults.correct}
                  skipped={quizResults.skipped}
                  total={quizResults.total}
                  onNewQuiz={() => setQuizResults(null)}
              />
          ) : currentQuest ? (
              <QuestPanel
                  currentQuest={currentQuest}
                  currentStep={currentStep}
                  stepIndex={stepIndex}
                  totalSteps={totalSteps}
                  totalTokens={totalTokens}
                  currentHintCount={currentHintCount}
                  stepTransition={stepTransition}
                  onSkipStep={skipStep}
                  onEndQuest={() => {
                    setCurrentQuest(null);
                    setRevealedHints({});
                    setTotalTokens(0);
                    setMessages((m) => [...m, { type: "bot", text: "Quiz beëindigd." }]);
                  }}
              />
          ) : (
              <QuestForm onCreateQuest={createQuest} questLoading={questLoading} />
          )}

          {questLoading ? (
              <div
                  className="flex flex-col items-center justify-center gap-4 bg-gray-50 min-h-[300px] max-h-[300px] border-t border-b px-4"
                  aria-busy="true"
                  aria-label="Quiz wordt gemaakt"
              >
                <svg className="animate-spin h-14 w-14 text-amber-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                <div className="text-center text-base font-semibold text-gray-800">Quiz wordt gemaakt…</div>
                <div className="text-center text-sm text-gray-600 max-w-xs">Even geduld, je quiz wordt klaargezet.</div>
              </div>
          ) : showChatMain ? (
              <main
                  ref={listRef}
                  className="relative isolate p-4 overflow-y-auto bg-gray-50 min-h-[300px] max-h-[300px] border-t border-b"
                  role="log"
                  aria-live="polite"
              >
                {messages.map((m, i) => (
                    <ChatBubble key={i} type={m.type} text={m.text} footerText={m.footerText} />
                ))}
              </main>
          ) : null}

          {currentQuest || pendingQuestion ? (
              <form
                  onSubmit={handleSubmit}
                  className="p-4 border-t flex gap-2 items-center bg-blue-50"
              >
                <input
                    aria-label="Antwoord"
                    name="prompt"
                    className="flex-1 border rounded px-3 py-2 focus:outline-none focus:ring"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={
                      currentStep
                          ? `Antwoord op vraag ${stepIndex + 1}...`
                          : pendingQuestion
                              ? "Antwoord op de vraag..."
                              : "Stel een vraag..."
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) handleSubmit(e);
                    }}
                />
                <button
                    type="submit"
                    disabled={loading}
                    className={
                        "px-4 py-2 rounded " +
                        (loading ? "bg-gray-400 text-gray-700" : "bg-blue-600 text-white")
                    }
                >
                  {loading ? "Verwerken..." : "Verstuur"}
                </button>
              </form>
          ) : null}

        </div>
      </div>
  );
}

function Root() {
  return <App />;
}

ReactDOM.createRoot(document.getElementById("root")).render(<Root />);