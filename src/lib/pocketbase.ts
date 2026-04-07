// PocketBase client configuration
import PocketBase from 'pocketbase';

export const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');

// Helper to load auth from cookie
export function getAuthFromCookie(request: Request) {
  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    pb.authStore.loadFromCookie(cookieHeader);
  }
}

// Helper to clear auth
export function clearAuth() {
  pb.authStore.clear();
}

// Types for our User model
export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  role: 'cliente' | 'agente' | 'supervisor';
  department?: string;
  departmentId?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: 'hardware' | 'software' | 'red' | 'otro';
  priority: 'baja' | 'media' | 'alta' | 'critica';
  status: 'nuevo' | 'en_proceso' | 'en_espera' | 'resuelto' | 'reabierto' | 'cerrado';
  department: string;
  departmentId: string;
  client: string;
  clientId: string;
  assignedTo?: string;
  assignedToId?: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
}

export interface Comment {
  id: string;
  ticket: string;
  ticketId: string;
  author: string;
  authorId: string;
  content: string;
  esInterno: boolean;
  createdAt: string;
}

export interface Department {
  id: string;
  name: string;
  description?: string;
  contactEmail?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}
