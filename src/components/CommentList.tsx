'use client';

import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface CommentListProps {
  ticketId: string;
  userRole?: 'cliente' | 'agente' | 'supervisor';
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

export function CommentList({ ticketId, userRole = 'cliente' }: CommentListProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showInternal, setShowInternal] = useState(false);

  useEffect(() => {
    fetchComments();
  }, [ticketId]);

  const fetchComments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tickets/${ticketId}/comments`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setComments(data.items || []);
      }
    } catch (error) {
      console.error('Error fetching comments:', error);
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
        body: JSON.stringify({ content: newComment, isInternal }),
      });

      if (res.ok) {
        setNewComment('');
        setIsInternal(false);
        fetchComments();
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

  const canShowInternal = userRole === 'agente' || userRole === 'supervisor';
  const canCreateInternal = userRole === 'agente' || userRole === 'supervisor';

  const filteredComments = canShowInternal && showInternal
    ? comments
    : comments.filter(c => !c.esInterno);

  if (loading) {
    return <div className="p-4">Cargando comentarios...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Add comment form */}
      <div className="space-y-2">
        <Textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Escribe un comentario..."
          rows={3}
        />
        
        {canCreateInternal && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isInternal}
              onChange={(e) => setIsInternal(e.target.checked)}
            />
            Comentario interno (no visible para el cliente)
          </label>
        )}
        
        <Button 
          onClick={handleAddComment} 
          disabled={submitting || !newComment.trim()}
        >
          {submitting ? 'Enviando...' : 'Agregar Comentario'}
        </Button>
      </div>

      {/* Toggle internal comments */}
      {canShowInternal && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showInternal}
            onChange={(e) => setShowInternal(e.target.checked)}
          />
          Ver comentarios internos
        </label>
      )}

      {/* Comments list */}
      {filteredComments.length === 0 ? (
        <p className="text-muted-foreground">No hay comentarios aún</p>
      ) : (
        <div className="space-y-3">
          {filteredComments.map((comment) => (
            <div key={comment.id} className="border rounded-lg p-4">
              <div className="flex justify-between items-start mb-2">
                <div className="font-medium text-sm">
                  {comment.expand?.author?.firstName} {comment.expand?.author?.lastName}
                </div>
                {comment.esInterno && (
                  <Badge className="bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-100 text-xs">
                    Interno
                  </Badge>
                )}
              </div>
              <p className="text-sm text-card-foreground whitespace-pre-wrap">{comment.content}</p>
              <p className="text-xs text-muted-foreground mt-2">
                {formatDate(comment.createdAt)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
