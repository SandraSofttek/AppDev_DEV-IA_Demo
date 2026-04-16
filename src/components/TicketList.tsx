'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TicketFilters, type TicketFilters as TicketFiltersType } from './TicketFilters';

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
  nuevo: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-100',
  en_proceso: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-100',
  en_espera: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-100',
  resuelto: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-100',
  reabierto: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-100',
  cerrado: 'bg-muted text-muted-foreground',
};

const priorityColors: Record<string, string> = {
  baja: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-100',
  media: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-100',
  alta: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-100',
  critica: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-100',
};

export function TicketList({ onSelectTicket }: TicketListProps) {
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [priority, setPriority] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [filters, setFilters] = useState<TicketFiltersType>({});
  const searchTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, [search]);

  useEffect(() => {
    fetchTickets();
  }, [page, status, priority, category, debouncedSearch, filters]);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('perPage', '10');
      
      if (status) params.set('status', status);
      if (priority) params.set('priority', priority);
      if (category) params.set('category', category);
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (filters.department) params.set('department', filters.department);
      if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.set('dateTo', filters.dateTo);
      if (filters.assignedAgent) params.set('assignedTo', filters.assignedAgent);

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

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => router.push('/tickets/new')}>
          Crear Nuevo Ticket
        </Button>
      </div>

      <div className="flex flex-col gap-3 border p-4 rounded-lg bg-muted/30">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar tickets..."
              className="pl-9 h-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Select value={status || ''} onValueChange={(v) => setStatus(v || null)}>
              <SelectTrigger className="w-[140px] h-9">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nuevo">Nuevo</SelectItem>
                <SelectItem value="en_proceso">En Proceso</SelectItem>
                <SelectItem value="en_espera">En Espera</SelectItem>
                <SelectItem value="resuelto">Resuelto</SelectItem>
                <SelectItem value="cerrado">Cerrado</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priority || ''} onValueChange={(v) => setPriority(v || null)}>
              <SelectTrigger className="w-[130px] h-9">
                <SelectValue placeholder="Prioridad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="baja">Baja</SelectItem>
                <SelectItem value="media">Media</SelectItem>
                <SelectItem value="alta">Alta</SelectItem>
                <SelectItem value="critica">Crítica</SelectItem>
              </SelectContent>
            </Select>

            <Select value={category || ''} onValueChange={(v) => setCategory(v || null)}>
              <SelectTrigger className="w-[130px] h-9">
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hardware">Hardware</SelectItem>
                <SelectItem value="software">Software</SelectItem>
                <SelectItem value="red">Red</SelectItem>
                <SelectItem value="otros">Otros</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <TicketFilters
          filters={filters}
          onChange={setFilters}
          showAgentFilter={false}
        />

        {(search || status || priority || category || Object.keys(filters).some(k => filters[k as keyof TicketFiltersType])) && (
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setDebouncedSearch('');
                setStatus(null);
                setPriority(null);
                setCategory(null);
                setFilters({});
              }}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="size-4 mr-1" />
              Limpiar todos los filtros
            </Button>
          </div>
        )}
      </div>

      {tickets.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <p className="text-muted-foreground text-lg">
            {status || priority || category || search || Object.keys(filters).length > 0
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
      ) : (
        <>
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
                    className="cursor-pointer hover:bg-muted/50"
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
        </>
      )}
    </div>
  );
}
