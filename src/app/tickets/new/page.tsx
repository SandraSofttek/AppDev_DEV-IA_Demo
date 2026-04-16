import Link from 'next/link';
import { TicketForm } from '@/components/TicketForm';
import { ArrowLeft } from 'lucide-react';

export default function NewTicketPage() {
  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <div className="flex gap-2 mb-4">
        <Link 
          href="/" 
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground px-3 py-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver
        </Link>
      </div>
      <h1 className="text-2xl font-bold mb-6">Crear Nuevo Ticket</h1>
      <TicketForm />
    </div>
  );
}