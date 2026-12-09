import React, { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  Search,
  ExternalLink,
  Phone,
  Globe,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  RotateCcw,
  IndianRupee,
} from 'lucide-react';
import {
  VENDOR_CATEGORIES,
  type LocalVendor,
  type OrchestrationResult,
  type VendorCategory,
  type VendorSearchResponse,
} from '../types';
import { formatINR, cn } from '../utils/formatters';
import { applyVendorToBudgetAndReAudit } from '../services/orchestrationService';

interface LocalVendorsPageProps {
  plan: OrchestrationResult;
  previousPlan: OrchestrationResult | null;
  onUpdatePlan: (updated: OrchestrationResult, preservePrevious: boolean) => void;
  onRestorePrevious: () => void;
}

export const LocalVendorsPage: React.FC<LocalVendorsPageProps> = ({
  plan,
  previousPlan,
  onUpdatePlan,
  onRestorePrevious,
}) => {
  const [locationQuery, setLocationQuery] = useState<string>(plan.input.location || '');
  const [locationSuggestions, setLocationSuggestions] = useState<
    { displayName: string; shortName: string }[]
  >([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<VendorCategory>('Event venues');
  const [categorySearch, setCategorySearch] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<VendorSearchResponse | null>(null);
  const [shortlistedIds, setShortlistedIds] = useState<string[]>([]);
  const [filterMode, setFilterMode] = useState<'all' | 'shortlisted' | 'within_budget'>('all');
  const [quoteInputs, setQuoteInputs] = useState<Record<string, string>>({});
  const [auditingVendorId, setAuditingVendorId] = useState<string | null>(null);

  const visibleCategories = VENDOR_CATEGORIES.filter((c) =>
    c.toLowerCase().includes(categorySearch.trim().toLowerCase())
  );

  // Live location autocomplete suggestions
  useEffect(() => {
    const q = locationQuery.trim();
    if (q.length < 2) {
      setLocationSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/locations/suggest?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setLocationSuggestions(Array.isArray(data?.suggestions) ? data.suggestions : []);
      } catch {
        setLocationSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [locationQuery]);

  const executeSearch = useCallback(
    async (loc: string, cat: VendorCategory) => {
      if (loc.trim().length < 2) {
        setError('Please enter a city or neighborhood (e.g., Pune, Mumbai, Bengaluru).');
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/vendors/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            location: loc.trim(),
            category: cat,
            eventType: plan.input.eventType,
            guestCount: plan.input.guestCount,
            budget: plan.input.budget,
            budgetCategories: plan.workhorse.budgetCategories,
          }),
        });
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.message || 'Vendor discovery failed.');
        }
        setResults(payload as VendorSearchResponse);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reach vendor discovery service.');
      } finally {
        setLoading(false);
      }
    },
    [plan.input.eventType, plan.input.guestCount, plan.input.budget, plan.workhorse.budgetCategories]
  );

  // Auto-discover if user already supplied a location in the Event Wizard
  useEffect(() => {
    if (plan.input.location && !results) {
      executeSearch(plan.input.location, selectedCategory);
    }
  }, [plan.input.location]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    setShowSuggestions(false);
    executeSearch(locationQuery, selectedCategory);
  };

  const toggleShortlist = (id: string) => {
    setShortlistedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleApplyVendor = async (vendor: LocalVendor) => {
    const raw = quoteInputs[vendor.id];
    const quoteAmount = Number(raw || vendor.estimatedCostINR || 0);
    if (!Number.isFinite(quoteAmount) || quoteAmount <= 0) {
      setError('Enter a valid INR quote amount before applying a partner to your budget.');
      return;
    }

    setAuditingVendorId(vendor.id);
    setError(null);
    try {
      const updated = await applyVendorToBudgetAndReAudit({
        plan,
        vendorName: vendor.name,
        matchedBudgetCategory: vendor.matchedBudgetCategory,
        vendorQuoteINR: quoteAmount,
      });
      onUpdatePlan(updated, !previousPlan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to re-audit budget.');
    } finally {
      setAuditingVendorId(null);
    }
  };

  const displayedVendors = (results?.vendors ?? []).filter((v) => {
    if (filterMode === 'shortlisted') return shortlistedIds.includes(v.id);
    if (filterMode === 'within_budget') return v.budgetCompatibility === 'compatible';
    return true;
  });

  const mapEmbedUrl = results
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${results.center.lon - 0.05},${results.center.lat - 0.04},${results.center.lon + 0.05},${results.center.lat + 0.04}&layer=mapnik&marker=${results.center.lat},${results.center.lon}`
    : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E0F2FE] px-3 py-1 text-xs font-semibold text-[#0369A1]">
            <MapPin className="h-3.5 w-3.5" />
            EventPilot Local
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Find Local Event Partners
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Discover real businesses near your event location with Gemini budget suitability estimates.
          </p>
        </div>

        {previousPlan && (
          <button
            onClick={onRestorePrevious}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0284C7]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#0284C7]" />
            Restore Pre-Vendor Budget
          </button>
        )}
      </div>

      {/* Budget Status Strip */}
      <div className="saas-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <div className="text-[#64748B]">Budget Ceiling</div>
            <div className="text-base font-bold text-[#0F172A]">{formatINR(plan.input.budget)}</div>
          </div>
          <div>
            <div className="text-[#64748B]">Current Allocated</div>
            <div className={cn('text-base font-bold', plan.validation.budgetValid ? 'text-[#0284C7]' : 'text-[#C34B55]')}>
              {formatINR(plan.workhorse.totalAllocated)}
            </div>
          </div>
          <div>
            <div className="text-[#64748B]">Remaining</div>
            <div className={cn('text-base font-bold', plan.validation.remainingBudget >= 0 ? 'text-[#218653]' : 'text-[#C34B55]')}>
              {formatINR(plan.validation.remainingBudget)}
            </div>
          </div>
        </div>

        <div
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold',
            plan.validation.budgetValid ? 'bg-[#E8F8EF] text-[#218653]' : 'bg-[#FDECEC] text-[#C34B55]'
          )}
        >
          {plan.validation.budgetValid ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Within Budget
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4" />
              Overrun by {formatINR(plan.validation.overrunAmount)} — Devil&apos;s Advocate Flagged
            </>
          )}
        </div>
      </div>

      {/* Location & Category Search */}
      <form onSubmit={handleSearch} className="saas-card space-y-5 rounded-3xl p-6">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <label htmlFor="vendor-location" className="block text-xs font-semibold text-[#475569]">
              Event Location (City or Area)
            </label>
            <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5">
              <MapPin className="h-4 w-4 text-[#0284C7]" />
              <input
                id="vendor-location"
                type="text"
                value={locationQuery}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                onChange={(e) => {
                  setLocationQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Start typing city (e.g., Pune, Mumbai, Bengaluru)..."
                className="w-full bg-transparent text-sm font-medium text-[#0F172A] placeholder-[#64748B] focus:outline-none"
              />
            </div>

            {showSuggestions && locationSuggestions.length > 0 && (
              <ul className="absolute inset-x-0 z-20 mt-1 max-h-48 overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg">
                {locationSuggestions.map((s, idx) => (
                  <li key={idx}>
                    <button
                      type="button"
                      onMouseDown={() => {
                        setLocationQuery(s.shortName);
                        setShowSuggestions(false);
                        executeSearch(s.shortName, selectedCategory);
                      }}
                      className="w-full rounded-xl px-3 py-2 text-left text-xs text-[#0F172A] hover:bg-[#F0F9FF]"
                    >
                      <div className="font-semibold">{s.shortName}</div>
                      <div className="truncate text-[11px] text-[#64748B]">{s.displayName}</div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="md:col-span-4">
            <label htmlFor="category-filter" className="block text-xs font-semibold text-[#475569]">
              Filter Categories
            </label>
            <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5">
              <Search className="h-4 w-4 text-[#6366F1]" />
              <input
                id="category-filter"
                type="text"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder="Filter catering, venues, photo..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder-[#64748B] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="cta-gradient inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" />
              {loading ? 'Searching...' : 'Find Partners'}
            </button>
          </div>
        </div>

        {/* 9 Vendor Category Chips */}
        <div className="flex flex-wrap gap-2">
          {visibleCategories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                type="button"
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  if (locationQuery.trim().length >= 2) {
                    executeSearch(locationQuery, cat);
                  }
                }}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                  active
                    ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                    : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0284C7]'
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </form>

      {error && (
        <div className="rounded-2xl border border-[#F6C8CD] bg-[#FDECEC] p-4 text-xs font-medium text-[#C34B55]">
          {error}
        </div>
      )}

      {/* Results: Map + Photo Vendor Cards */}
      {results && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#C7D2FE] bg-[#EEF2FF]/60 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#6366F1]" />
                <div>
                  <div className="text-xs font-bold text-[#0F172A]">{results.aiSummary}</div>
                  <p className="mt-0.5 text-[11px] text-[#475569]">{results.dataNotice}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 rounded-xl bg-white p-1 text-xs">
                <button
                  onClick={() => setFilterMode('all')}
                  className={cn(
                    'rounded-lg px-3 py-1 font-semibold',
                    filterMode === 'all' ? 'bg-[#E0F2FE] text-[#0369A1]' : 'text-[#475569]'
                  )}
                >
                  All ({results.vendors.length})
                </button>
                <button
                  onClick={() => setFilterMode('within_budget')}
                  className={cn(
                    'rounded-lg px-3 py-1 font-semibold',
                    filterMode === 'within_budget' ? 'bg-[#E8F8EF] text-[#218653]' : 'text-[#475569]'
                  )}
                >
                  Within Budget
                </button>
                <button
                  onClick={() => setFilterMode('shortlisted')}
                  className={cn(
                    'rounded-lg px-3 py-1 font-semibold',
                    filterMode === 'shortlisted' ? 'bg-[#E0F2FE] text-[#0369A1]' : 'text-[#475569]'
                  )}
                >
                  Shortlisted ({shortlistedIds.length})
                </button>
              </div>
            </div>
          </div>

          {mapEmbedUrl && (
            <div className="saas-card overflow-hidden rounded-3xl">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F6FAFF] px-5 py-3 text-xs">
                <span className="font-semibold text-[#0F172A]">
                  Map View: {results.geocodedDisplayName}
                </span>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${results.center.lat}&mlon=${results.center.lon}#map=13/${results.center.lat}/${results.center.lon}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0284C7] hover:underline"
                >
                  Open Full Map
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <iframe
                title="Local Event Partners Map"
                src={mapEmbedUrl}
                className="h-64 w-full border-0"
                loading="lazy"
              />
            </div>
          )}

          {displayedVendors.length === 0 ? (
            <div className="saas-card rounded-3xl py-12 text-center text-sm text-[#475569]">
              No listings match the current filter. Try another category or broaden your city search.
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {displayedVendors.map((vendor) => {
                const isShortlisted = shortlistedIds.includes(vendor.id);
                const isAuditing = auditingVendorId === vendor.id;
                return (
                  <div key={vendor.id} className="saas-card flex flex-col justify-between overflow-hidden rounded-3xl">
                    <div>
                      {/* Realistic Photo Header */}
                      {vendor.photoUrl && (
                        <div className="relative h-40 w-full overflow-hidden bg-[#F6FAFF]">
                          <img
                            src={vendor.photoUrl}
                            alt={vendor.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/65 via-transparent to-transparent" />
                          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-[#0369A1] shadow-xs">
                            {vendor.hasExactPhoto ? 'Verified Place Photo' : `${vendor.category} Preview`}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleShortlist(vendor.id)}
                            aria-label={`Shortlist ${vendor.name}`}
                            className={cn(
                              'absolute right-3 top-3 rounded-xl p-2 shadow-sm transition',
                              isShortlisted
                                ? 'bg-[#0284C7] text-white'
                                : 'bg-white/95 text-[#475569] hover:text-[#0284C7]'
                            )}
                          >
                            <Bookmark className="h-4 w-4" />
                          </button>
                          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                            <h3 className="truncate text-base font-bold text-white drop-shadow">
                              {vendor.name}
                            </h3>
                            <span className="shrink-0 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-[#0F172A]">
                              {vendor.distanceKm !== null ? `${vendor.distanceKm} km` : 'Nearby'}
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="p-5">
                        <p className="text-xs text-[#475569]">{vendor.address}</p>

                        <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                          <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 font-semibold text-[#6366F1]">
                            {vendor.matchedBudgetCategory}
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-0.5 font-semibold',
                              vendor.budgetCompatibility === 'compatible'
                                ? 'bg-[#E8F8EF] text-[#218653]'
                                : vendor.budgetCompatibility === 'tight'
                                  ? 'bg-[#FFF5DF] text-[#AD761D]'
                                  : 'bg-[#FDECEC] text-[#C34B55]'
                            )}
                          >
                            {vendor.budgetCompatibility === 'compatible'
                              ? 'Fits Budget'
                              : vendor.budgetCompatibility === 'tight'
                                ? 'Tight Budget Fit'
                                : 'Above Category Budget'}
                          </span>
                        </div>

                        <div className="mt-3 rounded-2xl bg-[#F6FAFF] p-3 text-xs">
                          <div className="font-semibold text-[#0F172A]">{vendor.priceInfo}</div>
                          <p className="mt-1 leading-relaxed text-[#475569]">{vendor.suitabilityReason}</p>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#475569]">
                          {vendor.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5 text-[#0284C7]" />
                              {vendor.phone}
                            </span>
                          )}
                          {vendor.website && (
                            <a
                              href={vendor.website.startsWith('http') ? vendor.website : `https://${vendor.website}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#0284C7] hover:underline"
                            >
                              <Globe className="h-3.5 w-3.5" />
                              Website
                            </a>
                          )}
                          <a
                            href={vendor.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#0369A1] hover:underline"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            View on Map
                          </a>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] bg-[#F6FAFF]/50 px-5 py-3.5">
                      <div className="flex flex-1 items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs">
                        <IndianRupee className="h-3.5 w-3.5 text-[#0284C7]" />
                        <input
                          type="number"
                          min={500}
                          placeholder={String(vendor.estimatedCostINR || 25000)}
                          value={quoteInputs[vendor.id] ?? ''}
                          onChange={(e) =>
                            setQuoteInputs((prev) => ({ ...prev, [vendor.id]: e.target.value }))
                          }
                          aria-label={`Quote in INR for ${vendor.name}`}
                          className="w-full bg-transparent font-semibold text-[#0F172A] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={isAuditing}
                        onClick={() => handleApplyVendor(vendor)}
                        className="cta-gradient rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        {isAuditing ? 'Auditing...' : 'Select & Audit Budget'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
