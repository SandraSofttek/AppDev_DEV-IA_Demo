'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

interface Ticket {
  id: string;
  ticketNumber: string;
  title: string;
  status: string;
  priority: string;
  category: string;
  createdAt: string;
  expand?: {
    department?: { name: string };
  };
}

interface TicketListProps {
  onSelectTicket?: (ticket: Ticket) => void;
}

const statusColors: Record<string, string> = {
  nuevo: 'bg-blue-100 text-blue-800',
  en_proceso: 'bg-yellow-100 text-yellow-800',
  en_espera: 'bg-orange-100 text-orange-800',
  resuelto: 'bg-green-100 text-green-800',
  reabierto: 'bg-red-100 text-red-800',
  cerrado: 'bg-gray-100 text-gray-800',
};

const priorityColors: Record<string, string> = {
  baja: 'bg-green-100 text-green-800',
  media: 'bg-yellow-100 text-yellow-800',
  alta: 'bg-orange-100 text-orange-800',
  critica: 'bg-red-100 text-red-800',
};

export function TicketList({ onSelectTicket }: TicketListProps) {
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    category: '',
    search: '',
  });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const searchTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Debounce search input (300ms)
  const handleSearchChange = (value: string) => {
    setFilters(prev => ({ ...prev, search: value }));
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearch(value);
    }, 300);
  };

  useEffect(() => {
    fetchTickets();
  }, [page, filters.status, filters.priority, filters.category, debouncedSearch]);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('perPage', '10');
      
      if (filters.status) params.set('status', filters.status);
      if (filters.priority) params.set('priority', filters.priority);
      if (filters.category) params.set('category', filters.category);
      if (debouncedSearch) params.set('search', debouncedSearch);

      const res = await fetch(`/api/tickets?${params}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch tickets');
      const data = await res.json();
      
      if (data.items) {
        setTickets(data.items);
        setTotalPages(Math.ceil(data.totalItems / 10));
      }
    } catch (error) {
      console.error('Error fetching tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleRowClick = (ticket: Ticket) => {
    if (onSelectTicket) {
      onSelectTicket(ticket);
    } else {
      router.push(`/tickets/${ticket.id}`);
    }
  };

  // Always show filters
  const showFilters = () => (
    <div className="flex gap-2 flex-wrap border p-3 rounded-lg bg-gray-50">
      <select
        className="border rounded px-3 py-2 min-w-[140px]"
        value={filters.status}
        onChange={(e) => setFilters({ ...filters, status: e.target.value })}
      >
        <option value="">Estado: Todos</option>
        <option value="nuevo">Nuevo</option>
        <option value="en_proceso">En Proceso</option>
        <option value="en_espera">En Espera</option>
        <option value="resuelto">Resuelto</option>
        <option value="cerrado">Cerrado</option>
      </select>

      <select
        className="border rounded px-3 py-2 min-w-[140px]"
        value={filters.priority}
        onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
      >
        <option value="">Prioridad: Todas</option>
        <option value="baja">Baja</option>
        <option value="media">Media</option>
        <option value="alta">Alta</option>
        <option value="critica">Crítica</option>
      </select>

      <select
        className="border rounded px-3 py-2 min-w-[140px]"
        value={filters.category}
        onChange={(e) => setFilters({ ...filters, category: e.target.value })}
      >
        <option value="">Categoría: Todas</option>
        <option value="hardware">Hardware</option>
        <option value="software">Software</option>
        <option value="red">Red</option>
        <option value="otros">Otros</option>
      </select>

      <input
        type="text"
        placeholder="Buscar por número..."
        className="border rounded px-3 py-2 flex-1 min-w-[150px]"
        value={filters.search}
        onChange={(e) => handleSearchChange(e.target.value)}
      />
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-4">
        {showFilters()}
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="space-y-4">
        {showFilters()}
        <div className="text-center py-12 border rounded-lg">
          <p className="text-gray-500 text-lg">
            {filters.status || filters.priority || filters.category || filters.search 
              ? "No hay tickets que coincidan con los filtros" 
              : "No tienes tickets"}
          </p>
          <Button 
            onClick={() => router.push('/tickets/new')}
            className="mt-4"
          >
            Crear tu primer ticket
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      {showFilters()}

      {/* Create button - always visible */}
      <div className="flex justify-end">
        <Button onClick={() => router.push('/tickets/new')}>
          Crear Nuevo Ticket
        </Button>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ticket #</TableHead>
              <TableHead>Título</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Prioridad</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Fecha</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tickets.map((ticket) => (
              <TableRow 
                key={ticket.id}
                className="cursor-pointer hover:bg-gray-50"
                onClick={() => handleRowClick(ticket)}
              >
                <TableCell className="font-medium">{ticket.ticketNumber}</TableCell>
                <TableCell>{ticket.title}</TableCell>
                <TableCell>
                  <Badge className={statusColors[ticket.status]}>
                    {ticket.status.replace('_', ' ')}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge className={priorityColors[ticket.priority]}>
                    {ticket.priority}
                  </Badge>
                </TableCell>
                <TableCell className="capitalize">{ticket.category}</TableCell>
                <TableCell>{formatDate(ticket.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex justify-center gap-2">
        <Button
          variant="outline"
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page === 1}
        >
          Anterior
        </Button>
        <span className="py-2">
          Página {page} de {totalPages}
        </span>
        <Button
          variant="outline"
          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
        >
          Siguiente
        </Button>
      </div>
    </div>
  );
}
