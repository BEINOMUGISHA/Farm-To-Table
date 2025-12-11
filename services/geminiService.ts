import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const getAI = () => {
  const apiKey = process.env.API_KEY || '';
  // Ideally, handle missing key in UI, but for service we instantiate.
  return new GoogleGenAI({ apiKey });
};

export const analyzeQCImage = async (base64Image: string, stage: 'hub' | 'buyer'): Promise<string> => {
  try {
    const ai = getAI();
    const prompt = stage === 'hub' 
      ? "You are a strict agricultural Quality Control Inspector. Analyze this image of produce arriving at a distribution hub. Evaluate freshness, signs of spoilage, physical damage, and ripeness. Provide a structured report with a PASS or FAIL recommendation and a freshness score (1-10)."
      : "You are a customer support agent handling a refund claim. Analyze this image of produce submitted by a buyer claiming spoilage. Confirm if the produce appears spoiled or damaged. Provide a polite response to the customer and a validity assessment of their claim.";

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
            { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
            { text: prompt }
        ]
      }
    });

    return response.text || "Analysis failed. Please try again.";
  } catch (error) {
    console.error("Gemini Vision Error:", error);
    return "Error connecting to AI QC service. Please ensure API Key is valid.";
  }
};

export const verifyIdentityDocument = async (base64Image: string): Promise<string> => {
  try {
    const ai = getAI();
    const prompt = "You are an Identity Verification Agent. Analyze this image. Is it a valid identification document (Passport, National ID, or Driver's License)? Check for clear text, photo visibility, and official formatting. Start your response with 'VERIFICATION PASSED' if it appears authentic and clear, or 'VERIFICATION FAILED' if it is blurry, invalid, or cannot be read. Then provide a brief reason.";

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
            { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
            { text: prompt }
        ]
      }
    });

    return response.text || "Verification analysis failed.";
  } catch (error) {
    console.error("Gemini Vision Error:", error);
    return "Error connecting to AI Identity service.";
  }
};

export const getFarmerSupport = async (query: string): Promise<string> => {
  try {
    const ai = getAI();
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are an expert agricultural field agent for 'Farm-to-Table Uganda'. 
      Help this farmer with their query. Keep answers practical, low-cost, and easy to understand for someone with limited digital literacy.
      Query: ${query}`,
    });
    return response.text || "No advice available.";
  } catch (error) {
    console.error("Gemini Chat Error:", error);
    return "Support system is currently offline.";
  }
};
