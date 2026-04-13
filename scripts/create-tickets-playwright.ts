import { test, expect, chromium } from '@playwright/test';

async function createTickets() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Login
  console.log('Logging in...');
  await page.goto('http://localhost:3000');
  await page.fill('#email', 'otrousuario1@example.com');
  await page.fill('#password', 'Test1234!');
  await page.click('button:has-text("Iniciar Sesión")');
  await page.waitForURL('http://localhost:3000/');
  
  // Create multiple tickets
  const ticketData = [
    { title: 'Problema de red 1', description: 'No puedo conectarme al WiFi', category: 'red', priority: 'alta' },
    { title: 'Problema de software 2', description: 'El programa se cierra solo', category: 'software', priority: 'media' },
    { title: 'Otro problema 3', description: 'Consulta general', category: 'otros', priority: 'baja' },
    { title: 'Problema de hardware 4', description: 'La pantalla parpadea', category: 'hardware', priority: 'alta' },
    { title: 'Problema de red 5', description: 'Conexión lenta', category: 'red', priority: 'media' },
    { title: 'Problema de software 6', description: 'Error al iniciar aplicación', category: 'software', priority: 'baja' },
    { title: 'Otro problema 7', description: 'Duda sobre configuración', category: 'otros', priority: 'baja' },
    { title: 'Problema de hardware 8', description: 'El mouse no responde', category: 'hardware', priority: 'media' },
    { title: 'Problema de red 9', description: 'No puedo acceder a internet', category: 'red', priority: 'alta' },
    { title: 'Problema de software 10', description: 'Aplicación muy lenta', category: 'software', priority: 'media' },
    { title: 'Problema de hardware 11', description: 'El teclado no funciona', category: 'hardware', priority: 'alta' },
  ];

  for (const ticket of ticketData) {
    console.log(`Creating ticket: ${ticket.title}`);
    await page.click('button:has-text("Crear tu primer ticket"), button:has-text("Crear Ticket")');
    await page.waitForURL('**/tickets/new');
    
    await page.fill('input[placeholder*="Título"]', ticket.title);
    await page.fill('textarea[placeholder*="Describe"]', ticket.description);
    
    // Select category
    await page.click('text=Selecciona una categoría');
    await page.click(`text=${ticket.category}`);
    
    // Select priority
    await page.click('text=Selecciona la prioridad');
    await page.click(`text=${ticket.priority}`);
    
    // Select department
    await page.click('text=Selecciona un departamento');
    await page.click('text=Soporte Tecnico');
    
    // Submit
    await page.click('button:has-text("Crear Ticket")');
    
    // Wait for redirect back to home
    await page.waitForURL('http://localhost:3000/', { timeout: 10000 });
    console.log(`  Created: ${ticket.title}`);
  }
  
  console.log('All tickets created!');
  await browser.close();
}

createTickets().catch(console.error);