'use client';

import { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface SearchFiltersProps {
  onSearch: (filters: SearchFilters) => void;
}

export interface SearchFilters {
  search: string;
  ticketNumber: string;
  status: string[];
  priority: string[];
  category: string;
}

export function SearchFilters({ onSearch }: SearchFiltersProps) {
  const [search, setSearch] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');
  const [status, setStatus] = useState<string[]>([]);
  const [priority, setPriority] = useState<string[]>([]);
  const [category, setCategory] = useState('');

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch({ search, ticketNumber, status, priority, category });
    }, 300);

    return () => clearTimeout(timer);
  }, [search, ticketNumber, status, priority, category, onSearch]);

  const toggleStatus = (value: string) => {
    setStatus(prev => 
      prev.includes(value) 
        ? prev.filter(s => s !== value)
        : [...prev, value]
    );
  };

  const togglePriority = (value: string) => {
    setPriority(prev => 
      prev.includes(value) 
        ? prev.filter(p => p !== value)
        : [...prev, value]
    );
  };

  const clearFilters = () => {
    setSearch('');
    setTicketNumber('');
    setStatus([]);
    setPriority([]);
    setCategory('');
  };

  const hasFilters = search || ticketNumber || status.length > 0 || priority.length > 0 || category;

  return (
    <div className="space-y-6">
      {/* Search input */}
      <div className="space-y-2">
        <Label htmlFor="search">Buscar</Label>
        <Input
          id="search"
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar en título y descripción..."
        />
      </div>

      {/* Ticket number search */}
      <div className="space-y-2">
        <Label htmlFor="ticketNumber">Número de Ticket</Label>
        <Input
          id="ticketNumber"
          type="text"
          value={ticketNumber}
          onChange={(e) => setTicketNumber(e.target.value)}
          placeholder="Ej: TKT-2026-00001"
        />
      </div>

      {/* Status filters */}
      <div className="space-y-2">
        <Label>Estado</Label>
        <div className="space-y-2">
          {['nuevo', 'en_proceso', 'en_espera', 'resuelto', 'cerrado'].map((s) => (
            <label key={s} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={status.includes(s)}
                onChange={() => toggleStatus(s)}
              />
              {s.replace('_', ' ')}
            </label>
          ))}
        </div>
      </div>

      {/* Priority filters */}
      <div className="space-y-2">
        <Label>Prioridad</Label>
        <div className="space-y-2">
          {['baja', 'media', 'alta', 'critica'].map((p) => (
            <label key={p} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={priority.includes(p)}
                onChange={() => togglePriority(p)}
              />
              {p}
            </label>
          ))}
        </div>
      </div>

      {/* Category filter */}
      <div className="space-y-2">
        <Label htmlFor="category">Categoría</Label>
        <select
          id="category"
          className="w-full border rounded px-3 py-2"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Todas</option>
          <option value="hardware">Hardware</option>
          <option value="software">Software</option>
          <option value="red">Red</option>
          <option value="otros">Otros</option>
        </select>
      </div>

      {/* Clear filters */}
      {hasFilters && (
        <Button variant="outline" onClick={clearFilters} className="w-full">
          Limpiar Filtros
        </Button>
      )}
    </div>
  );
}
