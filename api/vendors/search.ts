import { discoverLocalVendors } from '../../backend/vendors/vendorDiscovery.mjs';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Only POST is supported.' });
  }

  const { location, category, eventType, guestCount, budget, budgetCategories } = req.body ?? {};
  if (typeof location !== 'string' || location.trim().length < 2) {
    return res.status(400).json({ error: 'INVALID_LOCATION', message: 'Please enter a valid city or area name.' });
  }
  if (typeof category !== 'string' || !category.trim()) {
    return res.status(400).json({ error: 'INVALID_CATEGORY', message: 'Vendor category is required.' });
  }

  try {
    const result = await discoverLocalVendors({
      location: location.trim(),
      category: category.trim(),
      eventType: eventType || 'Event',
      guestCount: Number(guestCount) || 100,
      budget: Number(budget) || 50000,
      budgetCategories: Array.isArray(budgetCategories) ? budgetCategories : [],
      apiKey: process.env.GEMINI_API_KEY?.trim() || '',
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    });
    return res.status(200).json(result);
  } catch (err: any) {
    return res.status(502).json({
      error: 'VENDOR_DISCOVERY_ERROR',
      message: err?.message || 'Failed to discover local vendors.',
    });
  }
}
