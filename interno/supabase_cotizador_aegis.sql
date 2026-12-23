-- ============================================================================
-- AEGIS (aegis-consultoria.com) - Panel Privado de Precios y Cotizador B2B
-- Script completo para Supabase SQL Editor (Tablas, Roles, RLS y Seed Data)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tabla de roles autorizados (admin | ventas)
CREATE TABLE IF NOT EXISTS public.usuarios_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  rol text NOT NULL CHECK (rol IN ('admin', 'ventas')),
  creado_en timestamptz NOT NULL DEFAULT now()
);

-- Funciones auxiliares para RLS (SECURITY DEFINER evita recursión)
CREATE OR REPLACE FUNCTION public.obtener_mi_rol()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT rol FROM public.usuarios_roles WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.es_admin_o_ventas()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.usuarios_roles
    WHERE user_id = auth.uid() AND rol IN ('admin', 'ventas')
  );
$$;

CREATE OR REPLACE FUNCTION public.es_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.usuarios_roles
    WHERE user_id = auth.uid() AND rol = 'admin'
  );
$$;

-- 2. Proyectos de venta (AEGIS + futuros proyectos)
CREATE TABLE IF NOT EXISTS public.proyectos_venta (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  slug text NOT NULL UNIQUE,
  descripcion text DEFAULT '',
  activo boolean NOT NULL DEFAULT true,
  creado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now()
);

-- 3. Planes por proyecto
CREATE TABLE IF NOT EXISTS public.planes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proyecto_id uuid NOT NULL REFERENCES public.proyectos_venta(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  subtitulo text DEFAULT '',
  etiqueta_destacada text DEFAULT '',
  caracteristicas jsonb NOT NULL DEFAULT '[]'::jsonb,
  es_a_medida boolean NOT NULL DEFAULT false,
  setup_inicial_mxn numeric(12,2) NOT NULL DEFAULT 0,
  tarifa_mensual_colab_mxn numeric(12,2) NOT NULL DEFAULT 0,
  minimo_mensual_mxn numeric(12,2) NOT NULL DEFAULT 0,
  descuento_anual_pct numeric(5,2) NOT NULL DEFAULT 15,
  notas text DEFAULT '',
  orden int NOT NULL DEFAULT 1,
  activo boolean NOT NULL DEFAULT true,
  creado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  UNIQUE (proyecto_id, nombre)
);

-- 4. Módulos adicionales por proyecto
CREATE TABLE IF NOT EXISTS public.modulos_adicionales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proyecto_id uuid NOT NULL REFERENCES public.proyectos_venta(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  descripcion text DEFAULT '',
  tipo_cobro text NOT NULL CHECK (tipo_cobro IN ('unico', 'mensual_fijo', 'mensual_colab')),
  precio_mxn numeric(12,2) NOT NULL DEFAULT 0,
  activo boolean NOT NULL DEFAULT true,
  creado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  UNIQUE (proyecto_id, nombre)
);

-- 5. Cotizaciones B2B
CREATE TABLE IF NOT EXISTS public.cotizaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  folio text NOT NULL UNIQUE,
  proyecto_id uuid NOT NULL REFERENCES public.proyectos_venta(id),
  cliente_empresa text NOT NULL,
  contacto text DEFAULT '',
  sector text DEFAULT '',
  colaboradores int NOT NULL DEFAULT 1 CHECK (colaboradores > 0),
  sedes int NOT NULL DEFAULT 1 CHECK (sedes > 0),
  plan_id uuid REFERENCES public.planes(id),
  modulos_seleccionados jsonb NOT NULL DEFAULT '[]'::jsonb,
  modalidad text NOT NULL CHECK (modalidad IN ('mensual', 'anual', 'piloto')),
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  iva_pct numeric(5,2) NOT NULL DEFAULT 16,
  total numeric(12,2) NOT NULL DEFAULT 0,
  estatus text NOT NULL DEFAULT 'borrador' CHECK (estatus IN ('borrador', 'enviada', 'aprobada', 'rechazada')),
  notas text DEFAULT '',
  creado_por uuid REFERENCES auth.users(id),
  fecha timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now()
);

-- Índices para llaves foráneas y consultas frecuentes
CREATE INDEX IF NOT EXISTS idx_planes_proyecto_id ON public.planes(proyecto_id);
CREATE INDEX IF NOT EXISTS idx_modulos_proyecto_id ON public.modulos_adicionales(proyecto_id);
CREATE INDEX IF NOT EXISTS idx_cotizaciones_proyecto_id ON public.cotizaciones(proyecto_id);
CREATE INDEX IF NOT EXISTS idx_cotizaciones_plan_id ON public.cotizaciones(plan_id);
CREATE INDEX IF NOT EXISTS idx_cotizaciones_creado_por ON public.cotizaciones(creado_por);

-- Triggers para updated_at
CREATE OR REPLACE FUNCTION public.set_actualizado_en()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.actualizado_en = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_proyectos_upd ON public.proyectos_venta;
CREATE TRIGGER trg_proyectos_upd
  BEFORE UPDATE ON public.proyectos_venta
  FOR EACH ROW EXECUTE FUNCTION public.set_actualizado_en();

DROP TRIGGER IF EXISTS trg_planes_upd ON public.planes;
CREATE TRIGGER trg_planes_upd
  BEFORE UPDATE ON public.planes
  FOR EACH ROW EXECUTE FUNCTION public.set_actualizado_en();

DROP TRIGGER IF EXISTS trg_modulos_upd ON public.modulos_adicionales;
CREATE TRIGGER trg_modulos_upd
  BEFORE UPDATE ON public.modulos_adicionales
  FOR EACH ROW EXECUTE FUNCTION public.set_actualizado_en();

DROP TRIGGER IF EXISTS trg_cotizaciones_upd ON public.cotizaciones;
CREATE TRIGGER trg_cotizaciones_upd
  BEFORE UPDATE ON public.cotizaciones
  FOR EACH ROW EXECUTE FUNCTION public.set_actualizado_en();

-- ============================================================================
-- RLS (Row Level Security) ESTRICTO
-- Ningún usuario anónimo ni externo puede leer ni escribir.
-- ============================================================================
ALTER TABLE public.usuarios_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proyectos_venta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.planes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modulos_adicionales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cotizaciones ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.usuarios_roles FROM anon;
REVOKE ALL ON TABLE public.proyectos_venta FROM anon;
REVOKE ALL ON TABLE public.planes FROM anon;
REVOKE ALL ON TABLE public.modulos_adicionales FROM anon;
REVOKE ALL ON TABLE public.cotizaciones FROM anon;

-- usuarios_roles
DROP POLICY IF EXISTS "roles_select_propio_o_admin" ON public.usuarios_roles;
CREATE POLICY "roles_select_propio_o_admin" ON public.usuarios_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.es_admin());

DROP POLICY IF EXISTS "roles_admin_manage" ON public.usuarios_roles;
CREATE POLICY "roles_admin_manage" ON public.usuarios_roles
  FOR ALL TO authenticated
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

-- proyectos_venta
DROP POLICY IF EXISTS "proyectos_select_auth" ON public.proyectos_venta;
CREATE POLICY "proyectos_select_auth" ON public.proyectos_venta
  FOR SELECT TO authenticated
  USING (public.es_admin_o_ventas());

DROP POLICY IF EXISTS "proyectos_write_admin" ON public.proyectos_venta;
CREATE POLICY "proyectos_write_admin" ON public.proyectos_venta
  FOR ALL TO authenticated
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

-- planes
DROP POLICY IF EXISTS "planes_select_auth" ON public.planes;
CREATE POLICY "planes_select_auth" ON public.planes
  FOR SELECT TO authenticated
  USING (public.es_admin_o_ventas());

DROP POLICY IF EXISTS "planes_write_admin" ON public.planes;
CREATE POLICY "planes_write_admin" ON public.planes
  FOR ALL TO authenticated
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

-- modulos_adicionales
DROP POLICY IF EXISTS "modulos_select_auth" ON public.modulos_adicionales;
CREATE POLICY "modulos_select_auth" ON public.modulos_adicionales
  FOR SELECT TO authenticated
  USING (public.es_admin_o_ventas());

DROP POLICY IF EXISTS "modulos_write_admin" ON public.modulos_adicionales;
CREATE POLICY "modulos_write_admin" ON public.modulos_adicionales
  FOR ALL TO authenticated
  USING (public.es_admin())
  WITH CHECK (public.es_admin());

-- cotizaciones (admin y ventas pueden leer, crear y actualizar; solo admin elimina)
DROP POLICY IF EXISTS "cotizaciones_select_auth" ON public.cotizaciones;
CREATE POLICY "cotizaciones_select_auth" ON public.cotizaciones
  FOR SELECT TO authenticated
  USING (public.es_admin_o_ventas());

DROP POLICY IF EXISTS "cotizaciones_insert_auth" ON public.cotizaciones;
CREATE POLICY "cotizaciones_insert_auth" ON public.cotizaciones
  FOR INSERT TO authenticated
  WITH CHECK (public.es_admin_o_ventas());

DROP POLICY IF EXISTS "cotizaciones_update_auth" ON public.cotizaciones;
CREATE POLICY "cotizaciones_update_auth" ON public.cotizaciones
  FOR UPDATE TO authenticated
  USING (public.es_admin_o_ventas())
  WITH CHECK (public.es_admin_o_ventas());

DROP POLICY IF EXISTS "cotizaciones_delete_admin" ON public.cotizaciones;
CREATE POLICY "cotizaciones_delete_admin" ON public.cotizaciones
  FOR DELETE TO authenticated
  USING (public.es_admin());

-- ============================================================================
-- DATOS SEMILLA (Seed Data) - Proyecto AEGIS + 3 Planes + Módulos
-- ============================================================================
INSERT INTO public.usuarios_roles (user_id, email, rol)
VALUES ('5d11f5b0-ca86-40f9-87b0-a52e31531dec', 'herrera.kpc18@gmail.com', 'admin')
ON CONFLICT (user_id) DO UPDATE
  SET email = EXCLUDED.email,
      rol = EXCLUDED.rol;

INSERT INTO public.proyectos_venta (nombre, slug, descripcion, activo)
VALUES (
  'AEGIS',
  'aegis',
  'Plataforma B2B de asistencia biométrica, geocercas y control operativo.',
  true
)
ON CONFLICT (slug) DO NOTHING;

WITH aegis AS (
  SELECT id FROM public.proyectos_venta WHERE slug = 'aegis' LIMIT 1
)
INSERT INTO public.planes (
  proyecto_id, nombre, subtitulo, etiqueta_destacada, caracteristicas,
  es_a_medida, setup_inicial_mxn, tarifa_mensual_colab_mxn, minimo_mensual_mxn,
  descuento_anual_pct, notas, orden, activo
)
SELECT
  aegis.id,
  v.nombre,
  v.subtitulo,
  v.etiqueta_destacada,
  v.caracteristicas::jsonb,
  v.es_a_medida,
  v.setup_inicial_mxn,
  v.tarifa_mensual_colab_mxn,
  v.minimo_mensual_mxn,
  v.descuento_anual_pct,
  v.notas,
  v.orden,
  true
FROM aegis
CROSS JOIN (
  VALUES
    (
      'Esencial',
      'Versión estándar cerrada, sin cambios a la medida. Cumple norma básica.',
      '',
      '["PWA de pase de lista","Reconocimiento facial y geocerca","Bitácora de pases","Exportación a Excel"]',
      false,
      15000.00,
      55.00,
      5000.00,
      15.00,
      'Implementación estándar rápida. No incluye desarrollos a la medida ni personalización de marca.',
      1
    ),
    (
      'Profesional',
      'Todo lo de Esencial más control de fatiga, roles y capacitación.',
      'Más elegido',
      '["Todo lo de Esencial","Prueba de vida activa","Tablero de cobertura y fatiga","Roles y permisos por grupo","Capacitación inicial"]',
      false,
      25000.00,
      75.00,
      7500.00,
      15.00,
      'Ideal para operaciones multi-sede y contratos con auditoría frecuente.',
      2
    ),
    (
      'Corporativo',
      'Solución a la medida con marca propia, reportes y soporte prioritario.',
      'A la medida',
      '["Todo lo de Profesional","Marca y reportes a la medida","Acompañamiento de implementación","Soporte prioritario"]',
      true,
      45000.00,
      95.00,
      12000.00,
      18.00,
      'Requiere levantamiento técnico para integraciones o flujos especiales.',
      3
    )
) AS v(
  nombre, subtitulo, etiqueta_destacada, caracteristicas, es_a_medida,
  setup_inicial_mxn, tarifa_mensual_colab_mxn, minimo_mensual_mxn,
  descuento_anual_pct, notas, orden
)
ON CONFLICT (proyecto_id, nombre) DO NOTHING;

WITH aegis AS (
  SELECT id FROM public.proyectos_venta WHERE slug = 'aegis' LIMIT 1
)
INSERT INTO public.modulos_adicionales (proyecto_id, nombre, descripcion, tipo_cobro, precio_mxn, activo)
SELECT aegis.id, v.nombre, v.descripcion, v.tipo_cobro, v.precio_mxn, true
FROM aegis
CROSS JOIN (
  VALUES
    ('Sede / Geocerca adicional', 'Alta y calibración de geocerca y parámetros de red por sitio.', 'unico', 2500.00),
    ('Capacitación extra en sitio o remota', 'Sesión adicional para supervisores y administradores.', 'unico', 3500.00),
    ('Respaldo automático en Google Drive', 'Sincronización diaria de bitácoras y evidencia.', 'mensual_fijo', 1200.00),
    ('Validación híbrida por red (Wi-Fi / IP / MAC)', 'Soporte para sótanos o zonas sin cobertura GPS.', 'mensual_colab', 12.00)
) AS v(nombre, descripcion, tipo_cobro, precio_mxn)
ON CONFLICT (proyecto_id, nombre) DO NOTHING;