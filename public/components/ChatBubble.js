function ChatBubble({ type, text, footerText }) {
    const bubbleClass =
        (type === "user"
            ? "bg-blue-600 text-white"
            : "bg-green-200 text-gray-900") +
        " max-w-[80%] px-4 py-2 rounded-lg break-words chat-bubble " +
        (type === "user" ? "user" : "bot");

    return (
        <div
            className={
                "flex " + (type === "user" ? "justify-end" : "justify-start") + " my-2"
            }
        >
            {type === "user" ? (
                <div className={bubbleClass} role="listitem">
                    {text}
                </div>
            ) : (
                <div className={bubbleClass + " relative"} role="listitem">
                    <div dangerouslySetInnerHTML={{ __html: text }} />
                    {footerText ? (
                        <div className="absolute bottom-2 right-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-gray-700 shadow-sm border border-gray-300 whitespace-nowrap">
                            {footerText}
                        </div>
                    ) : null}
                </div>
            )}
        </div>
    );
}