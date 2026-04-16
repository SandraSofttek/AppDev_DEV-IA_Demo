'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { TicketDetail } from '@/components/TicketDetail';
import { ArrowLeft, List } from 'lucide-react';

export default function TicketDetailPage() {
  const params = useParams();
  const ticketId = params.id as string;

  return (
    <div className="container mx-auto p-6">
      <div className="flex gap-2 mb-4">
        <Link 
          href="/" 
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground px-3 py-2"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver
        </Link>
        <Link 
          href="/" 
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground px-3 py-2 border rounded"
        >
          <List className="mr-2 h-4 w-4" />
          Mi Lista
        </Link>
      </div>
      <TicketDetail ticketId={ticketId} />
    </div>
  );
}