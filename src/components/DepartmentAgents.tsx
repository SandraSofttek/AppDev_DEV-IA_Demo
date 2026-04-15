'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

interface Agent {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  active: boolean;
}

interface Department {
  id: string;
  name: string;
  description: string;
  contactEmail: string;
  active: boolean;
}

interface DepartmentAgentsProps {
  department: Department;
  onClose: () => void;
  onUpdate?: () => void;
}

export function DepartmentAgents({ department, onClose, onUpdate }: DepartmentAgentsProps) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAssign, setShowAssign] = useState(false);
  const [availableAgents, setAvailableAgents] = useState<Agent[]>([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);

  useEffect(() => {
    fetchAgents();
  }, [department.id]);

  const fetchAgents = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/departments/${department.id}/agents`, {
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error('Error al cargar agentes');
      }
      const data = await res.json();
      setAgents(data.items || []);
    } catch (err) {
      console.error('Error fetching agents:', err);
      setError('Error al cargar agentes');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableAgents = async () => {
    setLoadingAvailable(true);
    try {
      const res = await fetch('/api/users?role=agente', {
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error('Error al cargar agentes disponibles');
      }
      const data = await res.json();
      const assignedIds = agents.map(a => a.id);
      setAvailableAgents((data.items || []).filter((a: Agent) => !assignedIds.includes(a.id)));
    } catch (err) {
      console.error('Error fetching available agents:', err);
    } finally {
      setLoadingAvailable(false);
    }
  };

  const handleAssign = async (agentId: string) => {
    try {
      const res = await fetch(`/api/departments/${department.id}/agents`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Error al asignar agente');
        return;
      }

      setShowAssign(false);
      fetchAgents();
      onUpdate?.();
    } catch (err) {
      console.error('Error assigning agent:', err);
      alert('Error al asignar agente');
    }
  };

  const handleUnassign = async (agentId: string, agentName: string) => {
    if (!confirm(`¿Desasignar a ${agentName} de este departamento?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/departments/${department.id}/agents`, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Error al desasignar agente');
        return;
      }

      fetchAgents();
      onUpdate?.();
    } catch (err) {
      console.error('Error unassigning agent:', err);
      alert('Error al desasignar agente');
    }
  };

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Agentes - {department.name}</DialogTitle>
          <DialogDescription>
            Gestiona los agentes asignados a este departamento
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">
            {error}
          </div>
        )}

        <div className="py-4">
          {loading ? (
            <p className="text-center text-muted-foreground">Cargando agentes...</p>
          ) : agents.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              No hay agentes asignados a este departamento
            </p>
          ) : (
            <div className="space-y-2">
              {agents.map((agent) => (
                <div key={agent.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">
                      {agent.firstName} {agent.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">{agent.email}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleUnassign(agent.id, `${agent.firstName} ${agent.lastName}`)}
                  >
                    Desasignar
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-between items-center border-t pt-4">
          {showAssign ? (
            <div className="flex-1">
              <Label className="mb-2 block">Seleccionar agente</Label>
              {loadingAvailable ? (
                <p className="text-sm text-muted-foreground">Cargando...</p>
              ) : availableAgents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay agentes disponibles</p>
              ) : (
                <div className="space-y-2 max-h-[200px] overflow-y-auto">
                  {availableAgents.map((agent) => (
                    <div
                      key={agent.id}
                      className="flex items-center justify-between p-2 border rounded cursor-pointer hover:bg-gray-50"
                      onClick={() => handleAssign(agent.id)}
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {agent.firstName} {agent.lastName}
                        </p>
                        <p className="text-xs text-muted-foreground">{agent.email}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => setShowAssign(false)}
              >
                Cancelar
              </Button>
            </div>
          ) : (
            <>
              <Button onClick={() => { fetchAvailableAgents(); setShowAssign(true); }}>
                Asignar Agente
              </Button>
              <Button variant="outline" onClick={onClose}>
                Cerrar
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
