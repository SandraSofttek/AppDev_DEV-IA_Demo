import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function main() {
  const email = 'sandra.pineda@softtek.com';
  const password = 'Pocketbase123!';

  await pb.collection('_superusers').authWithPassword(email, password);
  console.log('✓ Autenticado como superusuario\n');

  // 1. Borrar todos los tickets
  console.log('=== Borrando tickets existentes ===');
  const allTickets = await pb.collection('tickets').getFullList();
  console.log(`Encontrados ${allTickets.length} tickets`);

  for (const ticket of allTickets) {
    await pb.collection('tickets').delete(ticket.id);
    console.log(`  ✓ Eliminado: ${ticket.id}`);
  }
  console.log('✓ Todos los tickets eliminados\n');

  // 2. Obtener usuarios y departamentos
  const users = await pb.collection('users').getFullList();
  const departments = await pb.collection('departments').getFullList();

  const clientes = users.filter(u => u.role === 'cliente');
  const agentes = users.filter(u => u.role === 'agente');

  console.log(`=== Datos disponibles ===`);
  console.log(`Clientes: ${clientes.length}`);
  console.log(`Agentes: ${agentes.length}`);
  console.log(`Departamentos: ${departments.length}\n`);

  // 3. Crear 20 tickets con datos realistas
  const statuses = ['nuevo', 'en_proceso', 'en_espera', 'resuelto', 'reabierto', 'cerrado'];
  const priorities = ['baja', 'media', 'alta', 'critica'];
  const categories = ['hardware', 'software', 'red', 'otros'];

  const ticketsData = [
    {
      title: 'Mi laptop no enciende',
      description: 'Al intentar encender la laptop, solo parpadea el LED de power pero no muestra nada en pantalla. Ya intenté con otro cargador.',
      category: 'hardware',
      priority: 'alta',
      status: 'nuevo',
      diasAtras: 1
    },
    {
      title: 'Error al instalar Microsoft Office',
      description: 'Al intentar instalar Office 365, aparece el error 0x80070005. Necesito tener Outlook funcionando para mi trabajo.',
      category: 'software',
      priority: 'media',
      status: 'en_proceso',
      diasAtras: 3
    },
    {
      title: 'Conexión VPN muy lenta',
      description: 'Desde que actualizaron el cliente VPN, la conexión está extremadamente lenta. Me toma 30 minutos descargar un archivo de 10MB.',
      category: 'red',
      priority: 'media',
      status: 'en_proceso',
      diasAtras: 5
    },
    {
      title: 'Teclado con teclas que no responden',
      description: 'Las teclas A, S, D y W del teclado externo no responden. Ya limpié debajo de las teclas y nada.',
      category: 'hardware',
      priority: 'baja',
      status: 'resuelto',
      diasAtras: 10
    },
    {
      title: 'Pantalla azul al iniciar Windows',
      description: 'Mi computadora muestra pantalla azul con error DRIVER_IRQL_NOT_LESS_OR_EQUAL al iniciar. Ya intenté reiniciar en modo seguro.',
      category: 'software',
      priority: 'critica',
      status: 'en_proceso',
      diasAtras: 2
    },
    {
      title: 'No puedo acceder a compartida',
      description: 'Necesito acceso a la carpeta compartida del departamento de finanzas. Me dice que no tengo permisos.',
      category: 'software',
      priority: 'baja',
      status: 'nuevo',
      diasAtras: 0
    },
    {
      title: 'Impresora no imprime en color',
      description: 'La impresora HP LaserJet solo imprime en blanco y negro. Los cartuchos de color están instalados y con tinta.',
      category: 'hardware',
      priority: 'media',
      status: 'en_espera',
      diasAtras: 4
    },
    {
      title: 'Correo electrónico no envía archivos adjuntos',
      description: 'Cuando intento enviar un email con adjuntos mayores a 5MB, Outlook se cierra inesperadamente.',
      category: 'software',
      priority: 'media',
      status: 'nuevo',
      diasAtras: 1
    },
    {
      title: 'WiFi se desconecta frecuentemente',
      description: 'Mi laptop se desconecta del WiFi cada 10-15 minutos. Tengo que reconectarme manualmente cada vez.',
      category: 'red',
      priority: 'alta',
      status: 'en_proceso',
      diasAtras: 6
    },
    {
      title: '鼠标滚轮不工作 (Mouse scroll not working)',
      description: 'The scroll wheel on my mouse stopped working. I tried a different mouse and it works fine, so this one needs replacement.',
      category: 'hardware',
      priority: 'baja',
      status: 'resuelto',
      diasAtras: 15
    },
    {
      title: 'Actualización de Windows fallida',
      description: 'Windows Update se queda colgado en 85% y nunca termina. Lleva así más de 2 horas.',
      category: 'software',
      priority: 'alta',
      status: 'en_proceso',
      diasAtras: 8
    },
    {
      title: 'No puedo conectarme al servidor VPN',
      description: 'Recibo error de autenticación al intentar conectarme via VPN. Mi contraseña fue cambiada ayer.',
      category: 'red',
      priority: 'critica',
      status: 'nuevo',
      diasAtras: 0
    },
    {
      title: 'Monitor muestra líneas horizontales',
      description: 'Mi monitor externo muestra líneas horizontales de colores. Intenté cambiando el cable VGA pero persiste.',
      category: 'hardware',
      priority: 'media',
      status: 'en_proceso',
      diasAtras: 7
    },
    {
      title: 'Excel se cierra al abrir archivos grandes',
      description: 'Al abrir cualquier archivo Excel mayor a 10MB, el programa se cierra sin mensaje de error.',
      category: 'software',
      priority: 'media',
      status: 'reabierto',
      diasAtras: 12
    },
    {
      title: 'Problemas con el micrófono en Zoom',
      description: 'En las reuniones de Zoom, nadie me escucha. Ya configuré Zoom como aplicación permitida en el firewall.',
      category: 'software',
      priority: 'baja',
      status: 'resuelto',
      diasAtras: 20
    },
    {
      title: 'Solicitud de software Adobe Creative Cloud',
      description: 'Necesito acceso a Adobe Photoshop y Illustrator para el proyecto de marketing del Q3.',
      category: 'software',
      priority: 'media',
      status: 'cerrado',
      diasAtras: 25
    },
    {
      title: 'Internet muy lento en horario pico',
      description: 'La conexión a internet está extremadamente lenta entre 9am y 12pm. Necesitamos revisar el ancho de banda.',
      category: 'red',
      priority: 'alta',
      status: 'en_espera',
      diasAtras: 9
    },
    {
      title: 'Mi usuario está bloqueado',
      description: 'Intenté demasiadas veces mi contraseña incorrecta y ahora mi cuenta está bloqueada. Necesito que me la reseteen.',
      category: 'software',
      priority: 'critica',
      status: 'nuevo',
      diasAtras: 0
    },
    {
      title: 'Webcam no detectada en Teams',
      description: 'Microsoft Teams no detecta mi webcam USB. En otras aplicaciones sí funciona correctamente.',
      category: 'hardware',
      priority: 'baja',
      status: 'en_proceso',
      diasAtras: 3
    },
    {
      title: 'Error de certificado SSL en intranet',
      description: 'Al entrar a la intranet corporativa aparece error de certificado SSL. El navegador recomienda no continuar.',
      category: 'red',
      priority: 'media',
      status: 'resuelto',
      diasAtras: 18
    }
  ];

  console.log('=== Creando 20 tickets de prueba ===\n');

  for (let i = 0; i < ticketsData.length; i++) {
    const data = ticketsData[i];
    const cliente = clientes[i % clientes.length];
    const depto = departments[i % departments.length];
    const agente = agentes.length > 0 ? agentes[i % agentes.length] : null;

    const fechaCreacion = new Date();
    fechaCreacion.setDate(fechaCreacion.getDate() - data.diasAtras);

    const ticketNumber = `TKT-2026-${String(i + 1).padStart(5, '0')}`;

    const ticket = {
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      status: data.status,
      ticketNumber: ticketNumber,
      createdBy: cliente?.id || 'unknown',
      department: depto?.id || '',
      assignedTo: (data.status !== 'nuevo' && data.status !== 'resuelto' && agente) ? agente.id : ''
    };

    try {
      const created = await pb.collection('tickets').create(ticket);
      
      // Poblar campos created/updated con fecha retroactiva
      if (created.created === '') {
        await pb.collection('tickets').update(created.id, {
          created: fechaCreacion.toISOString(),
          updated: new Date().toISOString()
        });
      }

      console.log(`  ✓ [${ticketNumber}] ${data.title.substring(0, 40)}...`);
      console.log(`      Cliente: ${cliente?.username || 'N/A'}, Depto: ${depto?.name || 'N/A'}, Status: ${data.status}`);
    } catch (e) {
      console.error(`  ✗ Error creando ticket ${ticketNumber}:`, e.message);
    }
  }

  console.log('\n=== ✓ Proceso completado ===');
  console.log(`Total de tickets creados: ${ticketsData.length}`);
}

main().catch(console.error);
