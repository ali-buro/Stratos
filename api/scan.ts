
import { createClient } from "@supabase/supabase-js";
import { THEATERS } from "../constants";
import { fetchRealTimeIntelligence, generateGeopoliticalAnalysis } from "../services/geminiService";
import { randomUUID } from "crypto";

export const config = {
  maxDuration: 60, 
};

// Use ESM import instead of require to fix "Cannot find name 'require'" error.
const getUUID = () => {
  try {
    return randomUUID();
  } catch (e) {
    return Math.random().toString(36).substring(2, 15);
  }
};

export default async function handler(req: any, res: any) {
  // Vérification de sécurité pour Vercel Cron
  const authHeader = req.headers['authorization'];
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}` && process.env.NODE_ENV === 'production') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseKey = process.env.SUPABASE_ANON_KEY || '';
  const apiKey = process.env.API_KEY || '';

  if (!supabaseUrl || !supabaseKey || !apiKey) {
    return res.status(500).json({ error: 'Missing environment variables' });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const results = [];

  console.log(`[STRATOS-CRON] Start: ${new Date().toISOString()}`);

  for (const theater of THEATERS) {
    try {
      console.log(`[STRATOS-CRON] Processing: ${theater.id}`);
      
      const freshEvents = await fetchRealTimeIntelligence(theater);
      
      if (freshEvents.length > 0) {
        const eventsToInsert = freshEvents.map(e => ({
          id: e.id || getUUID(),
          theater_id: theater.id,
          date: e.date,
          source: e.source,
          source_type: e.sourceType,
          content: e.content,
          location: e.location,
          type: e.type,
          url: e.url
        }));

        await supabase.from('events').upsert(eventsToInsert, { onConflict: 'id' });
      }

      const analysis = await generateGeopoliticalAnalysis(theater, freshEvents);
      
      const { error } = await supabase.from('analyses').insert([{
        theater_id: theater.id,
        context: analysis.context,
        dynamics: analysis.dynamics,
        facts: analysis.facts,
        uncertainties: analysis.uncertainties,
        scenarios: analysis.scenarios,
        tension_level: analysis.tensionLevel,
        last_updated: new Date().toISOString()
      }]);

      if (error) throw error;

      results.push({ theater: theater.id, status: 'SUCCESS', events: freshEvents.length });
    } catch (error: any) {
      console.error(`[STRATOS-CRON] Error ${theater.id}:`, error.message);
      results.push({ theater: theater.id, status: 'ERROR', error: error.message });
    }
    
    // Pause pour respecter le quota Gemini
    await new Promise(resolve => setTimeout(resolve, 3000));
  }

  return res.status(200).json({ 
    message: 'Cron scan complete', 
    timestamp: new Date().toISOString(),
    details: results 
  });
}
