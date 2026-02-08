
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { StrategicAnalysis, RawEvent } from '../types';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

export const supabase: SupabaseClient | null = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const saveAnalysisToCloud = async (analysis: StrategicAnalysis) => {
  if (!supabase) return;
  try {
    const { data, error } = await supabase
      .from('analyses')
      .insert([
        {
          theater_id: analysis.theaterId,
          context: analysis.context,
          dynamics: analysis.dynamics,
          facts: analysis.facts,
          uncertainties: analysis.uncertainties,
          scenarios: analysis.scenarios,
          tension_level: analysis.tensionLevel,
          last_updated: analysis.lastUpdated
        }
      ]);
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('[SUPABASE] Erreur sauvegarde analyse:', error);
  }
};

export const saveEventsToCloud = async (theaterId: string, events: RawEvent[]) => {
  if (!supabase || events.length === 0) return;
  try {
    const eventsToInsert = events.map(e => ({
      id: e.id,
      theater_id: theaterId,
      date: e.date,
      source: e.source,
      source_type: e.sourceType,
      content: e.content,
      location: e.location,
      type: e.type,
      url: e.url,
      coords: e.coords
    }));

    const { error } = await supabase
      .from('events')
      .upsert(eventsToInsert, { onConflict: 'id' });
    
    if (error) throw error;
  } catch (error) {
    console.error('[SUPABASE] Erreur sauvegarde événements:', error);
  }
};

export const fetchAllCloudData = async () => {
  if (!supabase) return null;

  try {
    const [analysesRes, eventsRes] = await Promise.all([
      supabase.from('analyses').select('*').order('last_updated', { ascending: false }),
      supabase.from('events').select('*').order('date', { ascending: false })
    ]);

    if (analysesRes.error) throw analysesRes.error;
    if (eventsRes.error) throw eventsRes.error;

    const historyMap: Record<string, StrategicAnalysis[]> = {};
    const eventLogsMap: Record<string, RawEvent[]> = {};

    analysesRes.data?.forEach(row => {
      if (!historyMap[row.theater_id]) historyMap[row.theater_id] = [];
      historyMap[row.theater_id].push({
        id: row.id,
        theaterId: row.theater_id,
        lastUpdated: row.last_updated,
        context: row.context,
        dynamics: row.dynamics,
        facts: row.facts,
        uncertainties: row.uncertainties,
        scenarios: row.scenarios,
        tensionLevel: row.tension_level
      });
    });

    eventsRes.data?.forEach(row => {
      if (!eventLogsMap[row.theater_id]) eventLogsMap[row.theater_id] = [];
      eventLogsMap[row.theater_id].push({
        id: row.id,
        date: row.date,
        source: row.source,
        sourceType: row.source_type,
        content: row.content,
        location: row.location,
        type: row.type,
        url: row.url,
        coords: row.coords
      });
    });

    return { historyMap, eventLogsMap };
  } catch (err) {
    console.error('[SUPABASE] Erreur critique lors de la synchronisation:', err);
    return null;
  }
};
