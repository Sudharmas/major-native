// Centralized client config
export const SERVER_BASE_URL = process.env.SERVER_BASE_URL || 'http://localhost:4000';

export async function fetchMapQuestKey(): Promise<string> {
  try {
    const r = await fetch(`${SERVER_BASE_URL}/api/maps/key`);
    const j = await r.json();
    return j.MAPQUEST_API_KEY;
  } catch (e) {
    // fallback from spec
    return '1kEXTPtRfpFlTaUI55gHXD0u4vfw2yVs';
  }
}
