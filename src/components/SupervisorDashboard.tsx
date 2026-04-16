'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface MetricsData {
  ticketsByStatus: Record<string, number>;
  ticketsByPriority: Record<string, number>;
  averageResolutionHours: number;
}

interface AgentWorkload {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  assignedCount: number;
  openCount: number;
  resolvedCount: number;
  resolutionRate: number;
}

interface OldTicket {
  id: string;
  ticketNumber: string;
  title: string;
  status: string;
  priority: string;
  createdAt: string;
  assignedTo: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
}

const statusColors: Record<string, string> = {
  nuevo: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-100',
  en_proceso: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-100',
  en_espera: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-100',
  resuelto: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-100',
  cerrado: 'bg-muted text-muted-foreground',
};

const priorityColors: Record<string, string> = {
  baja: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-100',
  media: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-100',
  alta: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-100',
  critica: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-100',
};

export function SupervisorDashboard() {
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [agentWorkload, setAgentWorkload] = useState<AgentWorkload[]>([]);
  const [oldTickets, setOldTickets] = useState<OldTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMetrics();
    fetchAgentWorkload();
    fetchOldTickets();
  }, []);

  const fetchMetrics = async () => {
    try {
      const res = await fetch('/api/dashboard/metrics', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch metrics');
      const data = await res.json();
      setMetrics(data);
    } catch (err) {
      console.error('Error fetching metrics:', err);
    }
  };

  const fetchAgentWorkload = async () => {
    try {
      const res = await fetch('/api/dashboard/agent-workload', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch workload');
      const data = await res.json();
      setAgentWorkload(data.items || []);
    } catch (err) {
      console.error('Error fetching workload:', err);
    }
  };

  const fetchOldTickets = async () => {
    try {
      const res = await fetch('/api/dashboard/old-tickets', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch old tickets');
      const data = await res.json();
      setOldTickets(data.items || []);
    } catch (err) {
      console.error('Error fetching old tickets:', err);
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

  const formatHours = (hours: number) => {
    if (hours < 24) {
      return `${Math.round(hours)}h`;
    }
    const days = Math.round(hours / 24);
    return `${days}d`;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Status cards skeleton */}
        <div className="grid grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        {/* More skeletons */}
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 text-lg">{error}</p>
      </div>
    );
  }

  const statusOrder = ['nuevo', 'en_proceso', 'en_espera', 'resuelto', 'cerrado'];

  return (
    <div className="space-y-6">
      {/* Section 1: Status Cards */}
      <div className="grid grid-cols-5 gap-4">
        {statusOrder.map((status) => (
          <Card key={status} className="text-center">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-normal text-muted-foreground capitalize">
                {status.replace('_', ' ')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {metrics?.ticketsByStatus?.[status] || 0}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Section 2: Priority Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Distribución por Prioridad</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 flex-wrap">
            {['baja', 'media', 'alta', 'critica'].map((priority) => (
              <div key={priority} className="flex items-center gap-2">
                <Badge className={priorityColors[priority]}>
                  {priority}: {metrics?.ticketsByPriority?.[priority] || 0}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Agent Workload Table */}
      <Card>
        <CardHeader>
          <CardTitle>Carga de Trabajo por Agente</CardTitle>
        </CardHeader>
        <CardContent>
          {agentWorkload.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No hay agentes</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Agente</TableHead>
                    <TableHead>Asignados</TableHead>
                    <TableHead>Abiertos</TableHead>
                    <TableHead>Resueltos</TableHead>
                    <TableHead>Tasa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agentWorkload.map((agent) => (
                    <TableRow key={agent.id}>
                      <TableCell className="font-medium">
                        {agent.firstName} {agent.lastName}
                      </TableCell>
                      <TableCell>{agent.assignedCount}</TableCell>
                      <TableCell>{agent.openCount}</TableCell>
                      <TableCell>{agent.resolvedCount}</TableCell>
                      <TableCell>
                        <Badge className={agent.resolutionRate >= 70 ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-100' : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-100'}>
                          {agent.resolutionRate}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section 4: Average Resolution Time */}
      <Card>
        <CardHeader>
          <CardTitle>Tiempo Promedio de Resolución</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold">
            {formatHours(metrics?.averageResolutionHours || 0)}
          </div>
        </CardContent>
      </Card>

      {/* Section 5: Old Tickets */}
      <Card>
        <CardHeader>
          <CardTitle>Tickets Abiertos &gt; 7 Días</CardTitle>
        </CardHeader>
        <CardContent>
          {oldTickets.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">
              No hay tickets abiertos antiguos
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ticket</TableHead>
                    <TableHead>Título</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Prioridad</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Agente</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {oldTickets.map((ticket) => (
                    <TableRow key={ticket.id}>
                      <TableCell className="font-medium">
                        <Link
                          href={`/tickets/${ticket.id}`}
                          className="hover:underline text-primary"
                        >
                          {ticket.ticketNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {ticket.title}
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
                      <TableCell>
                        {ticket.assignedTo
                          ? `${ticket.assignedTo.firstName} ${ticket.assignedTo.lastName}`
                          : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}