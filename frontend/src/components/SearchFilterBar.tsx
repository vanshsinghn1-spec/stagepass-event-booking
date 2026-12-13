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

  const inputClass =
    'w-full rounded-md border border-[#D4CED0] bg-white px-3 py-2 text-sm text-[#141414] placeholder-[#A1A1AA] focus:border-[#3B0A1E] focus:outline-none';

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
      className="rounded-xl border border-[#E6DADC] bg-[#F7F5F3] p-5"
    >
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-name" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
            Event Name
          </label>
          <input
            id="filter-name"
            type="text"
            placeholder="Search by name..."
            value={filters.name ?? ''}
            onChange={(e) => update('name', e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="filter-venue" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            placeholder="City or venue..."
            value={filters.venue ?? ''}
            onChange={(e) => update('venue', e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category ?? ''}
            onChange={(e) => update('category', e.target.value)}
            className={inputClass}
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
            <label htmlFor="filter-min-price" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
              Min Price ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              placeholder="0"
              value={filters.minPrice ?? ''}
              onChange={(e) => update('minPrice', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
              Max Price ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              placeholder="500"
              value={filters.maxPrice ?? ''}
              onChange={(e) => update('maxPrice', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-start-date" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate ?? ''}
            onChange={(e) => update('startDate', e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="filter-end-date" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate ?? ''}
            onChange={(e) => update('endDate', e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex items-end gap-2 sm:col-span-2">
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#D1384B] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#BC2F41]"
          >
            <Search className="h-3.5 w-3.5" />
            Search &amp; Filter
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D4CED0] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#52525B] transition hover:border-[#3B0A1E] hover:text-[#141414]"
          >
            <X className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>
    </form>
  );
}
