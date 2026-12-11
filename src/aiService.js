export const getAIResponse = async (userMessage, language = 'en', conversationHistory = [], options = {}) => {
  try {
    const chatApiUrl = process.env.REACT_APP_CHAT_API_URL || '/api/chat';
    const response = await fetch(chatApiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userMessage,
        language: language,
        history: conversationHistory,
        fullHistory: Boolean(options.fullHistory),
        documents: options.documents || [],
        userId: 'guest-user'
      })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || `Request failed (${response.status})`);
    }

    const data = await response.json();
    return options.documents?.length ? data : data.text;

  } catch (error) {
    console.error('AI Error:', error);
    throw error;
  }
};
