import { suggestLocations } from '../../backend/vendors/vendorDiscovery.mjs';

export default async function handler(req: any, res: any) {
  const q = String(req.query?.q || '').trim();
  if (q.length < 2) {
    return res.status(200).json({ suggestions: [] });
  }
  try {
    const suggestions = await suggestLocations(q);
    return res.status(200).json({ suggestions });
  } catch {
    return res.status(200).json({ suggestions: [] });
  }
}
