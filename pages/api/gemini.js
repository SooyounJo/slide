export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ 
      error: "Gemini API key not configured",
      message: "Please set GEMINI_API_KEY in .env.local"
    });
  }

  try {
    const { prompt: userPrompt, message } = req.body;
    const inputText = userPrompt || message;
    
    if (!inputText) {
      return res.status(400).json({ error: "Prompt or message is required" });
    }

    // 시스템 프롬프트 가져오기
    const { FURON_PERSONALITY } = require('../../utils/constant/prompt');
    const systemPrompt = FURON_PERSONALITY.getSystemPrompt();
    
    // 전체 프롬프트 구성
    const fullPrompt = `${systemPrompt}\n\nUser: ${inputText}`;

    // v1beta 엔드포인트로 직접 fetch 호출
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: fullPrompt }],
            },
          ],
        }),
      }
    );

    const data = await response.json();
    
    if (data.error) {
      console.error("Gemini API Error:", data.error);
      return res.status(500).json({ error: data.error.message });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response";
    return res.status(200).json({ text });
  } catch (error) {
    console.error("Gemini API Error:", error);
    return res.status(500).json({ error: `Gemini API Error: ${error.message}` });
  }
}
