'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface TicketDetailProps {
  ticketId: string;
  onClose?: () => void;
}

interface Attachment {
  filename: string;
  url: string;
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
  departmentName?: string;
  attachments?: Attachment[];
  expand?: {
    client?: { firstName: string; lastName: string; email: string };
    createdBy?: { firstName: string; lastName: string };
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
  fieldChanged: string;
  oldValue: string;
  newValue: string;
  createdAt: string;
  expand?: {
    changedBy?: { firstName: string; lastName: string };
  };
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

export function TicketDetail({ ticketId, onClose }: TicketDetailProps) {
  const router = useRouter();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showInternal, setShowInternal] = useState(false);
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [userRole, setUserRole] = useState<string>('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchTicketDetails();
    fetchUserRole();
  }, [ticketId]);

  const fetchUserRole = async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setUserRole(data.user?.role || data.role || '');
      }
    } catch (error) {
      console.error('Error fetching user role:', error);
    }
  };

  const handleDeleteTicket = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        if (onClose) {
          onClose();
        } else {
          router.push('/');
        }
      }
    } catch (error) {
      console.error('Error deleting ticket:', error);
    } finally {
      setDeleting(false);
    }
  };

  const fetchTicketDetails = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, { credentials: 'include' });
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
        credentials: 'include',
        body: JSON.stringify({ content: newComment, isInternal: isInternalComment }),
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
    if (!dateStr) return 'Fecha no disponible';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'Fecha no válida';
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const canDelete = userRole === 'agente' || userRole === 'supervisor' ||
    (userRole === 'cliente' && ticket?.status === 'nuevo');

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
          <p className="text-muted-foreground">{ticket.ticketNumber}</p>
        </div>
        <div className="flex gap-2">
          {onClose && (
            <Button variant="outline" onClick={onClose}>
              Cerrar
            </Button>
          )}
          {canDelete && (
            <Button 
              variant="destructive" 
              disabled={deleting}
              onClick={() => {
                if (window.confirm('¿Estás seguro de eliminar este ticket? Esta acción no se puede deshacer.')) {
                  handleDeleteTicket();
                }
              }}
            >
              {deleting ? 'Eliminando...' : 'Eliminar'}
            </Button>
          )}
        </div>
      </div>

      {/* Status and Priority */}
      <div className="flex gap-4">
        <div>
          <span className="text-sm text-muted-foreground">Estado: </span>
          <Badge className={statusColors[ticket.status]}>
            {ticket.status.replace('_', ' ')}
          </Badge>
        </div>
        <div>
          <span className="text-sm text-muted-foreground">Prioridad: </span>
          <Badge className={priorityColors[ticket.priority]}>
            {ticket.priority}
          </Badge>
        </div>
        <div>
          <span className="text-sm text-muted-foreground">Categoría: </span>
          <span className="capitalize">{ticket.category}</span>
        </div>
      </div>

      {/* Description */}
      <div>
        <h3 className="font-semibold mb-2">Descripción</h3>
        <p className="whitespace-pre-wrap">{ticket.description}</p>
      </div>

      {/* Attachments */}
      {ticket.attachments && ticket.attachments.length > 0 && (
        <div>
          <h3 className="font-semibold mb-2">Archivos Adjuntos</h3>
          <div className="space-y-2">
            {ticket.attachments.map((attachment) => (
              <div key={attachment.filename} className="flex items-center gap-2 p-2 border rounded hover:bg-gray-50">
                <svg className="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
                <a
                  href={attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm"
                >
                  {attachment.filename}
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No attachments message */}
      {(!ticket.attachments || ticket.attachments.length === 0) && (
        <div>
          <h3 className="font-semibold mb-2">Archivos Adjuntos</h3>
          <p className="text-muted-foreground text-sm">Sin archivos adjuntos</p>
        </div>
      )}

      {/* Details */}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-muted-foreground">Departamento: </span>
          <span>{ticket.departmentName || 'No asignado'}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Cliente: </span>
          <span>{ticket.expand?.createdBy?.firstName} {ticket.expand?.createdBy?.lastName}</span>
        </div>
        {ticket.expand?.assignedTo && (
          <div>
            <span className="text-muted-foreground">Asignado a: </span>
            <span>{ticket.expand.assignedTo.firstName} {ticket.expand.assignedTo.lastName}</span>
          </div>
        )}
        <div>
          <span className="text-muted-foreground">Creado: </span>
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
          {(userRole === 'agente' || userRole === 'supervisor') && (
            <label className="flex items-center gap-2 text-sm mt-2">
              <input
                type="checkbox"
                checked={isInternalComment}
                onChange={(e) => setIsInternalComment(e.target.checked)}
              />
              Comentario interno (no visible para el cliente)
            </label>
          )}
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
          <p className="text-muted-foreground">No hay comentarios</p>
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
                <p className="text-sm text-muted-foreground">{comment.content}</p>
                <p className="text-xs text-muted-foreground mt-2">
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
          <p className="text-muted-foreground">No hay cambios registrados</p>
        ) : (
          <div className="space-y-2">
            {history.map((item) => (
              <div key={item.id} className="text-sm border-l-2 border-gray-200 pl-4">
                <div className="font-medium">
                  {item.fieldChanged === 'status' && 'Cambio de estado'}
                  {item.fieldChanged === 'priority' && 'Cambio de prioridad'}
                  {item.fieldChanged === 'assignedTo' && 'Asignación'}
                </div>
                <p className="text-muted-foreground">
                  {item.oldValue || '(ninguno)'} → <strong>{item.newValue}</strong>
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.expand?.changedBy?.firstName} {item.expand?.changedBy?.lastName} • {formatDate(item.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
