'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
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
  expand?: {
    createdBy?: { firstName: string; lastName: string };
    assignedTo?: { firstName: string; lastName: string };
    department?: { name: string };
  };
}

interface AgentTicketListProps {
  onSelectTicket?: (ticket: Ticket) => void;
  userRole?: 'cliente' | 'agente' | 'supervisor';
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
  const [userRole, setUserRole] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [priority, setPriority] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [filters, setFilters] = useState<TicketFiltersType>({});
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [userDepartmentId, setUserDepartmentId] = useState<string | undefined>(undefined);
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

  const refreshTickets = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.user?.role) {
          setUserRole(data.user.role);
        }
        if (data?.user?.department) {
          setUserDepartmentId(data.user.department);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [page, activeTab, status, priority, category, debouncedSearch, filters, refreshTrigger]);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('perPage', '10');
      params.set('view', activeTab);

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
      setTickets(data.items || []);
      setTotalPages(Math.ceil(data.totalItems / 10));
    } catch (error) {
      console.error('Error fetching tickets:', error);
      toast.error('No se pudieron cargar los tickets');
    } finally {
      setLoading(false);
    }
  };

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
      <div className="flex justify-end">
        <Button onClick={() => router.push('/tickets/new')}>
          Crear Nuevo Ticket
        </Button>
      </div>

      {userRole !== 'supervisor' && (
        <div className="flex gap-2 border-b pb-2">
          <button
            onClick={() => setActiveTab('assigned')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'assigned'
                ? 'bg-blue-600 text-white'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            Mis Tickets
          </button>
          <button
            onClick={() => setActiveTab('department')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'department'
                ? 'bg-blue-600 text-white'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            Departamento
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            Todos
          </button>
        </div>
      )}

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
          showAgentFilter={userRole === 'supervisor' || userRole === 'agente'}
          userDepartmentId={userDepartmentId}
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
        <div className="text-center py-12">
          <p className="text-muted-foreground text-lg">
            {activeTab === 'assigned' 
              ? 'No tienes tickets asignados'
              : activeTab === 'department'
              ? 'No hay tickets sin asignar en tu departamento'
              : 'No hay tickets'}
          </p>
        </div>
      ) : (
        <>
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
                    className="cursor-pointer hover:bg-muted/50"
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
