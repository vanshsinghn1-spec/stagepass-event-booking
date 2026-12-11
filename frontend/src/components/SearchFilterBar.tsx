import { Search, X } from 'lucide-react';
import { EventSearchFilters } from '../types/api';

interface SearchFilterBarProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onSearch: () => void;
  onReset: () => void;
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export function SearchFilterBar({
  filters,
  onChange,
  onSearch,
  onReset
}: SearchFilterBarProps) {
  const update = (field: keyof EventSearchFilters, value: string) => {
    onChange({ ...filters, [field]: value });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-name" className="mb-1 block text-xs font-medium text-slate-400">
            Event Name
          </label>
          <input
            id="filter-name"
            type="text"
            placeholder="Search by name..."
            value={filters.name ?? ''}
            onChange={(e) => update('name', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-venue" className="mb-1 block text-xs font-medium text-slate-400">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            placeholder="City or venue..."
            value={filters.venue ?? ''}
            onChange={(e) => update('venue', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="mb-1 block text-xs font-medium text-slate-400">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category ?? ''}
            onChange={(e) => update('category', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="mb-1 block text-xs font-medium text-slate-400">
              Min Price ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              placeholder="0"
              value={filters.minPrice ?? ''}
              onChange={(e) => update('minPrice', e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="mb-1 block text-xs font-medium text-slate-400">
              Max Price ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              placeholder="500"
              value={filters.maxPrice ?? ''}
              onChange={(e) => update('maxPrice', e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-start-date" className="mb-1 block text-xs font-medium text-slate-400">
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate ?? ''}
            onChange={(e) => update('startDate', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-end-date" className="mb-1 block text-xs font-medium text-slate-400">
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate ?? ''}
            onChange={(e) => update('endDate', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex items-end gap-2 sm:col-span-2">
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
          >
            <Search className="h-4 w-4" />
            Search & Filter
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>
    </form>
  );
}
