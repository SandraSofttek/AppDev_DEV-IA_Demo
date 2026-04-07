import { NextResponse } from 'next/server';
import { getClearCookie } from '@/lib/auth';

export async function POST() {
  const response = NextResponse.json(
    { message: 'Sesión cerrada correctamente' },
    { status: 200 }
  );

  // Clear auth cookies
  const clearCookies = getClearCookie();
  clearCookies.forEach(cookie => {
    const [nameValue] = cookie.split(';');
    const [name] = nameValue.split('=');
    response.headers.append('Set-Cookie', cookie);
  });

  return response;
}
