'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TicketList } from './TicketList';
import { AgentTicketList } from './AgentTicketList';
import { Button } from '@/components/ui/button';

interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  role: 'cliente' | 'agente' | 'supervisor';
  department?: string;
}

export function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(res => {
        if (!res.ok) return null;
        return res.json().catch(() => null);
      })
      .then(data => {
        setUser(data?.user || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.replace('/');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!user) {
    return <div>Error loading user</div>;
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">
            {user.role === 'cliente' ? 'Mis Tickets' : 'Gestión de Tickets'}
          </h1>
          <p className="text-gray-600">
            Bienvenido, {user.firstName} {user.lastName} ({user.role})
          </p>
        </div>
        <Button variant="outline" onClick={handleLogout}>
          Cerrar Sesión
        </Button>
      </div>
      
      {user.role === 'cliente' ? <TicketList /> : <AgentTicketList />}
    </div>
  );
}