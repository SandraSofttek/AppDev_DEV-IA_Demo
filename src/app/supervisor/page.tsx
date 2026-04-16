'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SupervisorDashboard } from '@/components/SupervisorDashboard';
import { Button } from '@/components/ui/button';

interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  role: 'cliente' | 'agente' | 'supervisor';
}

export default function SupervisorPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(res => {
        if (!res.ok) {
          router.replace('/');
          return null;
        }
        return res.json();
      })
      .then(data => {
        if (!data?.user) {
          router.replace('/');
          return;
        }
        setUser(data.user);
      })
      .catch(() => {
        router.replace('/');
      })
      .finally(() => setLoading(false));
  }, [router]);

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
    return null;
  }

  // Only supervisors can access this page
  if (user.role !== 'supervisor') {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-red-600">Acceso Denegado</h1>
          <p className="mt-2">No tienes permiso para ver esta página.</p>
          <Button onClick={() => router.push('/tickets')} className="mt-4">
            Volver a tickets
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Dashboard del Supervisor</h1>
          <p className="text-muted-foreground">
            Bienvenido, {user.firstName} {user.lastName}
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <Button variant="outline" size="sm" onClick={() => router.push('/')}>
            Gestión de Tickets
          </Button>
          <Button variant="outline" size="sm" onClick={() => router.push('/departments')}>
            Departamentos
          </Button>
          <Button variant="outline" onClick={handleLogout}>
            Cerrar Sesión
          </Button>
        </div>
      </div>

      <SupervisorDashboard />
    </div>
  );
}