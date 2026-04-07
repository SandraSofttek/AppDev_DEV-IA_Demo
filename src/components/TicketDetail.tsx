'use client';

import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface TicketDetailProps {
  ticketId: string;
  onClose?: () => void;
}

interface Ticket {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  expand?: {
    department?: { name: string };
    client?: { firstName: string; lastName: string; email: string };
    assignedTo?: { firstName: string; lastName: string };
  };
}

interface Comment {
  id: string;
  content: string;
  esInterno: boolean;
  createdAt: string;
  expand?: {
    author?: { firstName: string; lastName: string };
  };
}

interface History {
  id: string;
  action: string;
  oldValue: string;
  newValue: string;
  createdAt: string;
  expand?: {
    user?: { firstName: string; lastName: string };
  };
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

export function TicketDetail({ ticketId, onClose }: TicketDetailProps) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showInternal, setShowInternal] = useState(false);

  useEffect(() => {
    fetchTicketDetails();
  }, [ticketId]);

  const fetchTicketDetails = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`);
      if (res.ok) {
        const data = await res.json();
        setTicket(data);
        setComments(data.comments || []);
        setHistory(data.history || []);
      }
    } catch (error) {
      console.error('Error fetching ticket:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/tickets/${ticketId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment }),
      });

      if (res.ok) {
        setNewComment('');
        fetchTicketDetails(); // Refresh comments
      }
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return <div className="p-4">Cargando...</div>;
  }

  if (!ticket) {
    return <div className="p-4">Ticket no encontrado</div>;
  }

  const filteredComments = showInternal 
    ? comments 
    : comments.filter(c => !c.esInterno);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold">{ticket.title}</h2>
          <p className="text-gray-500">{ticket.ticketNumber}</p>
        </div>
        {onClose && (
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        )}
      </div>

      {/* Status and Priority */}
      <div className="flex gap-4">
        <div>
          <span className="text-sm text-gray-500">Estado: </span>
          <Badge className={statusColors[ticket.status]}>
            {ticket.status.replace('_', ' ')}
          </Badge>
        </div>
        <div>
          <span className="text-sm text-gray-500">Prioridad: </span>
          <Badge className={priorityColors[ticket.priority]}>
            {ticket.priority}
          </Badge>
        </div>
        <div>
          <span className="text-sm text-gray-500">Categoría: </span>
          <span className="capitalize">{ticket.category}</span>
        </div>
      </div>

      {/* Description */}
      <div>
        <h3 className="font-semibold mb-2">Descripción</h3>
        <p className="whitespace-pre-wrap">{ticket.description}</p>
      </div>

      {/* Details */}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-gray-500">Departamento: </span>
          <span>{ticket.expand?.department?.name}</span>
        </div>
        <div>
          <span className="text-gray-500">Cliente: </span>
          <span>{ticket.expand?.client?.firstName} {ticket.expand?.client?.lastName}</span>
        </div>
        {ticket.expand?.assignedTo && (
          <div>
            <span className="text-gray-500">Asignado a: </span>
            <span>{ticket.expand.assignedTo.firstName} {ticket.expand.assignedTo.lastName}</span>
          </div>
        )}
        <div>
          <span className="text-gray-500">Creado: </span>
          <span>{formatDate(ticket.createdAt)}</span>
        </div>
      </div>

      {/* Comments */}
      <div>
        <h3 className="font-semibold mb-4">Comentarios</h3>
        
        {/* Add comment */}
        <div className="mb-4">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Agregar un comentario..."
            rows={3}
          />
          <Button 
            onClick={handleAddComment} 
            disabled={submitting || !newComment.trim()}
            className="mt-2"
          >
            {submitting ? 'Enviando...' : 'Enviar Comentario'}
          </Button>
        </div>

        {/* Toggle internal comments */}
        <div className="mb-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showInternal}
              onChange={(e) => setShowInternal(e.target.checked)}
            />
            Ver comentarios internos
          </label>
        </div>

        {/* Comment list */}
        {filteredComments.length === 0 ? (
          <p className="text-gray-500">No hay comentarios</p>
        ) : (
          <div className="space-y-4">
            {filteredComments.map((comment) => (
              <div key={comment.id} className="border rounded p-4">
                <div className="flex justify-between items-start mb-2">
                  <div className="font-medium">
                    {comment.expand?.author?.firstName} {comment.expand?.author?.lastName}
                  </div>
                  {comment.esInterno && (
                    <Badge className="bg-yellow-100 text-yellow-800">
                      Interno
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-gray-600">{comment.content}</p>
                <p className="text-xs text-gray-400 mt-2">
                  {formatDate(comment.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* History */}
      <div>
        <h3 className="font-semibold mb-4">Historial de Cambios</h3>
        
        {history.length === 0 ? (
          <p className="text-gray-500">No hay cambios registrados</p>
        ) : (
          <div className="space-y-2">
            {history.map((item) => (
              <div key={item.id} className="text-sm border-l-2 border-gray-200 pl-4">
                <div className="font-medium">
                  {item.action === 'estado_changed' && 'Cambio de estado'}
                  {item.action === 'priority_changed' && 'Cambio de prioridad'}
                  {item.action === 'assigned' && 'Asignación'}
                </div>
                <p className="text-gray-600">
                  {item.oldValue || '(ninguno)'} → {item.newValue}
                </p>
                <p className="text-xs text-gray-400">
                  {item.expand?.user?.firstName} {item.expand?.user?.lastName} - {formatDate(item.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
