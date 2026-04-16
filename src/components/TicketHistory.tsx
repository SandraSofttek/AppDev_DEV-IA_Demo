'use client';

import { useState, useEffect } from 'react';

interface TicketHistoryProps {
  ticketId: string;
}

interface HistoryEntry {
  id: string;
  fieldChanged: string;
  oldValue: string;
  newValue: string;
  createdAt: string;
  expand?: {
    changedBy?: { firstName: string; lastName: string };
  };
}

const actionLabels: Record<string, string> = {
  status: 'Cambio de estado',
  priority: 'Cambio de prioridad',
  assignedTo: 'Asignación',
};

const actionIcons: Record<string, string> = {
  status: '🔄',
  priority: '⚡',
  assignedTo: '👤',
};

export function TicketHistory({ ticketId }: TicketHistoryProps) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, [ticketId]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tickets/${ticketId}/history`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.items || []);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoading(false);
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
    return <div className="p-4">Cargando historial...</div>;
  }

  return (
    <div className="border rounded-lg">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 font-semibold text-left"
      >
        <span>Historial de Cambios</span>
        <span>{expanded ? '▼' : '▶'}</span>
      </button>

      {expanded && (
        <div className="p-4 pt-0">
          {history.length === 0 ? (
            <p className="text-muted-foreground text-sm">No hay cambios registrados</p>
          ) : (
            <div className="space-y-3">
              {history.map((entry) => (
                <div key={entry.id} className="flex gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm">
                    {actionIcons[entry.fieldChanged] || '📝'}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-sm">
                      {actionLabels[entry.fieldChanged] || entry.fieldChanged}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {entry.oldValue || '(ninguno)'} → <strong>{entry.newValue}</strong>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {entry.expand?.changedBy?.firstName} {entry.expand?.changedBy?.lastName} • {formatDate(entry.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
