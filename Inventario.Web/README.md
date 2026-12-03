# SDIF — Sistema de Inventario para Ferreterías

Sistema integral de gestión de inventario, operaciones comerciales
y administración para ferreterías.

## Estado del proyecto

Versión: v0.1.0-alpha (prevista)

Backend funcional y frontend en desarrollo.

## Tecnologías utilizadas

### Backend

- C#
- .NET 10
- ASP.NET Core Web API
- Entity Framework Core
- SQL Server
- Kestrel
- JWT Authentication
- OpenAPI

### Frontend

- Angular 22.3.0
- TypeScript
- HTML5
- SCSS
- Angular Signals
- RxJS
- Reactive Forms
- Vitest

## Arquitectura

Angular → ASP.NET Core Web API → Entity Framework Core → SQL Server

| Componente       | Dirección local        |
| ---------------- | ---------------------- |
| Frontend Angular | https://localhost:4200 |
| Backend HTTPS    | https://localhost:7076 |
| Backend HTTP     | http://localhost:5124  |
| Base de datos    | SQL Server             |

## Requisitos previos

- Windows 10 u 11
- Git
- .NET SDK 10.0.404 o parche compatible
- Node.js 24
- npm
- SQL Server
- SQL Server Management Studio (opcional)
- Visual Studio o Visual Studio Code (opcional)

## 1. Clonar el repositorio

```powershell
git clone https://github.com/Cristian3016/SistemaInventario.git
cd SistemaInventario
```

## 2. Verificar las herramientas instaladas

```powershell
dotnet --version
node --version
npm --version
git --version
```

## 3. Configurar la base de datos

Disponer de una instancia de SQL Server en funcionamiento.

Configurar la cadena de conexión ConexionSQL del backend.

La cadena de conexión y las credenciales deben configurarse
localmente y no deben almacenarse en el repositorio.

La base de datos debe contar con el esquema correspondiente
al proyecto y un usuario autorizado para ingresar al sistema.

## 4. Configurar la seguridad del backend

Configurar los valores requeridos por JwtSettings.

La clave secreta JWT debe contener al menos 64 bytes
codificados en Base64.

Las claves privadas, contraseñas y credenciales deben
almacenarse mediante mecanismos de configuración segura,
como .NET User Secrets durante el desarrollo.

No utilizar credenciales reales en los archivos versionados.

## 5. Configurar los certificados HTTPS

Desde la raíz del repositorio, ejecutar:

```powershell
dotnet dev-certs https --trust
```

Verificar el certificado:

```powershell
dotnet dev-certs https --check --trust
```

Crear el directorio local de certificados:

```powershell
$certPath = "$env:USERPROFILE\.aspnet\https"

New-Item -ItemType Directory -Force -Path $certPath
```

Exportar el certificado para Angular:

```powershell
dotnet dev-certs https --trust --export-path "$certPath\sdif.pem" --format PEM --no-password
```

Verificar los archivos generados:

```powershell
Get-ChildItem "$certPath\sdif*"
```

Archivos esperados:

- sdif.pem
- sdif.key

Los certificados y las claves privadas son exclusivos
del entorno de desarrollo local.

No compartirlos ni almacenarlos en GitHub.

## 6. Preparar y compilar la API

Desde la raíz del repositorio:

```powershell
dotnet restore Inventario.Api
dotnet build Inventario.Api --configuration Release
```

## 7. Ejecutar la API

Desde PowerShell:

```powershell
dotnet run --project Inventario.Api --launch-profile https
```

Dirección HTTPS:

https://localhost:7076

Dirección HTTP:

http://localhost:5124

Documentación OpenAPI en desarrollo:

https://localhost:7076/openapi/v1.json

La API no dispone necesariamente de una página web
en su dirección raíz.

Mantener esta terminal abierta mientras se utiliza el sistema.

## 8. Preparar Angular

Abrir una segunda terminal desde la raíz del repositorio.

```powershell
cd Inventario.Web
npm ci
```

Verificar Angular CLI:

```powershell
npx ng version
```

## 9. Ejecutar Angular mediante HTTPS

```powershell
npx ng serve --ssl --ssl-cert "$env:USERPROFILE\.aspnet\https\sdif.pem" --ssl-key "$env:USERPROFILE\.aspnet\https\sdif.key"
```

Abrir el navegador e ingresar a:

https://localhost:4200

La API y Angular deben estar ejecutándose simultáneamente.

Utilizar HTTPS para conservar el funcionamiento de las
cookies seguras y la recuperación de sesiones.

## 10. Módulos del backend

- Autenticación y sesiones
- Productos
- Categorías y subcategorías
- Marcas
- Unidades de medida
- Proveedores
- Clientes
- Inventario
- Compras
- Ventas
- Caja
- Cobros
- Reportes
- Usuarios
- Roles y permisos
- Auditoría

## 11. Módulos implementados en el frontend

- Inicio de sesión
- Gestión de sesiones
- Dashboard
- Productos
- Categorías
- Marcas
- Unidades de medida
- Proveedores

## 12. Módulos pendientes del frontend

- Clientes
- Inventario
- Compras
- Ventas
- Caja y cobros
- Reportes
- Usuarios
- Administración de roles y permisos
- Auditoría

## 13. Seguridad

El sistema incorpora:

- Autenticación mediante JWT.
- Access Token almacenado en memoria.
- Refresh Token mediante cookies HttpOnly.
- Cookies Secure y SameSite Strict.
- Rotación de Refresh Tokens.
- Protección CSRF en operaciones de sesión.
- Control de acceso mediante roles y permisos.
- Guards de autenticación y autorización.
- Interceptor HTTP.
- Control de sesiones activas.
- Expiración por inactividad.
- Revocación de sesiones.
- Limitación de solicitudes de inicio de sesión.
- CORS con orígenes autorizados.
- HTTPS.
- HSTS en producción.
- Auditoría de operaciones.

## 14. Pruebas automatizadas del frontend

Desde Inventario.Web:

```powershell
npx ng test --watch=false
```

Último resultado verificado:

| Indicador                | Resultado |
| ------------------------ | --------- |
| Archivos de pruebas      | 28        |
| Pruebas ejecutadas       | 567       |
| Pruebas aprobadas        | 567       |
| Pruebas fallidas         | 0         |
| Porcentaje de aprobación | 100%      |

Framework de pruebas: Vitest.

## 15. Compilar Angular para producción

Desde Inventario.Web:

```powershell
npx ng build --configuration production
```

Los archivos compilados se generan en el directorio dist/.

## 16. Publicar la API

Desde la raíz del repositorio:

```powershell
dotnet publish Inventario.Api --configuration Release --output ./publish/api
```

Los archivos publicados se generan en publish/api/.

## 17. Despliegue en producción

El despliegue definitivo requiere:

- Servidor de alojamiento.
- Dominio o dirección de acceso.
- Certificado HTTPS de producción.
- Instancia de SQL Server.
- Cadena de conexión de producción.
- Configuración segura de JWT.
- Configuración de CORS.
- Configuración de la URL de la API en Angular.
- Publicación de los archivos compilados.
- Copias de seguridad de la base de datos.

Los certificados de desarrollo no deben utilizarse
en producción.

La publicación del repositorio en GitHub no implica
que el sistema esté desplegado en Internet.

## 18. Control de versiones

Repositorio:

https://github.com/Cristian3016/SistemaInventario

Rama principal:

master

Las nuevas funcionalidades se desarrollan en ramas
independientes y se integran mediante Pull Requests.

## 19. Autor

Cristian Ezequiel

Técnico Superior en Desarrollo de Software.
