import { callGeminiJSON } from './agents/geminiClient.mjs';

export async function calibrateConsultationBudgetWithGemini({
  apiKey,
  model,
  eventType,
  guestCount,
  userBudget,
  consultation,
}) {
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const systemInstruction = `You are EventPilot Workhorse Cost Calibration Specialist.
Given a client's 6-step event consultation in India (INR), generate realistic, city-calibrated provisional planning cost estimates across relevant categories from:
Venue rental, Catering, Decoration, Entertainment, Photography and videography, Sound and lighting, Furniture and equipment, Staffing and coordination, Transportation, Safety and security, Cleaning and waste management, Taxes and service charges, Contingency.

RULES:
1. Calibrate unit prices to the client's city (if provided), eventType, guestCount, venueType, selectedVenue (if already chosen), decorQuality, cateringQuality, and selected services.
2. Never claim these are verified vendor quotes — label pricingSource as "Gemini INR City Estimate (Provisional)" and evidenceStatus as "planning_estimate".
3. Calculate totalEstimated = sum(lines.expectedAmount), remainingBudget = userBudget - totalEstimated, shortfall = max(0, totalEstimated - userBudget), costPerGuest = round(totalEstimated / guestCount).
4. If shortfall > 0, provide 2-4 realistic cost-saving alternatives in "alternatives" without removing safety/first-aid.
5. Return JSON only matching:
{
  "lines": [
    {
      "category": "Catering",
      "estimatedMin": 40000,
      "expectedAmount": 48000,
      "estimatedMax": 56000,
      "quantity": "300 plates (standard)",
      "unitPrice": 160,
      "pricingSource": "Gemini INR City Estimate (Provisional)",
      "evidenceStatus": "planning_estimate",
      "isMandatory": true
    }
  ],
  "totalEstimated": 0,
  "remainingBudget": 0,
  "costPerGuest": 0,
  "shortfall": 0,
  "alternatives": [
    {
      "id": "alt_catering_tier",
      "title": "...",
      "description": "...",
      "savingsINR": 15000,
      "targetCategory": "cateringQuality",
      "newQualityOrAction": "standard"
    }
  ],
  "calibrationNote": "..."
}`;

  const result = await callGeminiJSON({
    apiKey,
    model,
    systemInstruction,
    userPrompt: JSON.stringify({
      eventType,
      guestCount,
      userBudgetINR: userBudget,
      city: consultation?.city || 'India (General)',
      consultation,
    }),
  });

  const data = result.data || {};
  const lines = Array.isArray(data.lines) ? data.lines : [];
  const totalEstimated = lines.reduce((sum, l) => sum + Math.round(Number(l.expectedAmount) || 0), 0);
  const remainingBudget = Math.round(userBudget - totalEstimated);
  const shortfall = totalEstimated > userBudget ? totalEstimated - userBudget : 0;
  const costPerGuest = Math.round(totalEstimated / Math.max(1, guestCount));

  return {
    lines,
    totalEstimated,
    remainingBudget,
    costPerGuest,
    shortfall,
    alternatives: Array.isArray(data.alternatives) ? data.alternatives : [],
    calibrationNote: data.calibrationNote || `Calibrated by Gemini (${result.model}) for ${consultation?.city || 'your event'}.`,
    model: result.model,
  };
}
