
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { StrategicAnalysis, TheaterProfile, RawEvent } from "../types";
import { AGENT_PROMPTS } from "../constants";

// Helper optimisé pour la vitesse
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2, initialDelay = 1000): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const errorStr = error?.message || JSON.stringify(error) || "";
      const isRateLimit = 
        errorStr.includes('429') || 
        errorStr.includes('RESOURCE_EXHAUSTED') || 
        errorStr.toLowerCase().includes('quota');
      
      if (isRateLimit && i < maxRetries - 1) {
        // Délai réduit de moitié (1s puis 2s) pour être plus réactif
        const delay = initialDelay * (i + 1); 
        console.warn(`[STRATOS-API] Retry rapide dans ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export const fetchRealTimeIntelligence = async (
  theater: TheaterProfile
): Promise<RawEvent[]> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API_KEY_MISSING");

  const ai = new GoogleGenAI({ apiKey });
  const today = new Date().toISOString().split('T')[0];

  // Prompt optimisé pour la vitesse : max 5 events, descriptions courtes
  const searchPrompt = `
    DATE: ${today}
    THEATRE: ${theater.name}
    Action: Trouve les 5 événements sécuritaires majeurs récents (48h).
    Contraintes:
    1. MAX 5 événements.
    2. Descriptions très courtes (< 20 mots).
    3. Sources fiables uniquement.
    Format de sortie: JSON array strict.
    Exemple: [{"id": "1", "date": "${today}", "source": "AFP", "sourceType": "Niveau 3 (OSINT/Press)", "content": "Attaque repoussée au nord.", "location": "Nord", "type": "Militaire"}]
  `;

  try {
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3-flash-preview', 
      contents: searchPrompt,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1, // Température basse = plus rapide
      }
    }));

    let text = response.text || "[]";
    let jsonString = text.trim();
    if (jsonString.includes('```')) {
      jsonString = jsonString.split('```')[1];
      if (jsonString.startsWith('json')) jsonString = jsonString.substring(4);
      jsonString = jsonString.split('```')[0].trim();
    }
    
    const events: RawEvent[] = JSON.parse(jsonString);

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (groundingChunks && Array.isArray(events)) {
      const searchUrls = groundingChunks
        .map((chunk: any) => chunk.web?.uri)
        .filter(Boolean);
      
      if (searchUrls.length > 0) {
        events.forEach((event, idx) => {
          if (!event.url && searchUrls[idx % searchUrls.length]) {
            event.url = searchUrls[idx % searchUrls.length];
          }
        });
      }
    }
    
    return events;
  } catch (error) {
    console.error("Erreur Intelligence:", error);
    // En cas d'erreur, on retourne un tableau vide pour ne pas bloquer l'analyse
    return [];
  }
};

export const generateGeopoliticalAnalysis = async (
  theater: TheaterProfile,
  events: RawEvent[]
): Promise<StrategicAnalysis> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API_KEY_MISSING");

  const ai = new GoogleGenAI({ apiKey });
  
  // Si pas d'événements, on génère une analyse basée sur les axiomes uniquement (plus rapide)
  const contextData = events.length > 0 ? JSON.stringify(events.slice(0, 5)) : "Aucun événement récent majeur détecté. Baser l'analyse sur la posture générale.";

  const prompt = `
    THEATRE: ${theater.name}
    DONNEES: ${contextData}
    ${AGENT_PROMPTS.ANALYST(theater)}
    CONSIGNE VITESSE: Sois concis. Listes à puces courtes. Pas de blabla.
  `;

  try {
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["context", "dynamics", "facts", "uncertainties", "scenarios", "tensionLevel"],
          properties: {
            context: { type: Type.STRING },
            dynamics: {
              type: Type.OBJECT,
              properties: {
                actors: { type: Type.ARRAY, items: { type: Type.STRING } },
                objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
                constraints: { type: Type.ARRAY, items: { type: Type.STRING } },
              }
            },
            facts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  description: { type: Type.STRING },
                  reliability: { type: Type.STRING },
                  sources: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
              }
            },
            uncertainties: { type: Type.ARRAY, items: { type: Type.STRING } },
            scenarios: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  type: { type: Type.STRING },
                  probability: { type: Type.STRING },
                  triggers: { type: Type.ARRAY, items: { type: Type.STRING } },
                  consequences: { type: Type.ARRAY, items: { type: Type.STRING } },
                  description: { type: Type.STRING }
                }
              }
            },
            tensionLevel: { type: Type.NUMBER }
          }
        }
      }
    }));

    const data = JSON.parse(response.text || "{}");
    return {
      theaterId: theater.id,
      lastUpdated: new Date().toISOString(),
      ...data
    };
  } catch (error) {
    console.error("Erreur Analyse:", error);
    throw error;
  }
};
