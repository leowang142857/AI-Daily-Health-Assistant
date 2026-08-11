import { GoogleGenAI } from "@google/genai";
import { FoodItem } from "../types";
import { enrichFoodWithDatabase } from "./foodDatabase";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Helper to convert file/blob to base64
export const fileToGenerativePart = async (file: File | Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

function parseJsonLoose<T>(text: string, fallback: T): T {
  try {
    const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

export const analyzeFoodImage = async (base64Image: string): Promise<FoodItem> => {
  try {
    const model = 'gemini-2.5-flash';
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `你是营养估算助手。请识别图片中的食物并估算大致营养成分。
要求：
1) 根据可见份量做粗估（不是每100g，而是整份/盘）
2) 若有多种食物，以主食/主菜为主，可在 name 中概括
3) calories/protein/carbs/fat 用数字
4) 用中文填写 name 与 advice

只返回 JSON：
{
  "name": "菜名",
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number,
  "healthScore": number,
  "advice": "一句话健身饮食建议",
  "servingSize": "估计份量",
  "confidence": number
}`
          }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        // Enable Google Search grounding to improve calorie knowledge when available
        tools: [{ googleSearch: {} }],
      }
    });

    const vision = parseJsonLoose<FoodItem>(response.text || '{}', {
      name: '未知食物',
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      healthScore: 5,
      advice: '无法识别，请换一张更清晰的食物照片。',
      confidence: 0.2,
      source: 'vision',
    });

    // Enrich with local + Open Food Facts web data to expand prediction DB
    return await enrichFoodWithDatabase({
      ...vision,
      source: 'vision',
      confidence: vision.confidence ?? 0.65,
    });
  } catch (error) {
    console.error("Gemini Food Error:", error);
    // Fallback: try again without search tool if grounding unsupported
    try {
      const model = 'gemini-2.5-flash-image';
      const response = await ai.models.generateContent({
        model,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Image
              }
            },
            {
              text: `Analyze this food image. Return JSON only:
{"name":"...","calories":0,"protein":0,"carbs":0,"fat":0,"healthScore":5,"advice":"...","servingSize":"...","confidence":0.5}`
            }
          ]
        },
        config: { responseMimeType: 'application/json' }
      });
      const vision = parseJsonLoose<FoodItem>(response.text || '{}', {
        name: '未知食物',
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        healthScore: 5,
        advice: '识别失败，请重试。',
      });
      return await enrichFoodWithDatabase({ ...vision, source: 'vision' });
    } catch (err2) {
      console.error("Gemini Food Fallback Error:", err2);
      throw error;
    }
  }
};

export const lookupFoodCaloriesOnline = async (query: string): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash';
    const response = await ai.models.generateContent({
      model,
      contents: `请检索「${query}」的常见营养数据（热量、蛋白质、碳水、脂肪）。
返回 JSON 数组（最多 5 条），每项：
{"name":"...","calories":number,"protein":number,"carbs":number,"fat":number,"servingSize":"...","note":"数据说明"}
不要 markdown。`,
      config: {
        responseMimeType: 'application/json',
        tools: [{ googleSearch: {} }],
      }
    });
    return response.text || '[]';
  } catch (error) {
    console.error('Gemini food lookup error:', error);
    throw error;
  }
};

export const generateWorkoutPlan = async (userContext: string): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash';
    const response = await ai.models.generateContent({
      model,
      contents: `Create a 3-day workout plan for someone with the following profile: ${userContext}. 
      Format the response as a JSON array of objects with keys: "day", "focus", "exercises" (array of objects with "name", "sets", "reps", "note").
      Prefer Chinese labels when the user writes Chinese. Do not include markdown formatting.`,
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

export const analyzePostureSnapshot = async (
  base64Image: string,
  metricsHint?: { neckAngle: number; shoulderTilt: number; spineLean: number; hipTilt: number; score: number }
): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash';
    const hint = metricsHint
      ? `\nRealtime pose metrics (MediaPipe): neckAngle=${metricsHint.neckAngle}, shoulderTilt=${metricsHint.shoulderTilt}, spineLean=${metricsHint.spineLean}, hipTilt=${metricsHint.hipTilt}, score=${metricsHint.score}. Prefer these geometry cues when judging posture.`
      : '';

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `分析此人坐姿/站姿。${hint}
返回 JSON：
{
  "status": "GOOD" 或 "BAD",
  "issues": ["问题列表"],
  "correction": "立刻可执行的矫正建议"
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
    const model = 'gemini-2.5-flash';
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `分析此人正在做 ${exerciseType} 的动作。给出 1-10 分的动作质量评分，并提供 3 条具体、可执行的安全与效果改进建议。用简洁中文，鼓励但专业。`
          }
        ]
      }
    });
    return response.text || "无法分析动作。";
  } catch (error) {
    console.error("Gemini Form Error:", error);
    throw error;
  }
};
