'use client';

import { useState, useEffect } from 'react';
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
import { DepartmentForm } from './DepartmentForm';
import { DepartmentAgents } from './DepartmentAgents';

interface Department {
  id: string;
  name: string;
  description: string;
  contactEmail: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

const statusColors: Record<string, string> = {
  true: 'bg-green-100 text-green-800',
  false: 'bg-red-100 text-red-800',
};

export function DepartmentList() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [showAgentsFor, setShowAgentsFor] = useState<Department | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDepartments();
  }, [filter]);

  const fetchDepartments = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filter !== 'all') {
        params.set('active', filter === 'active' ? 'true' : 'false');
      }

      const res = await fetch(`/api/departments?${params}`, { credentials: 'include' });
      if (!res.ok) {
        if (res.status === 401) {
          window.location.replace('/');
          return;
        }
        if (res.status === 403) {
          setError('No tienes permiso para ver departamentos');
          return;
        }
        throw new Error('Failed to fetch departments');
      }
      const data = await res.json();
      setDepartments(data.items || []);
    } catch (err) {
      console.error('Error fetching departments:', err);
      setError('Error al cargar departamentos');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingDepartment(null);
    setShowForm(true);
  };

  const handleEdit = (dept: Department) => {
    setEditingDepartment(dept);
    setShowForm(true);
  };

  const handleDeactivate = async (dept: Department) => {
    if (!confirm(`¿Estás seguro de desactivar el departamento "${dept.name}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/departments/${dept.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Error al desactivar departamento');
        return;
      }

      alert('Departamento desactivado correctamente');
      fetchDepartments();
    } catch (err) {
      console.error('Error deactivating department:', err);
      alert('Error al desactivar departamento');
    }
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingDepartment(null);
    fetchDepartments();
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const showFilters = () => (
    <div className="flex gap-2 flex-wrap border p-3 rounded-lg bg-gray-50 mb-4">
      <select
        className="border rounded px-3 py-2 min-w-[140px]"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      >
        <option value="all">Estado: Todos</option>
        <option value="active">Activos</option>
        <option value="inactive">Inactivos</option>
      </select>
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

  if (error) {
    return (
      <div className="space-y-4">
        {showFilters()}
        <div className="text-center py-12 border rounded-lg">
          <p className="text-red-500 text-lg">{error}</p>
        </div>
      </div>
    );
  }

  if (departments.length === 0) {
    return (
      <div className="space-y-4">
        {showFilters()}
        <div className="flex justify-end">
          <Button onClick={handleCreate}>Crear Departamento</Button>
        </div>
        <div className="text-center py-12 border rounded-lg">
          <p className="text-muted-foreground text-lg">No hay departamentos</p>
          <Button onClick={handleCreate} className="mt-4">
            Crear tu primer departamento
          </Button>
        </div>
        {showForm && (
          <DepartmentForm
            department={editingDepartment}
            onSuccess={handleFormSuccess}
            onCancel={() => {
              setShowForm(false);
              setEditingDepartment(null);
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {showFilters()}

      <div className="flex justify-end">
        <Button onClick={handleCreate}>Crear Departamento</Button>
      </div>

      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Correo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {departments.map((dept) => (
              <TableRow key={dept.id}>
                <TableCell className="font-medium">{dept.name}</TableCell>
                <TableCell className="max-w-[200px] truncate">
                  {dept.description || '-'}
                </TableCell>
                <TableCell>{dept.contactEmail || '-'}</TableCell>
                <TableCell>
                  <Badge className={statusColors[String(dept.active)]}>
                    {dept.active ? 'Activo' : 'Inactivo'}
                  </Badge>
                </TableCell>
                <TableCell>{formatDate(dept.createdAt)}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(dept)}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowAgentsFor(dept)}
                    >
                      Ver Agentes
                    </Button>
                    {dept.active && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeactivate(dept)}
                      >
                        Desactivar
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {showForm && (
        <DepartmentForm
          department={editingDepartment}
          onSuccess={handleFormSuccess}
          onCancel={() => {
            setShowForm(false);
            setEditingDepartment(null);
          }}
        />
      )}

      {showAgentsFor && (
        <DepartmentAgents
          department={showAgentsFor}
          onClose={() => setShowAgentsFor(null)}
          onUpdate={fetchDepartments}
        />
      )}
    </div>
  );
}