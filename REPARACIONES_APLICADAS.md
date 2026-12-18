# REGISTERIA Frontend — reparaciones aplicadas

## Cambios

1. `RoleGuard`: ahora trata una ruta sin `data.roles` como una ruta sin roles permitidos, evitando un error al intentar ejecutar `includes` sobre `undefined` y aplicando denegación por defecto.
2. `auth.interceptor`: ahora adjunta cookie/Bearer solamente si la petición coincide con el origen y la ruta base exactos de la API. Evita enviar accidentalmente el token nativo a una URL que solo comparte el prefijo del dominio configurado.
3. `AuthService.logout`: solicita la revocación al backend tanto desde web como desde Capacitor antes de limpiar el estado local. El cierre local sigue funcionando aunque no haya conexión.
4. `auth.interceptor`: evita iniciar otro cierre de sesión cuando la propia petición `/auth/logout` devuelve 401.
5. Se agregó `role.guard.spec.ts` con pruebas para sesión inexistente, configuración de roles ausente y rol autorizado.

## Validación pendiente

No se pudo ejecutar `npm ci`, TypeScript ni el build en este entorno porque el registro de npm no resolvió (`EAI_AGAIN`). Ejecuta en esta carpeta:

```bash
npm ci
npx tsc --noEmit -p tsconfig.app.json
npx tsc --noEmit -p tsconfig.spec.json
npm test -- --watch=false --browsers=ChromeHeadless
npm run build -- --configuration production
```

La validación de acceso real requiere probar contra el backend desplegado.
