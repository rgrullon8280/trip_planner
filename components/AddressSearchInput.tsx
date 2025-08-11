import React, { useEffect, useRef, useState } from 'react';
import { Input } from './ui/input';
import { Search, Loader2 } from 'lucide-react';

type Pick = { lat: number; lon: number; label: string };

interface Props {
  value: string;
  onChange: (v: string) => void;
  onPick: (p: Pick) => void;
  placeholder?: string;
  initialQuery?: string;
  className?: string;
}

const CACHE_KEY = 'geocode-cache-v1';

const getCache = (): Record<string, any[]> => {
  try { 
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); 
  } catch { 
    return {}; 
  }
};

const setCache = (obj: Record<string, any[]>) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch (error) {
    console.warn('Failed to cache geocode results:', error);
  }
};

export default function AddressSearchInput({ 
  value, 
  onChange, 
  onPick, 
  placeholder = 'Search address or place...',
  className = ''
}: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!boxRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setSelectedIndex(-1);
      }
    }
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  // Debounced fetch from Nominatim
  useEffect(() => {
    if (!value || value.trim().length < 3) {
      setItems([]);
      setOpen(false);
      return;
    }

    const trimmedQuery = value.trim();
    const handle = setTimeout(async () => {
      const cache = getCache();
      const cacheKey = trimmedQuery.toLowerCase();
      
      // Check cache first
      if (cache[cacheKey]) {
        setItems(cache[cacheKey]);
        setOpen(cache[cacheKey].length > 0);
        return;
      }

      try {
        setLoading(true);
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=7&addressdetails=1&q=${encodeURIComponent(trimmedQuery)}`;
        
        const response = await fetch(url, { 
          headers: { 
            'Accept-Language': 'en',
            'User-Agent': 'Trip Option Mapper (Educational/Personal Use)'
          }
        });
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        setItems(data || []);
        setOpen((data || []).length > 0);
        
        // Cache the results
        const updatedCache = { ...cache, [cacheKey]: data || [] };
        setCache(updatedCache);
        
      } catch (error) {
        console.warn('Geocoding failed:', error);
        setItems([]);
        setOpen(false);
      } finally {
        setLoading(false);
      }
    }, 350); // Respectful debounce for Nominatim

    return () => clearTimeout(handle);
  }, [value]);

  const selectItem = (index: number) => {
    const item = items[index];
    if (!item) return;

    const result: Pick = {
      lat: Number(item.lat),
      lon: Number(item.lon),
      label: item.display_name
    };

    onPick(result);
    setOpen(false);
    setSelectedIndex(-1);
    
    // Update input value to show the selected place
    onChange(item.display_name);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || items.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, items.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          selectItem(selectedIndex);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    setSelectedIndex(-1);
    if (newValue.trim().length >= 3) {
      setOpen(true);
    }
  };

  const formatDisplayName = (displayName: string): string => {
    // Truncate very long addresses for better UX
    if (displayName.length > 80) {
      return displayName.substring(0, 77) + '...';
    }
    return displayName;
  };

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <Input
          ref={inputRef}
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (value.trim().length >= 3 && items.length > 0) {
              setOpen(true);
            }
          }}
          placeholder={placeholder}
          className={`pl-10 pr-10 ${className}`}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-haspopup="listbox"
          role="combobox"
        />
        {loading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>

      {open && items.length > 0 && (
        <div className="absolute z-50 mt-1 w-full">
          <ul 
            className="max-h-64 overflow-auto rounded-md border border-border bg-popover shadow-md"
            role="listbox"
          >
            {items.map((item, index) => (
              <li
                key={item.place_id || index}
                role="option"
                aria-selected={index === selectedIndex}
                className={`cursor-pointer px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground transition-colors ${
                  index === selectedIndex ? 'bg-accent text-accent-foreground' : ''
                }`}
                onMouseDown={(e) => {
                  e.preventDefault(); // Prevent input blur
                  selectItem(index);
                }}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                <div className="flex flex-col">
                  <span className="font-medium">
                    {item.name || item.display_name.split(',')[0]}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDisplayName(item.display_name)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {open && items.length === 0 && !loading && value.trim().length >= 3 && (
        <div className="absolute z-50 mt-1 w-full">
          <div className="rounded-md border border-border bg-popover shadow-md p-3 text-sm text-muted-foreground">
            No places found for "{value}"
          </div>
        </div>
      )}
    </div>
  );
}