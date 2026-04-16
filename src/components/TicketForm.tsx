'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface TicketFormProps {
  onSuccess?: () => void;
}

interface Department {
  id: string;
  name: string;
}

export function TicketForm({ onSuccess }: TicketFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [departmentName, setDepartmentName] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const res = await fetch('/api/departments', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (data.items) {
          setDepartments(data.items);
        }
      }
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title || title.length > 200) {
      setError('El título es requerido y debe tener máximo 200 caracteres');
      return;
    }
    if (!description) {
      setError('La descripción es requerida');
      return;
    }
    if (!category) {
      setError('La categoría es requerida');
      return;
    }
    if (!priority) {
      setError('La prioridad es requerida');
      return;
    }
    if (!departmentId) {
      setError('El departamento es requerido');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('priority', priority);
      formData.append('department', departmentId);

      // Add attachments (max 3)
      const filesToUpload = attachments.slice(0, 3);
      filesToUpload.forEach((file) => {
        formData.append('attachments', file);
      });

      const res = await fetch('/api/tickets', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Error al crear el ticket');
        return;
      }

      if (onSuccess) {
        onSuccess();
      } else {
        router.push(`/tickets/${data.id}`);
      }
    } catch {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Validate: max 3 files, max 5MB each
    const validFiles = files.filter(file => {
      if (attachments.length + file.size > 5 * 1024 * 1024) {
        setError('El archivo excede el límite de 5MB');
        return false;
      }
      if (!['image/png', 'image/jpeg', 'application/pdf', 'application/zip'].includes(file.type)) {
        setError('Tipo de archivo no permitido');
        return false;
      }
      return true;
    });

    setAttachments([...attachments, ...validFiles].slice(0, 3));
  };

  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="title">Título *</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título del ticket (máximo 200 caracteres)"
          maxLength={200}
          required
        />
        <p className="text-sm text-muted-foreground">{title.length}/200</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descripción *</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe el problema detalladamente..."
          rows={5}
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="category">Categoría *</Label>
          <Select value={category} onValueChange={(value) => setCategory(value || '')} required>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona una categoría" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hardware">Hardware</SelectItem>
              <SelectItem value="software">Software</SelectItem>
              <SelectItem value="red">Red</SelectItem>
              <SelectItem value="otros">Otros</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="priority">Prioridad *</Label>
          <Select value={priority} onValueChange={(value) => setPriority(value || '')} required>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona la prioridad" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="baja">Baja</SelectItem>
              <SelectItem value="media">Media</SelectItem>
              <SelectItem value="alta">Alta</SelectItem>
              <SelectItem value="critica">Crítica</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="department">Departamento *</Label>
        <Select 
          value={departmentId} 
          onValueChange={(value) => {
            setDepartmentId(value || '');
            const selectedDept = departments.find(d => d.id === value);
            setDepartmentName(selectedDept?.name || '');
          }} 
          required
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecciona un departamento">
              {departmentName || 'Selecciona un departamento'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {departments.map((dept) => (
              <SelectItem key={dept.id} value={dept.id}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="attachments">Archivos adjuntos</Label>
        <Input
          id="attachments"
          type="file"
          multiple
          accept=".png,.jpg,.jpeg,.pdf,.zip"
          onChange={handleFileChange}
        />
        <p className="text-sm text-muted-foreground">
          Máximo 3 archivos, 5MB cada uno. Tipos: PNG, JPEG, PDF, ZIP
        </p>
        
        {attachments.length > 0 && (
          <ul className="mt-2 space-y-1">
            {attachments.map((file, index) => (
              <li key={index} className="flex items-center justify-between text-sm">
                <span>{file.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeAttachment(index)}
                >
                  ✕
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? 'Creando...' : 'Crear Ticket'}
      </Button>
    </form>
  );
}
