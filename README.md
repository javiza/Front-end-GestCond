
# Front-end-GESTAD
front para proyecto de titulo los siguientes endpoint:
endpoint:

- 1 Usuarios
Método	Ruta	Descripción	Guard / Rol
POST	/usuarios	Crear usuario	JWT + Roles('administrador')
GET	/usuarios	Listar usuarios	JWT
GET	/usuarios/:id	Obtener usuario por ID	JWT
PUT	/usuarios/:id	Actualizar usuario	JWT + Roles('administrador')
DELETE	/usuarios/:id	Borrar usuario (baja lógica)	JWT + Roles('administrador')


## Estructura de `src/app`

```
core/          Piezas transversales de la app
  guards/        RoleGuard
  interceptors/  auth.interceptor
  services/      Servicios de API y socket (uno por carpeta: auth, casas, turnos, ...)
shared/        Reutilizable entre features (components/info-banner, services/shared-qr)
features/      Una carpeta por área funcional
  auth/          inicio-sesion, registro-condominio, página de registro
  home/          página de inicio
  admin/         componentes de administración + gestion-locatarios
  guardia/       componentes del guardia + registros-guardia
  locatario/     autorización QR + página del locatario
  analytics/     dashboard de analytics
  super-admin/   página de super admin
```
