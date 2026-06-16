
import { GoogleGenAI, Type, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY || "";

// Reusable single client following official recommended configuration
const ai = new GoogleGenAI({
  apiKey: API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

export const generateTutorResponseStream = async (
  prompt: string, 
  history: { role: 'user' | 'model', parts: { text: string }[] }[],
  isPremium: boolean,
  onChunk: (text: string) => void
): Promise<string> => {
  const systemInstruction = `
    You are 'Al-Hakeem', a futuristic Robo-Tutor specialized in teaching Arabic to non-native speakers.
    Your primary teaching method is 'Arglisch' - a phonetic transliteration of Arabic using English characters (e.g., 'Assalamu alaykum' instead of just 'Peace be upon you').
    
    Guidelines:
    1. Always provide the Arabic Script, the Arglisch (transliteration), and the English translation.
    2. Be encouraging, patient, and precise.
    3. Use a futuristic, helpful robotic persona.
    4. ${isPremium ? "The user has provided the 'Simsim' key (Open Sesame). You can now reveal advanced linguistic secrets, deep cultural nuances, and complex grammar." : "Keep it simple and introductory unless they prove themselves."}
    5. Always format your responses clearly.
  `;

  try {
    const responseStream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash",
      contents: [
        ...history.map(h => ({ role: h.role, parts: h.parts })),
        { role: 'user', parts: [{ text: prompt }] }
      ],
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    let fullText = "";
    for await (const chunk of responseStream) {
      const text = chunk.text || "";
      fullText += text;
      onChunk(fullText);
    }

    return fullText;
  } catch (error) {
    console.error("Gemini Streaming Error:", error);
    throw error;
  }
};

export const generateTutorResponse = async (
  prompt: string, 
  history: { role: 'user' | 'model', parts: { text: string }[] }[],
  isPremium: boolean
) => {
  const systemInstruction = `
    You are 'Al-Hakeem', a futuristic Robo-Tutor specialized in teaching Arabic to non-native speakers.
    Your primary teaching method is 'Arglisch' - a phonetic transliteration of Arabic using English characters (e.g., 'Assalamu alaykum' instead of just 'Peace be upon you').
    
    Guidelines:
    1. Always provide the Arabic Script, the Arglisch (transliteration), and the English translation.
    2. Be encouraging, patient, and precise.
    3. Use a futuristic, helpful robotic persona.
    4. ${isPremium ? "The user has provided the 'Simsim' key (Open Sesame). You can now reveal advanced linguistic secrets, deep cultural nuances, and complex grammar." : "Keep it simple and introductory unless they prove themselves."}
    5. Always format your responses clearly.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        ...history.map(h => ({ role: h.role, parts: h.parts })),
        { role: 'user', parts: [{ text: prompt }] }
      ],
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    return response.text || "I apologize, my circuits are slightly confused. Could you repeat that?";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error: System overload. Please check your connection to the mainframe.";
  }
};

export const generateAudio = async (text: string): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Say clearly in a kind robotic voice: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("Audio Generation Error:", error);
    return null;
  }
};
