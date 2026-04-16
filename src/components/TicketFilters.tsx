'use client';

import { useState, useEffect } from 'react';
import { Calendar, Building2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface TicketFilters {
  department?: string;
  dateFrom?: string;
  dateTo?: string;
  assignedAgent?: string;
}

interface Department {
  id: string;
  name: string;
  active?: boolean;
}

interface Agent {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

interface TicketFiltersProps {
  filters: TicketFilters;
  onChange: (filters: TicketFilters) => void;
  showAgentFilter: boolean;
  userDepartmentId?: string;
}

export function TicketFilters({
  filters,
  onChange,
  showAgentFilter,
  userDepartmentId,
}: TicketFiltersProps) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);

  useEffect(() => {
    fetchDepartments();
    if (showAgentFilter) {
      fetchAgents();
    }
  }, [showAgentFilter]);

  const selectedDepartment = departments.find(d => d.id === filters.department);
  const selectedAgent = agents.find(a => a.id === filters.assignedAgent);

  const fetchDepartments = async () => {
    try {
      const res = await fetch('/api/departments', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (data.items) {
          setDepartments(data.items.filter((d: Department) => d.active !== false));
        }
      }
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const fetchAgents = async () => {
    try {
      const params = new URLSearchParams();
      if (userDepartmentId) {
        params.set('department', userDepartmentId);
      }
      const res = await fetch(`/api/users?${params}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (data.items) {
          setAgents(data.items.filter((u: Agent) => u.firstName));
        }
      }
    } catch (error) {
      console.error('Error fetching agents:', error);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="space-y-1">
        <Label htmlFor="department" className="text-xs text-muted-foreground">
          <Building2 className="size-3 inline mr-1" />
          Departamento
        </Label>
        <Select
          value={filters.department || 'all'}
          onValueChange={(value) => onChange({ ...filters, department: value === 'all' ? undefined : (value || undefined) })}
        >
          <SelectTrigger id="department" className="h-9">
            <SelectValue>{selectedDepartment?.name || 'Todos'}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {departments.map((dept) => (
              <SelectItem key={dept.id} value={dept.id}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label htmlFor="dateFrom" className="text-xs text-muted-foreground">
          <Calendar className="size-3 inline mr-1" />
          Fecha desde
        </Label>
        <Input
          id="dateFrom"
          type="date"
          className="h-9"
          value={filters.dateFrom || ''}
          onChange={(e) => onChange({ ...filters, dateFrom: e.target.value || undefined })}
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor="dateTo" className="text-xs text-muted-foreground">
          <Calendar className="size-3 inline mr-1" />
          Fecha hasta
        </Label>
        <Input
          id="dateTo"
          type="date"
          className="h-9"
          value={filters.dateTo || ''}
          onChange={(e) => onChange({ ...filters, dateTo: e.target.value || undefined })}
        />
      </div>

      {showAgentFilter && (
        <div className="space-y-1">
          <Label htmlFor="agent" className="text-xs text-muted-foreground">
            Agente
          </Label>
          <Select
            value={filters.assignedAgent || 'all'}
            onValueChange={(value) => onChange({ ...filters, assignedAgent: value === 'all' ? undefined : (value || undefined) })}
          >
            <SelectTrigger id="agent" className="h-9">
              <SelectValue>{selectedAgent ? `${selectedAgent.firstName} ${selectedAgent.lastName}` : 'Todos'}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {agents.map((agent) => (
                <SelectItem key={agent.id} value={agent.id}>
                  {agent.firstName} {agent.lastName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
