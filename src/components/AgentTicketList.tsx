'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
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
import { TicketActions } from './TicketActions';

interface Ticket {
  id: string;
  ticketNumber: string;
  title: string;
  status: string;
  priority: string;
  category: string;
  createdAt: string;
  assignedTo?: string;
  client?: string;
  expand?: {
    client?: { firstName: string; lastName: string; email: string };
    assignedTo?: { firstName: string; lastName: string };
    department?: { name: string };
  };
}

interface AgentTicketListProps {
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

const validTransitions: Record<string, string[]> = {
  nuevo: ['en_proceso'],
  en_proceso: ['en_espera', 'resuelto'],
  en_espera: ['en_proceso'],
  resuelto: ['cerrado', 'reabierto'],
  reabierto: ['en_proceso'],
  cerrado: [],
};

export function AgentTicketList({ onSelectTicket }: AgentTicketListProps) {
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState('assigned');
  const [filters, setFilters] = useState({
    status: '' as string,
    priority: '' as string,
    category: '' as string,
    search: '' as string,
    assignedAgent: '' as string,
  });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const searchTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Debounce search input (300ms)
  const handleSearchChange = (value: string) => {
    setFilters(prev => ({ ...prev, search: value }));
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearch(value);
    }, 300);
  };

  const refreshTickets = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  useEffect(() => {
    let cancelled = false;
    
    async function fetchTickets() {
      // Only show skeleton on initial load, not on filter changes
      if (isInitialLoad) {
        setLoading(true);
      }

      try {
        const params = new URLSearchParams();
        params.set('page', page.toString());
        params.set('perPage', '10');
        params.set('view', activeTab);

        if (filters.status) params.set('status', filters.status);
        if (filters.priority) params.set('priority', filters.priority);
        if (filters.category) params.set('category', filters.category);
        if (debouncedSearch) params.set('search', debouncedSearch);
        if (filters.assignedAgent) params.set('assignedTo', filters.assignedAgent);

        const res = await fetch(`/api/tickets?${params}`, { credentials: 'include' });
        if (!res.ok) throw new Error('Failed to fetch tickets');

        const data = await res.json();

        if (!cancelled && data.items) {
          setTickets(data.items);
          setTotalPages(Math.ceil(data.totalItems / 10));
        }
      } catch (error) {
        console.error('Error fetching tickets:', error);
        if (!cancelled) toast.error('No se pudieron cargar los tickets');
      } finally {
        if (!cancelled) {
          setLoading(false);
          setIsInitialLoad(false);
        }
      }
    }
    
    fetchTickets();
    
    return () => { cancelled = true; };
  }, [page, activeTab, filters.status, filters.priority, filters.category, debouncedSearch, refreshTrigger]);

  const handleTakeTicket = async (ticketId: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/assign`, {
        method: 'POST',
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Error al tomar ticket');
      }

      toast.success('Ticket asignado', {
        description: 'El ticket ha sido asignado exitosamente',
      });
      
      refreshTickets();
    } catch (error) {
      toast.error('Error', {
        description: error instanceof Error ? error.message : 'Error al tomar ticket',
      });
    }
  };

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ new_status: newStatus }),
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Error al cambiar estado');
      }

      toast.success('Estado actualizado', {
        description: `El ticket ahora está en "${newStatus.replace('_', ' ')}"`,
      });
      
      refreshTickets();
    } catch (error) {
      toast.error('Error', {
        description: error instanceof Error ? error.message : 'Error al cambiar estado',
      });
    }
  };

  const handleReassign = async (ticketId: string, newAgentId: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/reassign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ new_agent_id: newAgentId }),
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Error al reasignar ticket');
      }

      toast.success('Ticket reasignado', {
        description: 'El ticket ha sido reasignado exitosamente',
      });
      
      refreshTickets();
    } catch (error) {
      toast.error('Error', {
        description: error instanceof Error ? error.message : 'Error al reasignar ticket',
      });
    }
  };

  const handlePriorityChange = async (ticketId: string, newPriority: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/priority`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ priority: newPriority }),
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Error al cambiar prioridad');
      }

      toast.success('Prioridad actualizada', {
        description: `La prioridad del ticket ahora es "${newPriority}"`,
      });
      
      refreshTickets();
    } catch (error) {
      toast.error('Error', {
        description: error instanceof Error ? error.message : 'Error al cambiar prioridad',
      });
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getAvailableTransitions = (currentStatus: string): string[] => {
    return validTransitions[currentStatus] || [];
  };

  const handleRowClick = (ticket: Ticket) => {
    router.push(`/tickets/${ticket.id}`);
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
      {/* Create button */}
      <div className="flex justify-end">
        <Button onClick={() => router.push('/tickets/new')}>
          Crear Nuevo Ticket
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b pb-2">
        <button
          onClick={() => setActiveTab('assigned')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'assigned'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          Mis Tickets
        </button>
        <button
          onClick={() => setActiveTab('department')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'department'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          Departamento
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          Todos
        </button>
      </div>

      {/* Filters */}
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

          {tickets.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">
                {activeTab === 'assigned' 
                  ? 'No tienes tickets asignados'
                  : activeTab === 'department'
                  ? 'No hay tickets sin asignar en tu departamento'
                  : 'No hay tickets'}
              </p>
            </div>
          ) : (
            <>
              {/* Table */}
              <div className="border rounded-lg overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ticket #</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Título</TableHead>
                      <TableHead>Asignado a</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Prioridad</TableHead>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Acciones</TableHead>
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
                        <TableCell>
                          {ticket.expand?.createdBy
                            ? `${ticket.expand.createdBy.firstName} ${ticket.expand.createdBy.lastName}`
                            : '-'}
                        </TableCell>
                        <TableCell>{ticket.title}</TableCell>
                        <TableCell>
                          {ticket.assignedTo 
                            ? ticket.expand?.assignedTo 
                              ? `${ticket.expand.assignedTo.firstName} ${ticket.expand.assignedTo.lastName}`
                              : 'Asignado'
                            : <Badge variant="outline" className="bg-purple-50 text-purple-700">Sin asignar</Badge>}
                        </TableCell>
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
                        <TableCell>{formatDate(ticket.createdAt)}</TableCell>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <TicketActions
                            ticket={ticket}
                            onTakeTicket={handleTakeTicket}
                            onStatusChange={handleStatusChange}
                            onReassign={handleReassign}
                            onPriorityChange={handlePriorityChange}
                            onRefresh={refreshTickets}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex justify-center gap-2 mt-4">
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