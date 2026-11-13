function MessageInput() {
  return (
    <form className="message-input" onSubmit={(event) => event.preventDefault()}>
      <input
        type="text"
        placeholder="Type a message..."
        disabled
        aria-label="Message input"
      />

      <button
        type="submit"
        disabled
        title="Message sending is not available yet"
      >
        Send
      </button>
    </form>
  )
}

export default MessageInput
