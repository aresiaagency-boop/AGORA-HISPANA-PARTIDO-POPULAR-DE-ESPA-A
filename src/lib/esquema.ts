import { sqlFichasPrograma } from './programa';
// Migraciones. Se aplican solas al arrancar, una vez cada una.
// Sin int8 ni numeric: pg y PGlite los devuelven con tipos distintos.
export const MIGRACIONES: { id: string; sql: string }[] = [
  {
    id: '001_base',
    sql: `
CREATE TABLE personas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  nombre text NOT NULL,
  municipio text,
  pais_origen text,
  intereses jsonb NOT NULL DEFAULT '[]',
  situacion_voto text,
  interes_afiliacion boolean NOT NULL DEFAULT false,
  codigo_invitacion text UNIQUE NOT NULL,
  invitado_por uuid,
  es_demo boolean NOT NULL DEFAULT false,
  creada timestamptz NOT NULL DEFAULT now(),
  baja timestamptz
);
CREATE TABLE consentimientos (
  id serial PRIMARY KEY,
  persona_id uuid NOT NULL REFERENCES personas(id),
  finalidad text NOT NULL,
  otorgado boolean NOT NULL,
  texto_version text NOT NULL,
  texto_hash text NOT NULL,
  origen text NOT NULL,
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE firmas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  persona_id uuid NOT NULL REFERENCES personas(id),
  documento text NOT NULL,
  version text NOT NULL,
  texto_hash text NOT NULL,
  nombre_firmante text NOT NULL,
  metodo text NOT NULL,
  ip_hash text,
  agente text,
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE fichas (
  id text PRIMARY KEY,
  titulo text NOT NULL,
  ambito text NOT NULL,
  etiqueta text NOT NULL,
  que_dice text NOT NULL,
  efecto_hoy text NOT NULL,
  efecto_futuro text NOT NULL,
  lectura text NOT NULL,
  perfiles jsonb NOT NULL DEFAULT '[]',
  fuente_titulo text NOT NULL,
  fuente_url text NOT NULL,
  revisada text NOT NULL,
  estado text NOT NULL DEFAULT 'publicada'
);
CREATE TABLE senales (
  id serial PRIMARY KEY,
  plataforma text NOT NULL,
  hook text NOT NULL,
  formato text NOT NULL,
  multiplicador real NOT NULL,
  vistas integer NOT NULL,
  url text UNIQUE NOT NULL,
  tema text NOT NULL,
  patron text,
  fuente text NOT NULL,
  captada text NOT NULL
);
CREATE TABLE patrones (
  id text PRIMARY KEY,
  nombre text NOT NULL,
  descripcion text NOT NULL,
  plataforma text NOT NULL,
  evidencias integer NOT NULL
);
CREATE TABLE oportunidades (
  id serial PRIMARY KEY,
  titulo text NOT NULL,
  patron_id text NOT NULL,
  ficha_id text,
  perfil text NOT NULL,
  accion text NOT NULL,
  demanda integer NOT NULL,
  retencion integer NOT NULL,
  ajuste integer NOT NULL,
  utilidad integer NOT NULL,
  eficiencia integer NOT NULL,
  riesgo integer NOT NULL,
  puntuacion integer NOT NULL,
  estado text NOT NULL,
  motivo text,
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE piezas (
  id serial PRIMARY KEY,
  oportunidad_id integer REFERENCES oportunidades(id),
  titulo text NOT NULL,
  guion jsonb NOT NULL,
  avisos jsonb NOT NULL DEFAULT '[]',
  estado text NOT NULL,
  etiqueta_ia boolean NOT NULL DEFAULT true,
  media_url text,
  creada timestamptz NOT NULL DEFAULT now(),
  actualizada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE aprobaciones (
  id serial PRIMARY KEY,
  tipo text NOT NULL,
  ref_id integer NOT NULL,
  decision text NOT NULL,
  motivo text,
  actor text NOT NULL,
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE publicaciones (
  id serial PRIMARY KEY,
  pieza_id integer NOT NULL REFERENCES piezas(id),
  canal text NOT NULL,
  texto text NOT NULL,
  programada text,
  estado text NOT NULL,
  simulada boolean NOT NULL DEFAULT true,
  resultado jsonb NOT NULL DEFAULT '{}',
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE metricas (
  id serial PRIMARY KEY,
  publicacion_id integer NOT NULL REFERENCES publicaciones(id),
  corte text NOT NULL,
  datos jsonb NOT NULL,
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE medios (
  id serial PRIMARY KEY,
  titulo text NOT NULL,
  tipo text NOT NULL,
  url text NOT NULL,
  autor text NOT NULL,
  lugar text,
  fecha text,
  licencia text NOT NULL,
  personas_identificables boolean NOT NULL DEFAULT false,
  permiso_archivado boolean NOT NULL DEFAULT false,
  estado text NOT NULL,
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE correos (
  id serial PRIMARY KEY,
  asunto text NOT NULL,
  cuerpo text NOT NULL,
  segmento jsonb NOT NULL DEFAULT '{}',
  estado text NOT NULL,
  destinatarios integer NOT NULL DEFAULT 0,
  resultado jsonb NOT NULL DEFAULT '{}',
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE conexiones (
  canal text PRIMARY KEY,
  nombre text NOT NULL,
  via text NOT NULL,
  estado text NOT NULL,
  cuenta text,
  token_cifrado text,
  detalle text,
  actualizada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE conversaciones (
  id serial PRIMARY KEY,
  canal text NOT NULL,
  sesion text NOT NULL,
  entrada text NOT NULL,
  salida text NOT NULL,
  herramienta text,
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE propuestas (
  id serial PRIMARY KEY,
  autor text NOT NULL,
  texto text NOT NULL,
  estado text NOT NULL DEFAULT 'recibida',
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE actos (
  id serial PRIMARY KEY,
  titulo text NOT NULL,
  municipio text NOT NULL,
  fecha text NOT NULL,
  lugar text NOT NULL
);
CREATE TABLE registro_auditoria (
  id serial PRIMARY KEY,
  actor text NOT NULL,
  accion text NOT NULL,
  objeto text NOT NULL,
  detalle jsonb NOT NULL DEFAULT '{}',
  creada timestamptz NOT NULL DEFAULT now()
);
`,
  },
  {
    // Cada afiliado nuevo espera la aprobación de Dirección.
    id: '002_aprobacion_afiliados',
    sql: `
ALTER TABLE personas ADD COLUMN estado text NOT NULL DEFAULT 'pendiente';
ALTER TABLE personas ADD COLUMN aprobado_por text;
ALTER TABLE personas ADD COLUMN aprobado_en timestamptz;
ALTER TABLE personas ADD COLUMN telefono text;
UPDATE personas SET estado = 'aprobado', aprobado_por = 'semilla', aprobado_en = now() WHERE email IN ('demo1@agora.invalid','demo2@agora.invalid','demo3@agora.invalid');
`,
  },
  {
    // OS 3.0 · incremento 1: registro de eventos, ejecuciones de agentes y fuentes públicas. Solo añade tablas.
    id: '003_os3_eventos_agentes_fuentes',
    sql: `
CREATE TABLE event_log (
  id serial PRIMARY KEY,
  event_id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  schema_version text NOT NULL DEFAULT '1.0',
  correlation_id uuid NOT NULL,
  source text NOT NULL,
  ts timestamptz NOT NULL DEFAULT now(),
  authorized_scope text NOT NULL DEFAULT 'equipo',
  payload jsonb NOT NULL DEFAULT '{}',
  processing_status text NOT NULL DEFAULT 'procesado'
);
CREATE INDEX event_log_ts ON event_log (ts);
CREATE TABLE agent_executions (
  id serial PRIMARY KEY,
  agent_id text NOT NULL,
  correlation_id uuid NOT NULL,
  canal text NOT NULL,
  modo text NOT NULL,
  estado text NOT NULL,
  ms integer NOT NULL,
  modelo text,
  coste_microeur integer,
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public_sources (
  id text PRIMARY KEY,
  nombre text NOT NULL,
  url text NOT NULL,
  tipo text NOT NULL,
  materia text NOT NULL,
  intervalo_dias integer NOT NULL DEFAULT 7,
  ultima_verificacion timestamptz,
  estado text NOT NULL DEFAULT 'registrada',
  documentos integer NOT NULL DEFAULT 0
);
INSERT INTO public_sources (id, nombre, url, tipo, materia) VALUES
  ('pp', 'Partido Popular', 'https://www.pp.es/', 'principal', 'Programas, propuestas y comunicados'),
  ('boe', 'Boletín Oficial del Estado', 'https://www.boe.es/', 'contraste', 'Normativa vigente'),
  ('congreso', 'Congreso de los Diputados', 'https://www.congreso.es/', 'contraste', 'Actividad parlamentaria'),
  ('senado', 'Senado', 'https://www.senado.es/', 'contraste', 'Actividad parlamentaria'),
  ('ine', 'Instituto Nacional de Estadística', 'https://www.ine.es/', 'contraste', 'Censo y calendario electoral'),
  ('inclusion', 'Ministerio de Inclusión, Seguridad Social y Migraciones', 'https://www.inclusion.gob.es/', 'contraste', 'Residencia y extranjería'),
  ('sepe', 'Servicio Público de Empleo Estatal', 'https://www.sepe.es/', 'contraste', 'Empleo'),
  ('seg-social', 'Seguridad Social', 'https://www.seg-social.es/', 'contraste', 'Autónomos y cotización'),
  ('mivau', 'Ministerio de Vivienda y Agenda Urbana', 'https://www.mivau.gob.es/', 'contraste', 'Vivienda'),
  ('interior', 'Ministerio del Interior', 'https://www.interior.gob.es/', 'contraste', 'Seguridad y nacionalidad');
`,
  },
  {
    // OS 3.0 · incremento 2: novedades leídas por el Observador y fichas del programa 2026. Solo añade.
    id: '004_novedades_programa_2026',
    sql: `
CREATE TABLE novedades (
  id serial PRIMARY KEY,
  fuente text NOT NULL,
  tipo text NOT NULL,
  titulo text NOT NULL,
  url text NOT NULL UNIQUE,
  tema text,
  publicado timestamptz,
  detectado timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX novedades_detectado ON novedades (detectado DESC);
CREATE TABLE lecturas_fuente (
  id serial PRIMARY KEY,
  fuente text NOT NULL,
  ok boolean NOT NULL,
  detalle text NOT NULL,
  nuevas integer NOT NULL DEFAULT 0,
  ms integer NOT NULL,
  creada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE informes_ia (
  id serial PRIMARY KEY,
  modelo text NOT NULL,
  puntos jsonb NOT NULL,
  creado timestamptz NOT NULL DEFAULT now()
);
` + sqlFichasPrograma(),
  },
  {
    // 3.3.0 · Creadores de propuestas: la propuesta gana título, tema y ámbito; de un apoyo se guarda una huella, no un nombre.
    // El apoyo no lleva fecha a propósito: con la del consentimiento se podría deducir de quién es.
    id: '005_creadores_de_propuestas',
    sql: `
ALTER TABLE propuestas ADD COLUMN IF NOT EXISTS titulo text;
ALTER TABLE propuestas ADD COLUMN IF NOT EXISTS tema text;
ALTER TABLE propuestas ADD COLUMN IF NOT EXISTS ambito text;
ALTER TABLE propuestas ADD COLUMN IF NOT EXISTS municipio text;
ALTER TABLE propuestas ADD COLUMN IF NOT EXISTS persona_id uuid;
ALTER TABLE propuestas ADD COLUMN IF NOT EXISTS decidida_por text;
ALTER TABLE propuestas ADD COLUMN IF NOT EXISTS decidida_en timestamptz;
ALTER TABLE propuestas ADD COLUMN IF NOT EXISTS nota_direccion text;
CREATE TABLE IF NOT EXISTS apoyos (
  propuesta_id integer NOT NULL REFERENCES propuestas(id) ON DELETE CASCADE,
  huella text NOT NULL,
  PRIMARY KEY (propuesta_id, huella)
);
ALTER TABLE apoyos DROP COLUMN IF EXISTS creado;
ALTER TABLE personas ADD COLUMN IF NOT EXISTS colegio_electoral text;
`,
  },
];
