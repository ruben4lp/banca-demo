# Banca Demo

Simulador de banca online desarrollado como proyecto
full stack, con especial enfoque en la seguridad,
la autenticación y la integridad de las operaciones
financieras.

Todos los datos, cuentas y saldos son ficticios.
Este proyecto tiene fines exclusivamente educativos.

## Funcionalidades

- Registro de nuevos clientes.
- Inicio y cierre de sesión.
- Apertura automática de cuentas bancarias.
- Saldo inicial ficticio de 1.000 EUR.
- Generación de identificadores bancarios únicos.
- Consulta de saldo disponible.
- Transferencias entre clientes.
- Historial de movimientos enviados y recibidos.
- Actualización de datos bancarios.
- Copia del identificador bancario al portapapeles.
- Diseño responsive para ordenador, tablet y móvil.

## Tecnologías utilizadas

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS

### Backend

- Node.js
- Express
- TypeScript
- SQLite
- Better SQLite3
- Zod
- Argon2id
- JSON Web Token (JWT)
- Helmet
- Express Rate Limit

### Herramientas

- Visual Studio Code
- Git
- GitHub
- PowerShell
- cURL

## Arquitectura

El proyecto sigue una arquitectura cliente-servidor,
separando la interfaz gráfica de la lógica de negocio.

```text
banca-demo/
├── backend/
│   ├── src/
│   │   ├── middleware/
│   │   │   ├── auth.ts
│   │   │   └── seguridad.ts
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── cuentas.ts
│   │   │   ├── movimientos.ts
│   │   │   ├── perfil.ts
│   │   │   └── transferencias.ts
│   │   ├── config.ts
│   │   ├── db.ts
│   │   ├── idempotencia.ts
│   │   └── index.ts
│   └── .env.example
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── Dashboard.tsx
│       │   ├── Registro.tsx
│       │   └── Transferencia.tsx
│       ├── services/
│       │   └── api.ts
│       ├── App.tsx
│       └── index.css
├── .gitignore
└── README.md
```

## Seguridad

### Protección de contraseñas

Las contraseñas se almacenan mediante hashing con
Argon2id. Nunca se guardan en texto plano ni se
devuelven en las respuestas de la API.

### Autenticación JWT

El sistema utiliza tokens JWT firmados mediante HS256,
con una duración de 30 minutos.

Los tokens se almacenan en cookies HttpOnly,
SameSite Strict y Secure en producción.

### Revocación de sesiones

Las sesiones se registran en SQLite mediante
identificadores únicos.

Al cerrar sesión, el servidor invalida la sesión,
impidiendo reutilizar el token aunque todavía
no haya caducado.

### Protección CSRF

Las operaciones que modifican datos requieren
una cabecera personalizada.

También se comprueba Sec-Fetch-Site para rechazar
peticiones procedentes de sitios externos.

Esta protección se complementa con las cookies
SameSite y una configuración restrictiva de CORS.

### Prevención de inyecciones SQL

Todas las consultas que reciben datos externos
utilizan parámetros preparados.

### Control de acceso

El identificador del usuario se obtiene del token
verificado, no de los datos enviados por el cliente.

Cada usuario únicamente puede consultar su cuenta,
su perfil y las transferencias en las que participa.

### Rate limiting

Se limitan las peticiones de autenticación a 20
por dirección IP cada 15 minutos para reducir
el riesgo de ataques de fuerza bruta.

### Validación de datos

Zod permite validar los datos recibidos por el
servidor antes de procesar las operaciones.

### Seguridad HTTP

Helmet configura cabeceras de seguridad HTTP.

Las respuestas de la API incluyen Cache-Control:
no-store para evitar almacenar información bancaria
en la caché del navegador.

Las claves privadas se gestionan mediante variables
de entorno excluidas del repositorio Git.

## Integridad de las operaciones bancarias

### Gestión monetaria

Los importes se almacenan como números enteros
en céntimos para evitar errores de precisión
en las operaciones monetarias.

### Transacciones atómicas

Las transferencias utilizan transacciones SQLite
para agrupar las siguientes operaciones:

1. Comprobación del saldo disponible.
2. Descuento del importe en la cuenta de origen.
3. Abono del importe en la cuenta de destino.
4. Registro de la transferencia.
5. Registro de la clave de idempotencia.

Si alguna operación falla, se revierte la transacción.

Este diseño aplica los principios ACID:

- Atomicidad.
- Consistencia.
- Aislamiento.
- Durabilidad.

### Idempotencia

Cada transferencia requiere una clave UUID
mediante la cabecera Idempotency-Key.

El servidor almacena la clave y una huella SHA-256
de los datos de la operación.

Si se repite una petición con la misma clave
y los mismos datos, se devuelve el resultado
original sin volver a descontar dinero.

Si se reutiliza la clave con datos diferentes,
la operación se rechaza.

### Restricciones de negocio

- Una única cuenta bancaria por usuario.
- Prohibición de transferencias a la propia cuenta.
- Prohibición de importes negativos o iguales a cero.
- Comprobación del saldo disponible.
- Comprobación de la moneda.
- Identificadores bancarios únicos y ficticios.

## Base de datos

SQLite almacena cinco tablas principales:

| Tabla          | Finalidad                            |
| -------------- | ------------------------------------ |
| usuarios       | Información de los clientes          |
| cuentas        | Cuentas bancarias y saldos           |
| transferencias | Operaciones realizadas               |
| sesiones       | Control y revocación de sesiones     |
| idempotencia   | Prevención de operaciones duplicadas |

Se utilizan claves foráneas, restricciones de
unicidad, índices y modo WAL.

## API REST

| Método | Endpoint            | Descripción              |
| ------ | ------------------- | ------------------------ |
| GET    | /api/health         | Estado del servidor      |
| POST   | /api/auth/registro  | Registrar usuario        |
| POST   | /api/auth/login     | Iniciar sesión           |
| POST   | /api/auth/logout    | Cerrar sesión            |
| GET    | /api/perfil         | Consultar perfil         |
| POST   | /api/cuentas        | Crear cuenta bancaria    |
| GET    | /api/cuentas        | Consultar cuenta y saldo |
| POST   | /api/transferencias | Realizar transferencia   |
| GET    | /api/movimientos    | Consultar historial      |

## Pruebas realizadas

Se han realizado pruebas manuales mediante
PowerShell, cURL y el navegador.

- [x] Registro de usuarios.
- [x] Inicio de sesión correcto.
- [x] Rechazo de contraseñas incorrectas.
- [x] Almacenamiento seguro de contraseñas.
- [x] Bloqueo de rutas sin autenticación.
- [x] Cierre de sesión.
- [x] Revocación de tokens copiados.
- [x] Creación de cuentas bancarias.
- [x] Bloqueo de cuentas duplicadas.
- [x] Transferencias entre clientes.
- [x] Rechazo por saldo insuficiente.
- [x] Rechazo de importes negativos.
- [x] Bloqueo de transferencias a la propia cuenta.
- [x] Aislamiento del historial entre clientes.
- [x] Prevención de transferencias duplicadas.
- [x] Rechazo de claves reutilizadas con otros datos.
- [x] Comprobaciones del middleware CSRF.
- [x] Verificación de la integridad de los saldos.
- [x] Registro y transferencias desde el frontend.
- [x] Compilación del frontend y backend.

## Instalación local

### 1. Clonar el repositorio

```bash
git clone https://github.com/ruben4lp/banca-demo.git
cd banca-demo
```

### 2. Configurar el backend

```bash
cd backend
npm install
```

Crear un archivo .env tomando como referencia
el archivo .env.example.

Generar una clave JWT segura:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Configurar las variables:

```env
PORT=3000
NODE_ENV=development
JWT_SECRET=TU_CLAVE_GENERADA
DB_PATH=datos.db
```

Arrancar el backend:

```bash
npm run dev
```

### 3. Configurar el frontend

Desde otra terminal, entrar en la carpeta frontend:

```bash
npm install
npm run dev
```

Acceder a:

http://localhost:5173

## Despliegue

El proyecto está preparado para desplegarse en Render
mediante un único servicio web.

Express sirve el frontend compilado y la API REST
desde el mismo origen en producción.

## Limitaciones y futuras mejoras

- Persistencia de SQLite en el alojamiento.
- Pruebas automatizadas unitarias y de integración.
- Pruebas de concurrencia.
- Paginación del historial de movimientos.
- Autenticación multifactor.
- Limpieza periódica de sesiones caducadas.
- Persistencia de claves pendientes de idempotencia
  tras recargar el navegador.
- Auditoría de seguridad más exhaustiva.

Este simulador no está diseñado para gestionar
dinero real ni información bancaria personal.

## Autor

Rubén

Proyecto personal de portfolio orientado al
desarrollo full stack, la seguridad de aplicaciones
web y la gestión de bases de datos.
