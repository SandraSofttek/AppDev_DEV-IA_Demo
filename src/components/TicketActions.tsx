'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserPlusIcon, ArrowUpDownIcon, MoreHorizontalIcon } from 'lucide-react';

interface Ticket {
  id: string;
  ticketNumber: string;
  title: string;
  status: string;
  priority: string;
  category: string;
  assignedTo?: string;
  expand?: {
    assignedTo?: { firstName: string; lastName: string };
  };
}

interface Agent {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
}

interface TicketActionsProps {
  ticket: Ticket;
  onTakeTicket?: (ticketId: string) => void;
  onStatusChange?: (ticketId: string, newStatus: string) => void;
  onReassign?: (ticketId: string, newAgentId: string) => void;
  onPriorityChange?: (ticketId: string, newPriority: string) => void;
  onRefresh?: () => void;
}

const validTransitions: Record<string, string[]> = {
  nuevo: ['en_proceso'],
  en_proceso: ['en_espera', 'resuelto'],
  en_espera: ['en_proceso'],
  resuelto: ['cerrado', 'reabierto'],
  reabierto: ['en_proceso'],
  cerrado: [],
};

const statusLabels: Record<string, string> = {
  nuevo: 'Nuevo',
  en_proceso: 'En Proceso',
  en_espera: 'En Espera',
  resuelto: 'Resuelto',
  reabierto: 'Reabierto',
  cerrado: 'Cerrado',
};

export function TicketActions({ 
  ticket, 
  onTakeTicket, 
  onStatusChange, 
  onReassign,
  onPriorityChange,
  onRefresh 
}: TicketActionsProps) {
  const [reassignDialogOpen, setReassignDialogOpen] = useState(false);
  const [priorityDialogOpen, setPriorityDialogOpen] = useState(false);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState('' as string);
  const [selectedPriority, setSelectedPriority] = useState(ticket.priority);
  const [loadingAgents, setLoadingAgents] = useState(false);

  const availableTransitions = validTransitions[ticket.status] || [];

  // Fetch agents for reassignment
  const fetchAgents = async () => {
    setLoadingAgents(true);
    try {
      const res = await fetch('/api/agents', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        const agentsList = data.items || data || [];
        const filteredAgents = agentsList
          .filter((agent: Agent) => agent.id !== ticket.assignedTo)
          .map((agent: Agent) => ({
            id: agent.id,
            firstName: agent.firstName || agent.first_name || '',
            lastName: agent.lastName || agent.last_name || '',
            email: agent.email || '',
          }));
        setAgents(filteredAgents);
      }
    } catch (error) {
      console.error('Error fetching agents:', error);
    } finally {
      setLoadingAgents(false);
    }
  };

  const handleReassignClick = async () => {
    await fetchAgents();
    setReassignDialogOpen(true);
  };

  const handleReassign = async () => {
    if (!selectedAgentId) {
      toast.error('Error', { description: 'Selecciona un agente' });
      return;
    }

    try {
      const res = await fetch(`/api/tickets/${ticket.id}/reassign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_agent_id: selectedAgentId }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Error al reasignar');
      }

      toast.success('Ticket reasignado', {
        description: 'El ticket ha sido reasignado exitosamente',
      });

      setReassignDialogOpen(false);
      onRefresh?.();
    } catch (error) {
      toast.error('Error', {
        description: error instanceof Error ? error.message : 'Error al reasignar ticket',
      });
    }
  };

  const handlePriorityChange = async () => {
    if (selectedPriority === ticket.priority) {
      setPriorityDialogOpen(false);
      return;
    }

    try {
      const res = await fetch(`/api/tickets/${ticket.id}/priority`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_priority: selectedPriority }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Error al cambiar prioridad');
      }

      toast.success('Prioridad actualizada', {
        description: `La prioridad del ticket es ahora ${selectedPriority}`,
      });

      setPriorityDialogOpen(false);
      onRefresh?.();
    } catch (error) {
      toast.error('Error', {
        description: error instanceof Error ? error.message : 'Error al cambiar prioridad',
      });
    }
  };

  const handleTakeTicketClick = () => {
    onTakeTicket?.(ticket.id);
  };

  const handleStatusChangeClick = (newStatus: string) => {
    onStatusChange?.(ticket.id, newStatus);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <MoreHorizontalIcon className="h-4 w-4" />
          </Button>
        } />
        <DropdownMenuContent align="end">
          {/* Take ticket button - only show for unassigned tickets */}
          {!ticket.assignedTo && onTakeTicket && (
            <DropdownMenuItem onClick={handleTakeTicketClick}>
              <UserPlusIcon className="mr-2 h-4 w-4" />
              Tomar Ticket
            </DropdownMenuItem>
          )}

          {/* Status transition - only if there are valid transitions */}
          {availableTransitions.length > 0 && onStatusChange && (
            <>
              <DropdownMenuItem disabled className="font-medium">
                Cambiar Estado
              </DropdownMenuItem>
              {availableTransitions.map((status) => (
                <DropdownMenuItem
                  key={status}
                  onClick={() => handleStatusChangeClick(status)}
                >
                  → {statusLabels[status]}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
            </>
          )}

          {/* Reassign - only if ticket is assigned */}
          {ticket.assignedTo && onReassign && (
            <DropdownMenuItem onClick={handleReassignClick}>
              <ArrowUpDownIcon className="mr-2 h-4 w-4" />
              Reasignar
            </DropdownMenuItem>
          )}

          {/* Priority change - always available */}
          {onPriorityChange && (
            <DropdownMenuItem onClick={() => setPriorityDialogOpen(true)}>
              Cambiar Prioridad
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Reassign Dialog */}
      <Dialog open={reassignDialogOpen} onOpenChange={setReassignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reasignar Ticket</DialogTitle>
            <DialogDescription>
              Selecciona un nuevo agente para este ticket. Solo puedes reasignar a agentes del mismo departamento.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {loadingAgents ? (
              <p>Cargando agentes...</p>
            ) : agents.length === 0 ? (
              <p className="text-muted-foreground">No hay agentes disponibles para reasignar</p>
            ) : (
              <Select
                value={selectedAgentId}
                onValueChange={(value) => setSelectedAgentId(value || '')}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar agente">
                    {selectedAgentId ? agents.find(a => a.id === selectedAgentId)?.firstName + ' ' + agents.find(a => a.id === selectedAgentId)?.lastName : 'Seleccionar agente'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {agents.map((agent) => (
                    <SelectItem key={agent.id} value={agent.id}>
                      {agent.firstName} {agent.lastName} ({agent.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReassignDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleReassign} disabled={!selectedAgentId}>
              Reasignar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Priority Change Dialog */}
      <Dialog open={priorityDialogOpen} onOpenChange={setPriorityDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambiar Prioridad</DialogTitle>
            <DialogDescription>
              Selecciona la nueva prioridad para este ticket.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select
              value={selectedPriority}
              onValueChange={(value) => setSelectedPriority(value || 'media')}
            >
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar prioridad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="baja">Baja</SelectItem>
                <SelectItem value="media">Media</SelectItem>
                <SelectItem value="alta">Alta</SelectItem>
                <SelectItem value="critica">Crítica</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPriorityDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handlePriorityChange}>
              Cambiar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}