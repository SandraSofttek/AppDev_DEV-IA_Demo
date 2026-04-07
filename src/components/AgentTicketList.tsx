'use client';

import { useState, useEffect } from 'react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  nuevo: ['en_proceso', 'cerrado'],
  en_proceso: ['nuevo', 'en_espera', 'resuelto'],
  en_espera: ['en_proceso', 'resuelto'],
  resuelto: ['cerrado', 'reabierto'],
  reabierto: ['en_proceso', 'resuelto', 'cerrado'],
  cerrado: [],
};

export function AgentTicketList({ onSelectTicket }: AgentTicketListProps) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState('assigned');
  const [filters, setFilters] = useState({
    priority: '' as string,
    category: '' as string,
    assignedAgent: '' as string,
  });

  useEffect(() => {
    fetchTickets();
  }, [page, activeTab, filters]);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('perPage', '10');
      params.set('view', activeTab);
      
      if (filters.priority) params.set('priority', filters.priority);
      if (filters.category) params.set('category', filters.category);
      if (filters.assignedAgent) params.set('assignedTo', filters.assignedAgent);

      const res = await fetch(`/api/tickets?${params}`);
      const data = await res.json();
      
      if (data.items) {
        setTickets(data.items);
        setTotalPages(Math.ceil(data.totalItems / 10));
      }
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
      
      fetchTickets();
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
        body: JSON.stringify({ new_status: newStatus }),
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Error al cambiar estado');
      }

      toast.success('Estado actualizado', {
        description: `El ticket ahora está en "${newStatus.replace('_', ' ')}"`,
      });
      
      fetchTickets();
    } catch (error) {
      toast.error('Error', {
        description: error instanceof Error ? error.message : 'Error al cambiar estado',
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
    if (onSelectTicket) {
      onSelectTicket(ticket);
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
      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="assigned">Mis Tickets</TabsTrigger>
          <TabsTrigger value="department">Departamento</TabsTrigger>
          <TabsTrigger value="all">Todos</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab}>
          {/* Filters */}
          <div className="flex gap-4 flex-wrap mb-4">
            <Select
              value={filters.priority || ''}
              onValueChange={(value) => setFilters({ ...filters, priority: value || '' })}
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Prioridad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Todas</SelectItem>
                <SelectItem value="baja">Baja</SelectItem>
                <SelectItem value="media">Media</SelectItem>
                <SelectItem value="alta">Alta</SelectItem>
                <SelectItem value="critica">Crítica</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.category || ''}
              onValueChange={(value) => setFilters({ ...filters, category: value || '' })}
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Todas</SelectItem>
                <SelectItem value="hardware">Hardware</SelectItem>
                <SelectItem value="software">Software</SelectItem>
                <SelectItem value="red">Red</SelectItem>
                <SelectItem value="otro">Otro</SelectItem>
              </SelectContent>
            </Select>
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
                          {ticket.expand?.client 
                            ? `${ticket.expand.client.firstName} ${ticket.expand.client.lastName}`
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
                            onRefresh={fetchTickets}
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
        </TabsContent>
      </Tabs>
    </div>
  );
}