# IAN — Plataforma de Inteligencia de Mercado y Recomendación de Dashboards

**IAN** es una plataforma web de inteligencia de mercado diseñada para recomendar dashboards y fuentes de datos (*Raw Data*) mediante un agente de IA, centralizar rutas de archivos, medir el consumo de recursos, llevar bitácora de actualizaciones y gestionar actividades del equipo.

Está desarrollada sobre el stack **MERN + Vite**, actualmente desplegada en **Vercel** (frontend) y **Render** (backend), con configuración lista y migración en proceso hacia contenedores en **Google Cloud Run**.

---

## 1. Tecnologías Utilizadas

### Frontend
| Tecnología | Propósito |
| :--- | :--- |
| **React + Vite** | Interfaz de usuario tipo Single-Page Application (SPA) |
| **Tailwind CSS v4** (`@tailwindcss/vite`) | Estilos y diseño responsivo |
| **React Router v7** | Enrutamiento del cliente (vistas públicas y panel administrativo) |
| **Axios** | Consumo de la REST API del backend |
| **Lucide React & react-hot-toast** | Iconografía y notificaciones en tiempo real |
| **Oxlint** | Linter de código en frontend |

### Backend e Infraestructura
| Tecnología | Propósito |
| :--- | :--- |
| **Node.js (20.x) & Express.js** | REST API, lógica de negocio y pipeline de middlewares |
| **MongoDB Atlas & Mongoose (`9.13.1`)** | Base de datos NoSQL orientada a documentos y ODM |
| **Google Gemini API (`gemini-2.5-flash`)** | Motor del agente IAN (consumido vía `fetch` nativo de Node 20 con *exponential backoff* y timeout de 15s) |
| **Argon2** | Hashing seguro de contraseñas (`encrypt.js`) |
| **Helmet, Morgan & express-rate-limit** | Cabeceras HTTP de seguridad, logging de peticiones y limitación de tráfico |
| **ExcelJS** | Exportación de reportes de actividades a formato `.xlsx` |
| **Vercel & Render** | Hosting productivo actual (Frontend en Vercel, Backend en Render) |
| **Docker, Nginx & Google Cloud Run** | Contenedores *multi-stage* preparados para la migración a GCP |

---

## 2. Arquitectura de Backend y Frontend

IAN sigue una **arquitectura cliente-servidor desacoplada** con despliegues independientes y soporte para cierre ordenado (*Graceful Shutdown* ante señales `SIGTERM`/`SIGINT` en `Backend/index.js`).

```mermaid
flowchart LR
    Client["Navegador (Usuario / Admin)"] -->|HTTPS| FE["Frontend<br/>(Vercel: React + Vite)"]
    FE -->|REST API / JSON| BE["Backend API<br/>(Render: Node.js 20 + Express)"]

    subgraph BackendModules["Backend Modular (Backend/src/)"]
        BE --> MW["Middlewares de Seguridad<br/>(Helmet, CORS, JWT HS256, Rate Limit)"]
        BE --> IA["Agente IA<br/>(geminiClient.js)"]
        BE --> MOD["Módulos de Dominio<br/>(dashboards, raw_data, synonyms,<br/>Tasks, metrics, logs, auth, User)"]
        BE --> ODM["Mongoose ODM<br/>(sanitizeFilter: true)"]
    end

    IA -->|Structured Outputs<br/>fetch + retry| Gemini["Google Gemini API<br/>(gemini-2.5-flash)"]
    ODM -->|TLS / SRV| Atlas[("MongoDB Atlas")]
```

### Arquitectura del Frontend
* **Enrutamiento y vistas (`MainPage.jsx`):** Catálogo público de dashboards y *Raw Data*, interfaz del agente recomendador IAN, y panel administrativo protegido mediante JWT (gestión de recursos, reportes de métricas e historial de actualizaciones).
* **Despliegue:** Alojado en **Vercel** (`Frontend/vercel.json`) con entrega por CDN. Para la migración a **Google Cloud Run**, cuenta con `Frontend/Dockerfile` (*multi-stage*) y `Frontend/nginx.conf` sirviendo el build en el puerto `8080` con healthcheck en `/healthz`.

### Arquitectura del Backend
El backend sigue una **arquitectura modular orientada por recurso** dentro de `Backend/src/`:

```text
Backend/
├── index.js                # Arranque del servidor y Graceful Shutdown (SIGTERM/SIGINT)
├── Dockerfile              # Contenedor multi-stage (USER node, puerto 8080)
└── src/
    ├── auth/               # Inicio de sesión y emisión de JWT
    ├── User/               # Gestión de usuarios y roles
    ├── dashboards/         # Catálogo de tableros e integración con /ianRecommendation
    ├── raw_data/           # Árboles recursivos de carpetas y archivos
    ├── synonyms/           # Glosario de términos y sinónimos para la IA
    ├── Tasks/              # Gestor de actividades, resumen semanal, plantillas y exportación Excel
    ├── metrics/            # Tracking público de vistas y reportes administrativos
    ├── logs/               # Bitácora síncrona de auditoría (auditLogger.js)
    ├── configs/            # Conexión a MongoDB (mongo.js), app.js y cliente Gemini
    ├── middlewares/        # JWT, rate limiting y validación de ObjectId
    └── utils/              # Encriptación (Argon2) y utilidades internas
```

### Principales Endpoints
* **Salud del servicio:** `GET /health` (backend) y `/healthz` (frontend Nginx)
* **Autenticación:** `POST /auth/login`
* **Agente IA:** `POST /ianRecommendation`
* **Métricas de consumo:** `POST /api/metrics/track/:type/:id` (público) y `GET /api/metrics/report` (admin)
* **Bitácora de actualizaciones:** `GET /api/logs/updates`
* **Gestión de tareas y reportes:** `/user/*`, `GET /user/summary`, `GET /user/templates`, `GET /user/toExcel`

---

## 3. Políticas y Consideraciones de Seguridad Implementadas

### Controles Implementados en Código
* **Autenticación y Autorización (JWT + Roles):** Implementado en `jwt.js` y `validate.jwt.js` con algoritmo restringido estrictamente a `HS256`, verificación del usuario contra la base de datos en cada solicitud y control de roles (`ADMIN` y `FULL ADMIN`).
* **Hashing de Contraseñas:** Uso de **Argon2** (`encrypt.js`) y exclusión del campo `password` por defecto en consultas (`select: false`).
* **Rate Limiting Segmentado (`rate.limit.js`):** Protección mediante `express-rate-limit` con límites específicos para tráfico general, inicio de sesión (`loginLimiter`), consultas a la IA (`aiLimiter`) y tracking de métricas (`metricsTrackLimiter`).
* **Prevención de Inyección NoSQL:** Activación global de `mongoose.set('sanitizeFilter', true)` en `mongo.js`, listas blancas manuales de campos en controladores y validación estricta de identificadores con `validate.objectid.js`.
* **Defensa contra Prompt Injection y Alucinaciones de IA (`geminiClient.js` y `dashboard.controller.js`):**
  * Uso de *Structured Outputs* (`responseSchema` JSON).
  * Delimitación explícita del contexto con etiquetas `<CATALOGO>` y `<GLOSARIO>`.
  * Validación de `ids_seleccionados` contra un `Set` de IDs reales del catálogo antes de responder, ocultando `analisis_interno` al cliente.
* **Protección contra CSV/Excel Formula Injection (`task.controller.js`):** La función `sanitizeExcelCell` antepone una comilla simple (`'`) a valores que inicien con `=`, `+`, `-`, `@`, `\t` o `\r` antes de generar archivos `.xlsx`.
* **Cabeceras HTTP y CORS:** Uso de `helmet` en Express, lista blanca estricta de orígenes en `app.js` mediante `CORS_ORIGINS`, y cabeceras de seguridad (`X-Frame-Options`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`) en `Frontend/nginx.conf`.
* **Contenedores Endurecidos (Migración GCP):** Imágenes *multi-stage* ejecutándose con usuarios sin privilegios (`USER node` en backend y `nginx-unprivileged` con `USER 101` en frontend).

### Consideraciones de Infraestructura
* **Variables de Entorno:** Las credenciales (`URI_MONGO`, `SECRET_KEY`, API key de Gemini y `CORS_ORIGINS`) se gestionan en los paneles de **Render** y **Vercel** (ver plantilla en `Backend/.env.example`), nunca en el repositorio.
* **Acceso de Red en MongoDB Atlas:** Mientras el backend opere en Render con IPs dinámicas, se mantienen credenciales robustas y conexiones obligatorias sobre **TLS/SSL**. Al completar la migración a **Google Cloud Run**, se recomienda migrar los secretos a **GCP Secret Manager** y restringir el acceso a Atlas mediante **Cloud NAT (IP estática)** o **Private Service Connect (PSC)**.

---

## 4. Diagrama de Base de Datos (MongoDB)

IAN modela sus datos en **6 colecciones** administradas con Mongoose. Las relaciones fuertes usan referencias `ObjectId`, mientras que estructuras jerárquicas o listas acotadas (como `kpis` en dashboards o el árbol recursivo en `rawdatas`) se almacenan como subdocumentos embebidos.

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        string name
        string surname
        string username UK
        string email UK
        string password "select: false (Argon2)"
        string role "ADMIN | FULL ADMIN"
        date createdAt
        date updatedAt
    }

    DASHBOARDS {
        ObjectId _id PK
        string codigo
        string nombre
        string pais
        string area
        string descripcion
        string url
        string responsable
        string frecuencia
        array preguntas
        array cuandoUsar
        array cuandoNoUsar
        array keywords
        array kpis "Embebido: name, definition"
        string resumenIA
        string destino
        string actualizacion
        number viewsCount
        date createdAt
        date updatedAt
    }

    RAWDATAS {
        ObjectId _id PK
        string name
        array children "nodeSchema recursivo (carpetas/archivos)"
        number viewsCount
        date createdAt
        date updatedAt
    }

    SYNONYMS {
        ObjectId _id PK
        string termino
        string significado
        array sinonimos
    }

    TASKS {
        ObjectId _id PK
        ObjectId user FK
        string type "PROJECT | DAILY_TASK | MEETING"
        string projectName
        string title
        string status "IN_PROGRESS | COMPLETED | BLOCKED | DONE_TODAY"
        number progressPercentage
        number timeSpentMinutes
        date dueDate
        string comments
        boolean isTemplate
        date createdAt
        date updatedAt
    }

    UPDATELOGS {
        ObjectId _id PK
        string resourceType "DASHBOARD | RAW_DATA"
        ObjectId resourceId "Ref polimorfica"
        string resourceName
        string action "CREATE | UPDATE | DELETE"
        array changedFields
        ObjectId updatedBy FK
        date createdAt
    }

    USERS ||--o{ TASKS : registra
    USERS ||--o{ UPDATELOGS : ejecuta
    DASHBOARDS ||--o{ UPDATELOGS : auditado_en
    RAWDATAS ||--o{ UPDATELOGS : auditado_en
```

> **Nota técnica:** Al incrementar `viewsCount` en `metrics.controller.js` se utiliza `{ timestamps: false }` para evitar alterar el campo `updatedAt` real del dashboard o recurso cuando solo se registra una visita.

---

## 5. Creación y Actualización de Base de Datos

Al utilizar **MongoDB Atlas + Mongoose**, las colecciones e índices definidos en cada modelo se crean automáticamente al conectar la aplicación y realizar las primeras escrituras; por ello, el repositorio actualmente no requiere scripts externos en `package.json` para levantar la base de datos desde cero.

### Script de Referencia para Inicialización / Seed (Opcional)
En caso de desplegar un entorno completamente nuevo y necesitar crear el primer usuario `FULL ADMIN` y sincronizar índices de forma manual, puede ejecutarse un script idempotente respetando las variables y librerías reales del proyecto (`URI_MONGO` y `argon2`):

```javascript
import mongoose from "mongoose";
import argon2 from "argon2";
import User from "./src/User/user.model.js";
import Dashboard from "./src/dashboards/dashboard.model.js";
import Rawdata from "./src/raw_data/rawdata.model.js";
import Synonym from "./src/synonyms/synonyms.model.js";
import Task from "./src/Tasks/task.model.js";
import UpdateLog from "./src/logs/updatelog.model.js";

async function seedAdmin() {
  await mongoose.connect(process.env.URI_MONGO);

  await Promise.all([
    User.syncIndexes(),
    Dashboard.syncIndexes(),
    Rawdata.syncIndexes(),
    Synonym.syncIndexes(),
    Task.syncIndexes(),
    UpdateLog.syncIndexes(),
  ]);

  const email = process.env.SEED_ADMIN_EMAIL || "admin@ian.local";
  const exists = await User.findOne({ email });

  if (!exists) {
    const password = await argon2.hash(process.env.SEED_ADMIN_PASSWORD || "CambiarEstaClave!2026");
    await User.create({
      name: "Admin",
      surname: "Sistema",
      username: "admin",
      email,
      password,
      role: "FULL ADMIN",
    });
    console.log(`Usuario FULL ADMIN creado: ${email}`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch(console.error);
```

### Actualizaciones de Esquema (Migraciones)
Cuando se agregan nuevos campos a colecciones existentes (por ejemplo, inicializar `viewsCount: 0` en documentos previos), se ejecutan actualizaciones idempotentes directamente contra Atlas mediante `mongosh` o un script puntual de Node.js:

```javascript
// Ejemplo en mongosh: inicializar viewsCount en documentos que no tengan el campo
db.dashboards.updateMany(
  { viewsCount: { $exists: false } },
  { $set: { viewsCount: 0 } }
);
```

---

## 6. Motor y Versión de Base de Datos Utilizados

| Propiedad | Valor |
| :--- | :--- |
| **Motor de Base de Datos** | MongoDB Atlas (NoSQL orientada a documentos) |
| **Motor de Almacenamiento** | WiredTiger (predeterminado en MongoDB Atlas) |
| **Versión del Clúster** | MongoDB `8.0.40` |
| **ODM en Backend** | Mongoose `9.13.1` (`^9.7.4` en `Backend/package.json`) |
| **Runtime del Backend** | Node.js `24.4.1` (Render) / 20.x (Docker) |
| **Variable de Conexión** | `URI_MONGO` (`mongodb+srv://` sobre TLS) |