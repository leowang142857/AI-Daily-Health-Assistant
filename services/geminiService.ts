import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Helper to convert file/blob to base64
export const fileToGenerativePart = async (file: File | Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix (e.g. "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const analyzeFoodImage = async (base64Image: string): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash-image';
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `Analyze this food image. Return a JSON object with the following structure:
            {
              "name": "Name of the dish",
              "calories": number (approximate),
              "protein": number (grams),
              "carbs": number (grams),
              "fat": number (grams),
              "healthScore": number (1-10, where 10 is very healthy),
              "advice": "Short nutritional advice for a person trying to keep fit"
            }
            Do not include markdown code blocks. Just the raw JSON string.`
          }
        ]
      },
      config: {
        responseMimeType: 'application/json'
      }
    });
    return response.text || "{}";
  } catch (error) {
    console.error("Gemini Food Error:", error);
    throw error;
  }
};

export const generateWorkoutPlan = async (userContext: string): Promise<string> => {
  try {
    const model = 'gemini-3-flash-preview';
    const response = await ai.models.generateContent({
      model: model,
      contents: `Create a 3-day workout plan for someone with the following profile: ${userContext}. 
      Format the response as a JSON array of objects with keys: "day", "focus", "exercises" (array of objects with "name", "sets", "reps", "note").
      Do not include markdown formatting.`,
      config: {
        responseMimeType: 'application/json'
      }
    });
    return response.text || "[]";
  } catch (error) {
    console.error("Gemini Workout Error:", error);
    throw error;
  }
};

export const analyzePostureSnapshot = async (base64Image: string): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash-image';
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `Analyze this person's sitting posture. 
            Return a JSON object:
            {
              "status": "GOOD" or "BAD",
              "issues": ["list", "of", "issues" (e.g. forward head, slouching)],
              "correction": "Short advice on how to fix it immediately"
            }
            Strictly JSON.`
          }
        ]
      },
      config: {
        responseMimeType: 'application/json'
      }
    });
    return response.text || "{}";
  } catch (error) {
    console.error("Gemini Posture Error:", error);
    throw error;
  }
};

export const analyzeWorkoutForm = async (base64Image: string, exerciseType: string): Promise<string> => {
  try {
    const model = 'gemini-3-pro-image-preview'; // High reasoning for form check
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `Analyze this person performing ${exerciseType}. Rate the form from 1-10. Provide 3 specific tips to improve safety and effectiveness. Return plain text, keep it encouraging but technical.`
          }
        ]
      }
    });
    return response.text || "Could not analyze form.";
  } catch (error) {
    console.error("Gemini Form Error:", error);
    throw error;
  }
};
