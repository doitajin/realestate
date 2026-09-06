import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Creates the ~52 tables that exist in the database but were never emitted by a
 * migration file (they were added after the 20260816 baseline snapshot while the
 * DB was maintained with PAYLOAD_DB_PUSH). Generated from the live schema by
 * scripts/gen-missing-tables-migration.ts — every statement is idempotent.
 *
 * This is the missing piece that lets `payload migrate` build the schema on a
 * fresh database end-to-end.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = '_locales' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "_locales" AS ENUM ('en', 'ar');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_agent_applications_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_agent_applications_status" AS ENUM ('pending', 'approved', 'rejected');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_agent_availability_block_reason' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_agent_availability_block_reason" AS ENUM ('leave', 'meeting', 'personal', 'training', 'other');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_agent_availability_day_of_week' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_agent_availability_day_of_week" AS ENUM ('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_agent_availability_kind' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_agent_availability_kind" AS ENUM ('recurring', 'blocked');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_audit_logs_action' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_audit_logs_action" AS ENUM ('user_created', 'user_suspended', 'user_reactivated', 'user_deleted', 'role_changed', 'role_created', 'role_updated', 'role_deleted', 'permission_changed', 'property_published', 'property_archived', 'price_changed', 'lead_assigned', 'lead_status_changed', 'viewing_cancelled', 'settings_changed');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_document_types_access_level' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_document_types_access_level" AS ENUM ('public', 'customer', 'agent', 'manager', 'admin', 'super_admin');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_feature_flags_environment' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_feature_flags_environment" AS ENUM ('all', 'development', 'production');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_follow_ups_priority' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_follow_ups_priority" AS ENUM ('low', 'normal', 'high', 'urgent');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_follow_ups_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_follow_ups_status" AS ENUM ('pending', 'in_progress', 'completed', 'cancelled', 'overdue');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_lead_activities_outcome' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_lead_activities_outcome" AS ENUM ('answered', 'no_answer', 'busy', 'interested', 'not_interested', 'call_back');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_lead_activities_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_lead_activities_type" AS ENUM ('call', 'whatsapp', 'email', 'meeting', 'note', 'viewing', 'follow_up', 'status_change');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_notification_templates_category' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_notification_templates_category" AS ENUM ('enquiry', 'viewing', 'property', 'lead', 'account', 'system');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_notification_templates_channel' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_notification_templates_channel" AS ENUM ('in_app', 'email', 'both');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_notifications_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_notifications_type" AS ENUM ('system', 'lead', 'viewing', 'property', 'enquiry');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_plugin_ai_instructions_field_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_plugin_ai_instructions_field_type" AS ENUM ('text', 'textarea', 'upload', 'richText');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_plugin_ai_instructions_model_id' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_plugin_ai_instructions_model_id" AS ENUM ('central');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_projects_milestones_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_projects_milestones_status" AS ENUM ('completed', 'in_progress', 'upcoming');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_properties_agent_assignments_assignment_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_properties_agent_assignments_assignment_type" AS ENUM ('primary', 'secondary');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_properties_property_documents_access_level' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_properties_property_documents_access_level" AS ENUM ('public', 'customer', 'agent', 'manager', 'admin', 'super_admin');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_properties_utilities_availability' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_properties_utilities_availability" AS ENUM ('available', 'not_available', 'unknown');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_properties_videos_provider' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_properties_videos_provider" AS ENUM ('youtube', 'vimeo', 'self_hosted');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_properties_view_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_properties_view_type" AS ENUM ('sea', 'mountain', 'garden', 'pool', 'city', 'street', 'community', 'park');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_property_custom_fields_field_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_property_custom_fields_field_type" AS ENUM ('text', 'textarea', 'number', 'decimal', 'boolean', 'select', 'multi_select', 'radio', 'checkbox', 'date', 'datetime', 'time', 'url', 'email', 'phone', 'measurement', 'image', 'file');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_property_custom_fields_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_property_custom_fields_status" AS ENUM ('active', 'inactive');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_property_custom_fields_visibility' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_property_custom_fields_visibility" AS ENUM ('public', 'agent', 'internal');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_saved_searches_furnishing' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_saved_searches_furnishing" AS ENUM ('unfurnished', 'semi_furnished', 'fully_furnished');
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_saved_searches_purpose' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE "enum_saved_searches_purpose" AS ENUM ('sale', 'rent');
  END IF;
END $$;`))
  await db.execute(sql.raw(`--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: agent_applications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."agent_applications" (
    id integer NOT NULL,
    email character varying NOT NULL,
    license_number character varying,
    experience_years numeric,
    photo_id integer,
    agree_to_terms boolean DEFAULT false NOT NULL,
    status public.enum_agent_applications_status DEFAULT 'pending'::public.enum_agent_applications_status NOT NULL,
    submitted_by_id integer,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: agent_applications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."agent_applications_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: agent_applications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.agent_applications_id_seq OWNED BY public.agent_applications.id;


--
-- Name: agent_applications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_applications ALTER COLUMN id SET DEFAULT nextval('public.agent_applications_id_seq'::regclass);


--
-- Name: agent_applications agent_applications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_applications
    ADD CONSTRAINT agent_applications_pkey PRIMARY KEY (id);


--
-- Name: agent_applications_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "agent_applications_created_at_idx" ON "public"."agent_applications" USING btree (created_at);


--
-- Name: agent_applications_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "agent_applications_email_idx" ON "public"."agent_applications" USING btree (email);


--
-- Name: agent_applications_photo_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "agent_applications_photo_idx" ON "public"."agent_applications" USING btree (photo_id);


--
-- Name: agent_applications_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "agent_applications_status_idx" ON "public"."agent_applications" USING btree (status);


--
-- Name: agent_applications_submitted_by_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "agent_applications_submitted_by_idx" ON "public"."agent_applications" USING btree (submitted_by_id);


--
-- Name: agent_applications_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "agent_applications_updated_at_idx" ON "public"."agent_applications" USING btree (updated_at);


--
-- Name: agent_applications agent_applications_photo_id_media_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_applications
    ADD CONSTRAINT agent_applications_photo_id_media_id_fk FOREIGN KEY (photo_id) REFERENCES public.media(id) ON DELETE SET NULL;


--
-- Name: agent_applications agent_applications_submitted_by_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_applications
    ADD CONSTRAINT agent_applications_submitted_by_id_users_id_fk FOREIGN KEY (submitted_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: agent_applications_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."agent_applications_locales" (
    full_name character varying NOT NULL,
    phone character varying,
    agency character varying,
    location character varying,
    bio character varying,
    review_notes character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: agent_applications_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."agent_applications_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: agent_applications_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.agent_applications_locales_id_seq OWNED BY public.agent_applications_locales.id;


--
-- Name: agent_applications_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_applications_locales ALTER COLUMN id SET DEFAULT nextval('public.agent_applications_locales_id_seq'::regclass);


--
-- Name: agent_applications_locales agent_applications_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_applications_locales
    ADD CONSTRAINT agent_applications_locales_pkey PRIMARY KEY (id);


--
-- Name: agent_applications_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "agent_applications_locales_locale_parent_id_unique" ON "public"."agent_applications_locales" USING btree (_locale, _parent_id);


--
-- Name: agent_applications_locales agent_applications_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_applications_locales
    ADD CONSTRAINT agent_applications_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.agent_applications(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: agent_availability; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."agent_availability" (
    id integer NOT NULL,
    agent_id integer,
    kind public.enum_agent_availability_kind DEFAULT 'recurring'::public.enum_agent_availability_kind NOT NULL,
    day_of_week public.enum_agent_availability_day_of_week,
    enabled boolean DEFAULT true,
    block_start timestamp(3) with time zone,
    block_end timestamp(3) with time zone,
    block_reason public.enum_agent_availability_block_reason,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: agent_availability_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."agent_availability_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: agent_availability_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.agent_availability_id_seq OWNED BY public.agent_availability.id;


--
-- Name: agent_availability id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_availability ALTER COLUMN id SET DEFAULT nextval('public.agent_availability_id_seq'::regclass);


--
-- Name: agent_availability agent_availability_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_availability
    ADD CONSTRAINT agent_availability_pkey PRIMARY KEY (id);


--
-- Name: agent_availability_agent_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "agent_availability_agent_idx" ON "public"."agent_availability" USING btree (agent_id);


--
-- Name: agent_availability_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "agent_availability_created_at_idx" ON "public"."agent_availability" USING btree (created_at);


--
-- Name: agent_availability_kind_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "agent_availability_kind_idx" ON "public"."agent_availability" USING btree (kind);


--
-- Name: agent_availability_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "agent_availability_updated_at_idx" ON "public"."agent_availability" USING btree (updated_at);


--
-- Name: agent_availability agent_availability_agent_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_availability
    ADD CONSTRAINT agent_availability_agent_id_users_id_fk FOREIGN KEY (agent_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: agent_availability_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."agent_availability_locales" (
    timezone character varying,
    start_time character varying,
    end_time character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: agent_availability_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."agent_availability_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: agent_availability_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.agent_availability_locales_id_seq OWNED BY public.agent_availability_locales.id;


--
-- Name: agent_availability_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_availability_locales ALTER COLUMN id SET DEFAULT nextval('public.agent_availability_locales_id_seq'::regclass);


--
-- Name: agent_availability_locales agent_availability_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_availability_locales
    ADD CONSTRAINT agent_availability_locales_pkey PRIMARY KEY (id);


--
-- Name: agent_availability_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "agent_availability_locales_locale_parent_id_unique" ON "public"."agent_availability_locales" USING btree (_locale, _parent_id);


--
-- Name: agent_availability_locales agent_availability_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_availability_locales
    ADD CONSTRAINT agent_availability_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.agent_availability(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: amenity_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."amenity_categories" (
    id integer NOT NULL,
    slug character varying NOT NULL,
    is_active boolean DEFAULT true,
    sort_order numeric DEFAULT 0,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: amenity_categories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."amenity_categories_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: amenity_categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.amenity_categories_id_seq OWNED BY public.amenity_categories.id;


--
-- Name: amenity_categories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.amenity_categories ALTER COLUMN id SET DEFAULT nextval('public.amenity_categories_id_seq'::regclass);


--
-- Name: amenity_categories amenity_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.amenity_categories
    ADD CONSTRAINT amenity_categories_pkey PRIMARY KEY (id);


--
-- Name: amenity_categories_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "amenity_categories_created_at_idx" ON "public"."amenity_categories" USING btree (created_at);


--
-- Name: amenity_categories_slug_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "amenity_categories_slug_idx" ON "public"."amenity_categories" USING btree (slug);


--
-- Name: amenity_categories_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "amenity_categories_updated_at_idx" ON "public"."amenity_categories" USING btree (updated_at);


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: amenity_categories_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."amenity_categories_locales" (
    name character varying NOT NULL,
    description character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: amenity_categories_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."amenity_categories_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: amenity_categories_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.amenity_categories_locales_id_seq OWNED BY public.amenity_categories_locales.id;


--
-- Name: amenity_categories_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.amenity_categories_locales ALTER COLUMN id SET DEFAULT nextval('public.amenity_categories_locales_id_seq'::regclass);


--
-- Name: amenity_categories_locales amenity_categories_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.amenity_categories_locales
    ADD CONSTRAINT amenity_categories_locales_pkey PRIMARY KEY (id);


--
-- Name: amenity_categories_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "amenity_categories_locales_locale_parent_id_unique" ON "public"."amenity_categories_locales" USING btree (_locale, _parent_id);


--
-- Name: amenity_categories_locales amenity_categories_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.amenity_categories_locales
    ADD CONSTRAINT amenity_categories_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.amenity_categories(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."audit_logs" (
    id integer NOT NULL,
    actor_id integer,
    action public.enum_audit_logs_action NOT NULL,
    resource character varying,
    resource_id character varying,
    old_value jsonb,
    new_value jsonb,
    ip character varying,
    user_agent character varying,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."audit_logs_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.audit_logs_id_seq OWNED BY public.audit_logs.id;


--
-- Name: audit_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs ALTER COLUMN id SET DEFAULT nextval('public.audit_logs_id_seq'::regclass);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: audit_logs_action_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "audit_logs_action_idx" ON "public"."audit_logs" USING btree (action);


--
-- Name: audit_logs_actor_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "audit_logs_actor_idx" ON "public"."audit_logs" USING btree (actor_id);


--
-- Name: audit_logs_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "audit_logs_created_at_idx" ON "public"."audit_logs" USING btree (created_at);


--
-- Name: audit_logs_resource_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "audit_logs_resource_id_idx" ON "public"."audit_logs" USING btree (resource_id);


--
-- Name: audit_logs_resource_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "audit_logs_resource_idx" ON "public"."audit_logs" USING btree (resource);


--
-- Name: audit_logs_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "audit_logs_updated_at_idx" ON "public"."audit_logs" USING btree (updated_at);


--
-- Name: audit_logs audit_logs_actor_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_actor_id_users_id_fk FOREIGN KEY (actor_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: document_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."document_types" (
    id integer NOT NULL,
    slug character varying NOT NULL,
    access_level public.enum_document_types_access_level DEFAULT 'admin'::public.enum_document_types_access_level NOT NULL,
    required boolean DEFAULT false,
    is_active boolean DEFAULT true,
    sort_order numeric DEFAULT 0,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: document_types_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."document_types_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: document_types_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.document_types_id_seq OWNED BY public.document_types.id;


--
-- Name: document_types id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document_types ALTER COLUMN id SET DEFAULT nextval('public.document_types_id_seq'::regclass);


--
-- Name: document_types document_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document_types
    ADD CONSTRAINT document_types_pkey PRIMARY KEY (id);


--
-- Name: document_types_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "document_types_created_at_idx" ON "public"."document_types" USING btree (created_at);


--
-- Name: document_types_slug_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "document_types_slug_idx" ON "public"."document_types" USING btree (slug);


--
-- Name: document_types_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "document_types_updated_at_idx" ON "public"."document_types" USING btree (updated_at);


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: document_types_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."document_types_locales" (
    name character varying NOT NULL,
    description character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: document_types_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."document_types_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: document_types_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.document_types_locales_id_seq OWNED BY public.document_types_locales.id;


--
-- Name: document_types_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document_types_locales ALTER COLUMN id SET DEFAULT nextval('public.document_types_locales_id_seq'::regclass);


--
-- Name: document_types_locales document_types_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document_types_locales
    ADD CONSTRAINT document_types_locales_pkey PRIMARY KEY (id);


--
-- Name: document_types_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "document_types_locales_locale_parent_id_unique" ON "public"."document_types_locales" USING btree (_locale, _parent_id);


--
-- Name: document_types_locales document_types_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document_types_locales
    ADD CONSTRAINT document_types_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.document_types(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: enquiries_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."enquiries_locales" (
    guest_name character varying,
    guest_phone character varying,
    message character varying NOT NULL,
    internal_notes character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: enquiries_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."enquiries_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: enquiries_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.enquiries_locales_id_seq OWNED BY public.enquiries_locales.id;


--
-- Name: enquiries_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enquiries_locales ALTER COLUMN id SET DEFAULT nextval('public.enquiries_locales_id_seq'::regclass);


--
-- Name: enquiries_locales enquiries_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enquiries_locales
    ADD CONSTRAINT enquiries_locales_pkey PRIMARY KEY (id);


--
-- Name: enquiries_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "enquiries_locales_locale_parent_id_unique" ON "public"."enquiries_locales" USING btree (_locale, _parent_id);


--
-- Name: enquiries_locales enquiries_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enquiries_locales
    ADD CONSTRAINT enquiries_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.enquiries(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: feature_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."feature_categories" (
    id integer NOT NULL,
    slug character varying NOT NULL,
    is_active boolean DEFAULT true,
    sort_order numeric DEFAULT 0,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: feature_categories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."feature_categories_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: feature_categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.feature_categories_id_seq OWNED BY public.feature_categories.id;


--
-- Name: feature_categories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feature_categories ALTER COLUMN id SET DEFAULT nextval('public.feature_categories_id_seq'::regclass);


--
-- Name: feature_categories feature_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feature_categories
    ADD CONSTRAINT feature_categories_pkey PRIMARY KEY (id);


--
-- Name: feature_categories_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "feature_categories_created_at_idx" ON "public"."feature_categories" USING btree (created_at);


--
-- Name: feature_categories_slug_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "feature_categories_slug_idx" ON "public"."feature_categories" USING btree (slug);


--
-- Name: feature_categories_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "feature_categories_updated_at_idx" ON "public"."feature_categories" USING btree (updated_at);


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: feature_categories_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."feature_categories_locales" (
    name character varying NOT NULL,
    description character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: feature_categories_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."feature_categories_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: feature_categories_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.feature_categories_locales_id_seq OWNED BY public.feature_categories_locales.id;


--
-- Name: feature_categories_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feature_categories_locales ALTER COLUMN id SET DEFAULT nextval('public.feature_categories_locales_id_seq'::regclass);


--
-- Name: feature_categories_locales feature_categories_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feature_categories_locales
    ADD CONSTRAINT feature_categories_locales_pkey PRIMARY KEY (id);


--
-- Name: feature_categories_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "feature_categories_locales_locale_parent_id_unique" ON "public"."feature_categories_locales" USING btree (_locale, _parent_id);


--
-- Name: feature_categories_locales feature_categories_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feature_categories_locales
    ADD CONSTRAINT feature_categories_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.feature_categories(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: feature_flags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."feature_flags" (
    id integer NOT NULL,
    key character varying NOT NULL,
    enabled boolean DEFAULT false,
    environment public.enum_feature_flags_environment DEFAULT 'all'::public.enum_feature_flags_environment,
    rollout numeric DEFAULT 100,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: feature_flags_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."feature_flags_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: feature_flags_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.feature_flags_id_seq OWNED BY public.feature_flags.id;


--
-- Name: feature_flags id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feature_flags ALTER COLUMN id SET DEFAULT nextval('public.feature_flags_id_seq'::regclass);


--
-- Name: feature_flags feature_flags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feature_flags
    ADD CONSTRAINT feature_flags_pkey PRIMARY KEY (id);


--
-- Name: feature_flags_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "feature_flags_created_at_idx" ON "public"."feature_flags" USING btree (created_at);


--
-- Name: feature_flags_enabled_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "feature_flags_enabled_idx" ON "public"."feature_flags" USING btree (enabled);


--
-- Name: feature_flags_key_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "feature_flags_key_idx" ON "public"."feature_flags" USING btree (key);


--
-- Name: feature_flags_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "feature_flags_updated_at_idx" ON "public"."feature_flags" USING btree (updated_at);


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: feature_flags_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."feature_flags_locales" (
    label character varying,
    description character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: feature_flags_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."feature_flags_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: feature_flags_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.feature_flags_locales_id_seq OWNED BY public.feature_flags_locales.id;


--
-- Name: feature_flags_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feature_flags_locales ALTER COLUMN id SET DEFAULT nextval('public.feature_flags_locales_id_seq'::regclass);


--
-- Name: feature_flags_locales feature_flags_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feature_flags_locales
    ADD CONSTRAINT feature_flags_locales_pkey PRIMARY KEY (id);


--
-- Name: feature_flags_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "feature_flags_locales_locale_parent_id_unique" ON "public"."feature_flags_locales" USING btree (_locale, _parent_id);


--
-- Name: feature_flags_locales feature_flags_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feature_flags_locales
    ADD CONSTRAINT feature_flags_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.feature_flags(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: features; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."features" (
    id integer NOT NULL,
    slug character varying NOT NULL,
    category_id integer,
    icon character varying,
    is_active boolean DEFAULT true,
    sort_order numeric DEFAULT 0,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: features_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."features_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: features_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.features_id_seq OWNED BY public.features.id;


--
-- Name: features id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.features ALTER COLUMN id SET DEFAULT nextval('public.features_id_seq'::regclass);


--
-- Name: features features_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.features
    ADD CONSTRAINT features_pkey PRIMARY KEY (id);


--
-- Name: features_category_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "features_category_idx" ON "public"."features" USING btree (category_id);


--
-- Name: features_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "features_created_at_idx" ON "public"."features" USING btree (created_at);


--
-- Name: features_is_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "features_is_active_idx" ON "public"."features" USING btree (is_active);


--
-- Name: features_slug_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "features_slug_idx" ON "public"."features" USING btree (slug);


--
-- Name: features_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "features_updated_at_idx" ON "public"."features" USING btree (updated_at);


--
-- Name: features features_category_id_feature_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.features
    ADD CONSTRAINT features_category_id_feature_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.feature_categories(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: features_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."features_locales" (
    name character varying NOT NULL,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: features_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."features_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: features_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.features_locales_id_seq OWNED BY public.features_locales.id;


--
-- Name: features_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.features_locales ALTER COLUMN id SET DEFAULT nextval('public.features_locales_id_seq'::regclass);


--
-- Name: features_locales features_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.features_locales
    ADD CONSTRAINT features_locales_pkey PRIMARY KEY (id);


--
-- Name: features_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "features_locales_locale_parent_id_unique" ON "public"."features_locales" USING btree (_locale, _parent_id);


--
-- Name: features_locales features_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.features_locales
    ADD CONSTRAINT features_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.features(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: follow_ups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."follow_ups" (
    id integer NOT NULL,
    lead_id integer,
    agent_id integer,
    priority public.enum_follow_ups_priority DEFAULT 'normal'::public.enum_follow_ups_priority,
    due_date timestamp(3) with time zone NOT NULL,
    status public.enum_follow_ups_status DEFAULT 'pending'::public.enum_follow_ups_status NOT NULL,
    completed_at timestamp(3) with time zone,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: follow_ups_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."follow_ups_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: follow_ups_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.follow_ups_id_seq OWNED BY public.follow_ups.id;


--
-- Name: follow_ups id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.follow_ups ALTER COLUMN id SET DEFAULT nextval('public.follow_ups_id_seq'::regclass);


--
-- Name: follow_ups follow_ups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.follow_ups
    ADD CONSTRAINT follow_ups_pkey PRIMARY KEY (id);


--
-- Name: follow_ups_agent_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "follow_ups_agent_idx" ON "public"."follow_ups" USING btree (agent_id);


--
-- Name: follow_ups_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "follow_ups_created_at_idx" ON "public"."follow_ups" USING btree (created_at);


--
-- Name: follow_ups_due_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "follow_ups_due_date_idx" ON "public"."follow_ups" USING btree (due_date);


--
-- Name: follow_ups_lead_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "follow_ups_lead_idx" ON "public"."follow_ups" USING btree (lead_id);


--
-- Name: follow_ups_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "follow_ups_status_idx" ON "public"."follow_ups" USING btree (status);


--
-- Name: follow_ups_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "follow_ups_updated_at_idx" ON "public"."follow_ups" USING btree (updated_at);


--
-- Name: follow_ups follow_ups_agent_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.follow_ups
    ADD CONSTRAINT follow_ups_agent_id_users_id_fk FOREIGN KEY (agent_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: follow_ups follow_ups_lead_id_enquiries_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.follow_ups
    ADD CONSTRAINT follow_ups_lead_id_enquiries_id_fk FOREIGN KEY (lead_id) REFERENCES public.enquiries(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: follow_ups_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."follow_ups_locales" (
    title character varying NOT NULL,
    due_time character varying,
    notes character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: follow_ups_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."follow_ups_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: follow_ups_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.follow_ups_locales_id_seq OWNED BY public.follow_ups_locales.id;


--
-- Name: follow_ups_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.follow_ups_locales ALTER COLUMN id SET DEFAULT nextval('public.follow_ups_locales_id_seq'::regclass);


--
-- Name: follow_ups_locales follow_ups_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.follow_ups_locales
    ADD CONSTRAINT follow_ups_locales_pkey PRIMARY KEY (id);


--
-- Name: follow_ups_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "follow_ups_locales_locale_parent_id_unique" ON "public"."follow_ups_locales" USING btree (_locale, _parent_id);


--
-- Name: follow_ups_locales follow_ups_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.follow_ups_locales
    ADD CONSTRAINT follow_ups_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.follow_ups(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: lead_activities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."lead_activities" (
    id integer NOT NULL,
    lead_id integer NOT NULL,
    agent_id integer,
    type public.enum_lead_activities_type DEFAULT 'note'::public.enum_lead_activities_type NOT NULL,
    outcome public.enum_lead_activities_outcome,
    duration_minutes numeric,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: lead_activities_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."lead_activities_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lead_activities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lead_activities_id_seq OWNED BY public.lead_activities.id;


--
-- Name: lead_activities id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_activities ALTER COLUMN id SET DEFAULT nextval('public.lead_activities_id_seq'::regclass);


--
-- Name: lead_activities lead_activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_activities
    ADD CONSTRAINT lead_activities_pkey PRIMARY KEY (id);


--
-- Name: lead_activities_agent_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "lead_activities_agent_idx" ON "public"."lead_activities" USING btree (agent_id);


--
-- Name: lead_activities_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "lead_activities_created_at_idx" ON "public"."lead_activities" USING btree (created_at);


--
-- Name: lead_activities_lead_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "lead_activities_lead_idx" ON "public"."lead_activities" USING btree (lead_id);


--
-- Name: lead_activities_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "lead_activities_type_idx" ON "public"."lead_activities" USING btree (type);


--
-- Name: lead_activities_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "lead_activities_updated_at_idx" ON "public"."lead_activities" USING btree (updated_at);


--
-- Name: lead_activities lead_activities_agent_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_activities
    ADD CONSTRAINT lead_activities_agent_id_users_id_fk FOREIGN KEY (agent_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: lead_activities lead_activities_lead_id_enquiries_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_activities
    ADD CONSTRAINT lead_activities_lead_id_enquiries_id_fk FOREIGN KEY (lead_id) REFERENCES public.enquiries(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: lead_activities_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."lead_activities_locales" (
    summary character varying NOT NULL,
    notes character varying,
    next_action character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: lead_activities_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."lead_activities_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lead_activities_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lead_activities_locales_id_seq OWNED BY public.lead_activities_locales.id;


--
-- Name: lead_activities_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_activities_locales ALTER COLUMN id SET DEFAULT nextval('public.lead_activities_locales_id_seq'::regclass);


--
-- Name: lead_activities_locales lead_activities_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_activities_locales
    ADD CONSTRAINT lead_activities_locales_pkey PRIMARY KEY (id);


--
-- Name: lead_activities_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "lead_activities_locales_locale_parent_id_unique" ON "public"."lead_activities_locales" USING btree (_locale, _parent_id);


--
-- Name: lead_activities_locales lead_activities_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_activities_locales
    ADD CONSTRAINT lead_activities_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.lead_activities(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: notification_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."notification_templates" (
    id integer NOT NULL,
    key character varying NOT NULL,
    name character varying NOT NULL,
    category public.enum_notification_templates_category DEFAULT 'system'::public.enum_notification_templates_category,
    channel public.enum_notification_templates_channel DEFAULT 'both'::public.enum_notification_templates_channel,
    enabled boolean DEFAULT true,
    subject character varying,
    body character varying NOT NULL,
    sample_data jsonb,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: notification_templates_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."notification_templates_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notification_templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notification_templates_id_seq OWNED BY public.notification_templates.id;


--
-- Name: notification_templates id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_templates ALTER COLUMN id SET DEFAULT nextval('public.notification_templates_id_seq'::regclass);


--
-- Name: notification_templates notification_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_templates
    ADD CONSTRAINT notification_templates_pkey PRIMARY KEY (id);


--
-- Name: notification_templates_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "notification_templates_created_at_idx" ON "public"."notification_templates" USING btree (created_at);


--
-- Name: notification_templates_enabled_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "notification_templates_enabled_idx" ON "public"."notification_templates" USING btree (enabled);


--
-- Name: notification_templates_key_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "notification_templates_key_idx" ON "public"."notification_templates" USING btree (key);


--
-- Name: notification_templates_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "notification_templates_updated_at_idx" ON "public"."notification_templates" USING btree (updated_at);


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: notification_templates_variables; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."notification_templates_variables" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    token character varying NOT NULL,
    description character varying
);


--
-- Name: notification_templates_variables notification_templates_variables_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_templates_variables
    ADD CONSTRAINT notification_templates_variables_pkey PRIMARY KEY (id);


--
-- Name: notification_templates_variables_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "notification_templates_variables_order_idx" ON "public"."notification_templates_variables" USING btree (_order);


--
-- Name: notification_templates_variables_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "notification_templates_variables_parent_id_idx" ON "public"."notification_templates_variables" USING btree (_parent_id);


--
-- Name: notification_templates_variables notification_templates_variables_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_templates_variables
    ADD CONSTRAINT notification_templates_variables_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.notification_templates(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."notifications" (
    id integer NOT NULL,
    user_id integer NOT NULL,
    title character varying NOT NULL,
    type public.enum_notifications_type DEFAULT 'system'::public.enum_notifications_type,
    link character varying,
    read_at timestamp(3) with time zone,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."notifications_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: notifications_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "notifications_created_at_idx" ON "public"."notifications" USING btree (created_at);


--
-- Name: notifications_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "notifications_updated_at_idx" ON "public"."notifications" USING btree (updated_at);


--
-- Name: notifications_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "notifications_user_idx" ON "public"."notifications" USING btree (user_id);


--
-- Name: notifications notifications_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: notifications_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."notifications_locales" (
    message character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: notifications_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."notifications_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notifications_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notifications_locales_id_seq OWNED BY public.notifications_locales.id;


--
-- Name: notifications_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications_locales ALTER COLUMN id SET DEFAULT nextval('public.notifications_locales_id_seq'::regclass);


--
-- Name: notifications_locales notifications_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications_locales
    ADD CONSTRAINT notifications_locales_pkey PRIMARY KEY (id);


--
-- Name: notifications_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "notifications_locales_locale_parent_id_unique" ON "public"."notifications_locales" USING btree (_locale, _parent_id);


--
-- Name: notifications_locales notifications_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications_locales
    ADD CONSTRAINT notifications_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.notifications(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: plugin_ai_instructions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."plugin_ai_instructions" (
    id integer NOT NULL,
    schema_path character varying,
    field_type public.enum_plugin_ai_instructions_field_type DEFAULT 'text'::public.enum_plugin_ai_instructions_field_type,
    relation_to character varying,
    model_id public.enum_plugin_ai_instructions_model_id,
    disabled boolean DEFAULT false,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: plugin_ai_instructions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."plugin_ai_instructions_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: plugin_ai_instructions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.plugin_ai_instructions_id_seq OWNED BY public.plugin_ai_instructions.id;


--
-- Name: plugin_ai_instructions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plugin_ai_instructions ALTER COLUMN id SET DEFAULT nextval('public.plugin_ai_instructions_id_seq'::regclass);


--
-- Name: plugin_ai_instructions plugin_ai_instructions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plugin_ai_instructions
    ADD CONSTRAINT plugin_ai_instructions_pkey PRIMARY KEY (id);


--
-- Name: plugin_ai_instructions_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "plugin_ai_instructions_created_at_idx" ON "public"."plugin_ai_instructions" USING btree (created_at);


--
-- Name: plugin_ai_instructions_schema_path_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "plugin_ai_instructions_schema_path_idx" ON "public"."plugin_ai_instructions" USING btree (schema_path);


--
-- Name: plugin_ai_instructions_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "plugin_ai_instructions_updated_at_idx" ON "public"."plugin_ai_instructions" USING btree (updated_at);


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: plugin_ai_instructions_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."plugin_ai_instructions_images" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    image_id integer
);


--
-- Name: plugin_ai_instructions_images plugin_ai_instructions_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plugin_ai_instructions_images
    ADD CONSTRAINT plugin_ai_instructions_images_pkey PRIMARY KEY (id);


--
-- Name: plugin_ai_instructions_images_image_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "plugin_ai_instructions_images_image_idx" ON "public"."plugin_ai_instructions_images" USING btree (image_id);


--
-- Name: plugin_ai_instructions_images_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "plugin_ai_instructions_images_order_idx" ON "public"."plugin_ai_instructions_images" USING btree (_order);


--
-- Name: plugin_ai_instructions_images_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "plugin_ai_instructions_images_parent_id_idx" ON "public"."plugin_ai_instructions_images" USING btree (_parent_id);


--
-- Name: plugin_ai_instructions_images plugin_ai_instructions_images_image_id_media_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plugin_ai_instructions_images
    ADD CONSTRAINT plugin_ai_instructions_images_image_id_media_id_fk FOREIGN KEY (image_id) REFERENCES public.media(id) ON DELETE SET NULL;


--
-- Name: plugin_ai_instructions_images plugin_ai_instructions_images_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plugin_ai_instructions_images
    ADD CONSTRAINT plugin_ai_instructions_images_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.plugin_ai_instructions(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: plugin_ai_instructions_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."plugin_ai_instructions_locales" (
    prompt character varying,
    system character varying DEFAULT 'INSTRUCTIONS:
You are a highly skilled and professional blog writer,
renowned for crafting engaging and well-organized articles.
When given a title, you meticulously create blogs that are not only
informative and accurate but also captivating and beautifully structured.'::character varying,
    layout character varying DEFAULT '[paragraph] - Write a concise introduction (2-3 sentences) that outlines the main topic.
[horizontalrule] - Insert a horizontal rule to separate the introduction from the main content.
[list] - Create a list with 3-5 items. Each list item should contain:
   a. [heading] - A brief, descriptive heading (up to 5 words)
   b. [paragraph] - A short explanation or elaboration (1-2 sentences)
[horizontalrule] - Insert another horizontal rule to separate the main content from the conclusion.
[paragraph] - Compose a brief conclusion (2-3 sentences) summarizing the key points.
[quote] - Include a relevant quote from a famous person, directly related to the topic. Format: "Quote text." - Author Name'::character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: plugin_ai_instructions_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."plugin_ai_instructions_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: plugin_ai_instructions_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.plugin_ai_instructions_locales_id_seq OWNED BY public.plugin_ai_instructions_locales.id;


--
-- Name: plugin_ai_instructions_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plugin_ai_instructions_locales ALTER COLUMN id SET DEFAULT nextval('public.plugin_ai_instructions_locales_id_seq'::regclass);


--
-- Name: plugin_ai_instructions_locales plugin_ai_instructions_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plugin_ai_instructions_locales
    ADD CONSTRAINT plugin_ai_instructions_locales_pkey PRIMARY KEY (id);


--
-- Name: plugin_ai_instructions_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "plugin_ai_instructions_locales_locale_parent_id_unique" ON "public"."plugin_ai_instructions_locales" USING btree (_locale, _parent_id);


--
-- Name: plugin_ai_instructions_locales plugin_ai_instructions_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plugin_ai_instructions_locales
    ADD CONSTRAINT plugin_ai_instructions_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.plugin_ai_instructions(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: projects_custom_highlights; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."projects_custom_highlights" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    title character varying NOT NULL,
    icon character varying,
    description character varying
);


--
-- Name: projects_custom_highlights projects_custom_highlights_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects_custom_highlights
    ADD CONSTRAINT projects_custom_highlights_pkey PRIMARY KEY (id);


--
-- Name: projects_custom_highlights_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "projects_custom_highlights_order_idx" ON "public"."projects_custom_highlights" USING btree (_order);


--
-- Name: projects_custom_highlights_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "projects_custom_highlights_parent_id_idx" ON "public"."projects_custom_highlights" USING btree (_parent_id);


--
-- Name: projects_custom_highlights projects_custom_highlights_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects_custom_highlights
    ADD CONSTRAINT projects_custom_highlights_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: projects_floor_plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."projects_floor_plans" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    title character varying NOT NULL,
    plan_image_id integer,
    bedrooms numeric,
    bathrooms numeric,
    built_up_area numeric,
    starting_price numeric
);


--
-- Name: projects_floor_plans projects_floor_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects_floor_plans
    ADD CONSTRAINT projects_floor_plans_pkey PRIMARY KEY (id);


--
-- Name: projects_floor_plans_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "projects_floor_plans_order_idx" ON "public"."projects_floor_plans" USING btree (_order);


--
-- Name: projects_floor_plans_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "projects_floor_plans_parent_id_idx" ON "public"."projects_floor_plans" USING btree (_parent_id);


--
-- Name: projects_floor_plans_plan_image_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "projects_floor_plans_plan_image_idx" ON "public"."projects_floor_plans" USING btree (plan_image_id);


--
-- Name: projects_floor_plans projects_floor_plans_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects_floor_plans
    ADD CONSTRAINT projects_floor_plans_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: projects_floor_plans projects_floor_plans_plan_image_id_media_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects_floor_plans
    ADD CONSTRAINT projects_floor_plans_plan_image_id_media_id_fk FOREIGN KEY (plan_image_id) REFERENCES public.media(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: projects_milestones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."projects_milestones" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    phase character varying,
    title character varying NOT NULL,
    status public.enum_projects_milestones_status DEFAULT 'upcoming'::public.enum_projects_milestones_status,
    timeframe character varying,
    description character varying
);


--
-- Name: projects_milestones projects_milestones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects_milestones
    ADD CONSTRAINT projects_milestones_pkey PRIMARY KEY (id);


--
-- Name: projects_milestones_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "projects_milestones_order_idx" ON "public"."projects_milestones" USING btree (_order);


--
-- Name: projects_milestones_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "projects_milestones_parent_id_idx" ON "public"."projects_milestones" USING btree (_parent_id);


--
-- Name: projects_milestones projects_milestones_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects_milestones
    ADD CONSTRAINT projects_milestones_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: properties_agent_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."properties_agent_assignments" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    agent_id integer NOT NULL,
    assignment_type public.enum_properties_agent_assignments_assignment_type DEFAULT 'primary'::public.enum_properties_agent_assignments_assignment_type,
    assigned_by_id integer,
    assigned_at timestamp(3) with time zone,
    is_primary boolean DEFAULT true
);


--
-- Name: properties_agent_assignments properties_agent_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_agent_assignments
    ADD CONSTRAINT properties_agent_assignments_pkey PRIMARY KEY (id);


--
-- Name: properties_agent_assignments_agent_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_agent_assignments_agent_idx" ON "public"."properties_agent_assignments" USING btree (agent_id);


--
-- Name: properties_agent_assignments_assigned_by_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_agent_assignments_assigned_by_idx" ON "public"."properties_agent_assignments" USING btree (assigned_by_id);


--
-- Name: properties_agent_assignments_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_agent_assignments_order_idx" ON "public"."properties_agent_assignments" USING btree (_order);


--
-- Name: properties_agent_assignments_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_agent_assignments_parent_id_idx" ON "public"."properties_agent_assignments" USING btree (_parent_id);


--
-- Name: properties_agent_assignments properties_agent_assignments_agent_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_agent_assignments
    ADD CONSTRAINT properties_agent_assignments_agent_id_users_id_fk FOREIGN KEY (agent_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: properties_agent_assignments properties_agent_assignments_assigned_by_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_agent_assignments
    ADD CONSTRAINT properties_agent_assignments_assigned_by_id_users_id_fk FOREIGN KEY (assigned_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: properties_agent_assignments properties_agent_assignments_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_agent_assignments
    ADD CONSTRAINT properties_agent_assignments_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: properties_floor_plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."properties_floor_plans" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    title character varying NOT NULL,
    file_id integer NOT NULL,
    floor character varying,
    area numeric,
    bedrooms numeric,
    bathrooms numeric,
    sort_order numeric DEFAULT 0
);


--
-- Name: properties_floor_plans properties_floor_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_floor_plans
    ADD CONSTRAINT properties_floor_plans_pkey PRIMARY KEY (id);


--
-- Name: properties_floor_plans_file_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_floor_plans_file_idx" ON "public"."properties_floor_plans" USING btree (file_id);


--
-- Name: properties_floor_plans_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_floor_plans_order_idx" ON "public"."properties_floor_plans" USING btree (_order);


--
-- Name: properties_floor_plans_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_floor_plans_parent_id_idx" ON "public"."properties_floor_plans" USING btree (_parent_id);


--
-- Name: properties_floor_plans properties_floor_plans_file_id_media_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_floor_plans
    ADD CONSTRAINT properties_floor_plans_file_id_media_id_fk FOREIGN KEY (file_id) REFERENCES public.media(id) ON DELETE SET NULL;


--
-- Name: properties_floor_plans properties_floor_plans_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_floor_plans
    ADD CONSTRAINT properties_floor_plans_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: properties_property_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."properties_property_documents" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    document_type_id integer NOT NULL,
    access_level public.enum_properties_property_documents_access_level DEFAULT 'public'::public.enum_properties_property_documents_access_level,
    file_id integer NOT NULL,
    required boolean DEFAULT false
);


--
-- Name: properties_property_documents properties_property_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_property_documents
    ADD CONSTRAINT properties_property_documents_pkey PRIMARY KEY (id);


--
-- Name: properties_property_documents_document_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_property_documents_document_type_idx" ON "public"."properties_property_documents" USING btree (document_type_id);


--
-- Name: properties_property_documents_file_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_property_documents_file_idx" ON "public"."properties_property_documents" USING btree (file_id);


--
-- Name: properties_property_documents_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_property_documents_order_idx" ON "public"."properties_property_documents" USING btree (_order);


--
-- Name: properties_property_documents_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_property_documents_parent_id_idx" ON "public"."properties_property_documents" USING btree (_parent_id);


--
-- Name: properties_property_documents properties_property_documents_document_type_id_document_types_i; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_property_documents
    ADD CONSTRAINT properties_property_documents_document_type_id_document_types_i FOREIGN KEY (document_type_id) REFERENCES public.document_types(id) ON DELETE SET NULL;


--
-- Name: properties_property_documents properties_property_documents_file_id_media_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_property_documents
    ADD CONSTRAINT properties_property_documents_file_id_media_id_fk FOREIGN KEY (file_id) REFERENCES public.media(id) ON DELETE SET NULL;


--
-- Name: properties_property_documents properties_property_documents_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_property_documents
    ADD CONSTRAINT properties_property_documents_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: properties_property_media; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."properties_property_media" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    media_id integer NOT NULL,
    is_primary boolean DEFAULT false,
    sort_order numeric DEFAULT 0,
    alt_text character varying
);


--
-- Name: properties_property_media properties_property_media_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_property_media
    ADD CONSTRAINT properties_property_media_pkey PRIMARY KEY (id);


--
-- Name: properties_property_media_media_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_property_media_media_idx" ON "public"."properties_property_media" USING btree (media_id);


--
-- Name: properties_property_media_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_property_media_order_idx" ON "public"."properties_property_media" USING btree (_order);


--
-- Name: properties_property_media_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_property_media_parent_id_idx" ON "public"."properties_property_media" USING btree (_parent_id);


--
-- Name: properties_property_media properties_property_media_media_id_media_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_property_media
    ADD CONSTRAINT properties_property_media_media_id_media_id_fk FOREIGN KEY (media_id) REFERENCES public.media(id) ON DELETE SET NULL;


--
-- Name: properties_property_media properties_property_media_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_property_media
    ADD CONSTRAINT properties_property_media_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: properties_property_media_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."properties_property_media_locales" (
    caption character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id character varying NOT NULL
);


--
-- Name: properties_property_media_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."properties_property_media_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: properties_property_media_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.properties_property_media_locales_id_seq OWNED BY public.properties_property_media_locales.id;


--
-- Name: properties_property_media_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_property_media_locales ALTER COLUMN id SET DEFAULT nextval('public.properties_property_media_locales_id_seq'::regclass);


--
-- Name: properties_property_media_locales properties_property_media_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_property_media_locales
    ADD CONSTRAINT properties_property_media_locales_pkey PRIMARY KEY (id);


--
-- Name: properties_property_media_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "properties_property_media_locales_locale_parent_id_unique" ON "public"."properties_property_media_locales" USING btree (_locale, _parent_id);


--
-- Name: properties_property_media_locales properties_property_media_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_property_media_locales
    ADD CONSTRAINT properties_property_media_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.properties_property_media(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: properties_status_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."properties_status_history" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    "from" character varying,
    "to" character varying,
    changed_by_id integer,
    changed_at timestamp(3) with time zone,
    reason character varying
);


--
-- Name: properties_status_history properties_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_status_history
    ADD CONSTRAINT properties_status_history_pkey PRIMARY KEY (id);


--
-- Name: properties_status_history_changed_by_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_status_history_changed_by_idx" ON "public"."properties_status_history" USING btree (changed_by_id);


--
-- Name: properties_status_history_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_status_history_order_idx" ON "public"."properties_status_history" USING btree (_order);


--
-- Name: properties_status_history_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_status_history_parent_id_idx" ON "public"."properties_status_history" USING btree (_parent_id);


--
-- Name: properties_status_history properties_status_history_changed_by_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_status_history
    ADD CONSTRAINT properties_status_history_changed_by_id_users_id_fk FOREIGN KEY (changed_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: properties_status_history properties_status_history_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_status_history
    ADD CONSTRAINT properties_status_history_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: properties_utilities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."properties_utilities" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    utility_id integer NOT NULL,
    availability public.enum_properties_utilities_availability DEFAULT 'unknown'::public.enum_properties_utilities_availability,
    details character varying
);


--
-- Name: properties_utilities properties_utilities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_utilities
    ADD CONSTRAINT properties_utilities_pkey PRIMARY KEY (id);


--
-- Name: properties_utilities_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_utilities_order_idx" ON "public"."properties_utilities" USING btree (_order);


--
-- Name: properties_utilities_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_utilities_parent_id_idx" ON "public"."properties_utilities" USING btree (_parent_id);


--
-- Name: properties_utilities_utility_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_utilities_utility_idx" ON "public"."properties_utilities" USING btree (utility_id);


--
-- Name: properties_utilities properties_utilities_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_utilities
    ADD CONSTRAINT properties_utilities_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- Name: properties_utilities properties_utilities_utility_id_utilities_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_utilities
    ADD CONSTRAINT properties_utilities_utility_id_utilities_id_fk FOREIGN KEY (utility_id) REFERENCES public.utilities(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: properties_videos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."properties_videos" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    video_url character varying NOT NULL,
    provider public.enum_properties_videos_provider DEFAULT 'youtube'::public.enum_properties_videos_provider,
    thumbnail_id integer,
    duration character varying,
    caption character varying
);


--
-- Name: properties_videos properties_videos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_videos
    ADD CONSTRAINT properties_videos_pkey PRIMARY KEY (id);


--
-- Name: properties_videos_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_videos_order_idx" ON "public"."properties_videos" USING btree (_order);


--
-- Name: properties_videos_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_videos_parent_id_idx" ON "public"."properties_videos" USING btree (_parent_id);


--
-- Name: properties_videos_thumbnail_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_videos_thumbnail_idx" ON "public"."properties_videos" USING btree (thumbnail_id);


--
-- Name: properties_videos properties_videos_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_videos
    ADD CONSTRAINT properties_videos_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- Name: properties_videos properties_videos_thumbnail_id_media_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_videos
    ADD CONSTRAINT properties_videos_thumbnail_id_media_id_fk FOREIGN KEY (thumbnail_id) REFERENCES public.media(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: properties_view_type; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."properties_view_type" (
    "order" integer NOT NULL,
    parent_id integer NOT NULL,
    value public.enum_properties_view_type,
    id integer NOT NULL
);


--
-- Name: properties_view_type_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."properties_view_type_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: properties_view_type_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.properties_view_type_id_seq OWNED BY public.properties_view_type.id;


--
-- Name: properties_view_type id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_view_type ALTER COLUMN id SET DEFAULT nextval('public.properties_view_type_id_seq'::regclass);


--
-- Name: properties_view_type properties_view_type_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_view_type
    ADD CONSTRAINT properties_view_type_pkey PRIMARY KEY (id);


--
-- Name: properties_view_type_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_view_type_order_idx" ON "public"."properties_view_type" USING btree ("order");


--
-- Name: properties_view_type_parent_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_view_type_parent_idx" ON "public"."properties_view_type" USING btree (parent_id);


--
-- Name: properties_view_type properties_view_type_parent_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_view_type
    ADD CONSTRAINT properties_view_type_parent_fk FOREIGN KEY (parent_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: properties_virtual_tours; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."properties_virtual_tours" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    tour_url character varying NOT NULL,
    provider character varying,
    thumbnail_id integer
);


--
-- Name: properties_virtual_tours properties_virtual_tours_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_virtual_tours
    ADD CONSTRAINT properties_virtual_tours_pkey PRIMARY KEY (id);


--
-- Name: properties_virtual_tours_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_virtual_tours_order_idx" ON "public"."properties_virtual_tours" USING btree (_order);


--
-- Name: properties_virtual_tours_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_virtual_tours_parent_id_idx" ON "public"."properties_virtual_tours" USING btree (_parent_id);


--
-- Name: properties_virtual_tours_thumbnail_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "properties_virtual_tours_thumbnail_idx" ON "public"."properties_virtual_tours" USING btree (thumbnail_id);


--
-- Name: properties_virtual_tours properties_virtual_tours_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_virtual_tours
    ADD CONSTRAINT properties_virtual_tours_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- Name: properties_virtual_tours properties_virtual_tours_thumbnail_id_media_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties_virtual_tours
    ADD CONSTRAINT properties_virtual_tours_thumbnail_id_media_id_fk FOREIGN KEY (thumbnail_id) REFERENCES public.media(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: property_custom_fields; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."property_custom_fields" (
    id integer NOT NULL,
    key character varying NOT NULL,
    field_type public.enum_property_custom_fields_field_type DEFAULT 'text'::public.enum_property_custom_fields_field_type NOT NULL,
    status public.enum_property_custom_fields_status DEFAULT 'active'::public.enum_property_custom_fields_status NOT NULL,
    required boolean DEFAULT false,
    default_value character varying,
    placeholder character varying,
    unit character varying,
    validation_rules jsonb,
    visibility public.enum_property_custom_fields_visibility DEFAULT 'agent'::public.enum_property_custom_fields_visibility,
    sort_order numeric DEFAULT 0,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: property_custom_fields_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."property_custom_fields_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: property_custom_fields_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.property_custom_fields_id_seq OWNED BY public.property_custom_fields.id;


--
-- Name: property_custom_fields id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields ALTER COLUMN id SET DEFAULT nextval('public.property_custom_fields_id_seq'::regclass);


--
-- Name: property_custom_fields property_custom_fields_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields
    ADD CONSTRAINT property_custom_fields_pkey PRIMARY KEY (id);


--
-- Name: property_custom_fields_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_custom_fields_created_at_idx" ON "public"."property_custom_fields" USING btree (created_at);


--
-- Name: property_custom_fields_key_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "property_custom_fields_key_idx" ON "public"."property_custom_fields" USING btree (key);


--
-- Name: property_custom_fields_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_custom_fields_updated_at_idx" ON "public"."property_custom_fields" USING btree (updated_at);


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: property_custom_fields_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."property_custom_fields_locales" (
    name character varying NOT NULL,
    description character varying,
    help_text character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: property_custom_fields_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."property_custom_fields_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: property_custom_fields_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.property_custom_fields_locales_id_seq OWNED BY public.property_custom_fields_locales.id;


--
-- Name: property_custom_fields_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields_locales ALTER COLUMN id SET DEFAULT nextval('public.property_custom_fields_locales_id_seq'::regclass);


--
-- Name: property_custom_fields_locales property_custom_fields_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields_locales
    ADD CONSTRAINT property_custom_fields_locales_pkey PRIMARY KEY (id);


--
-- Name: property_custom_fields_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "property_custom_fields_locales_locale_parent_id_unique" ON "public"."property_custom_fields_locales" USING btree (_locale, _parent_id);


--
-- Name: property_custom_fields_locales property_custom_fields_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields_locales
    ADD CONSTRAINT property_custom_fields_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.property_custom_fields(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: property_custom_fields_options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."property_custom_fields_options" (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    id character varying NOT NULL,
    label character varying NOT NULL,
    value character varying NOT NULL
);


--
-- Name: property_custom_fields_options property_custom_fields_options_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields_options
    ADD CONSTRAINT property_custom_fields_options_pkey PRIMARY KEY (id);


--
-- Name: property_custom_fields_options_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_custom_fields_options_order_idx" ON "public"."property_custom_fields_options" USING btree (_order);


--
-- Name: property_custom_fields_options_parent_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_custom_fields_options_parent_id_idx" ON "public"."property_custom_fields_options" USING btree (_parent_id);


--
-- Name: property_custom_fields_options property_custom_fields_options_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields_options
    ADD CONSTRAINT property_custom_fields_options_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.property_custom_fields(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: property_custom_fields_rels; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."property_custom_fields_rels" (
    id integer NOT NULL,
    "order" integer,
    parent_id integer NOT NULL,
    path character varying NOT NULL,
    property_types_id integer
);


--
-- Name: property_custom_fields_rels_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."property_custom_fields_rels_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: property_custom_fields_rels_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.property_custom_fields_rels_id_seq OWNED BY public.property_custom_fields_rels.id;


--
-- Name: property_custom_fields_rels id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields_rels ALTER COLUMN id SET DEFAULT nextval('public.property_custom_fields_rels_id_seq'::regclass);


--
-- Name: property_custom_fields_rels property_custom_fields_rels_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields_rels
    ADD CONSTRAINT property_custom_fields_rels_pkey PRIMARY KEY (id);


--
-- Name: property_custom_fields_rels_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_custom_fields_rels_order_idx" ON "public"."property_custom_fields_rels" USING btree ("order");


--
-- Name: property_custom_fields_rels_parent_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_custom_fields_rels_parent_idx" ON "public"."property_custom_fields_rels" USING btree (parent_id);


--
-- Name: property_custom_fields_rels_path_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_custom_fields_rels_path_idx" ON "public"."property_custom_fields_rels" USING btree (path);


--
-- Name: property_custom_fields_rels_property_types_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_custom_fields_rels_property_types_id_idx" ON "public"."property_custom_fields_rels" USING btree (property_types_id);


--
-- Name: property_custom_fields_rels property_custom_fields_rels_parent_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields_rels
    ADD CONSTRAINT property_custom_fields_rels_parent_fk FOREIGN KEY (parent_id) REFERENCES public.property_custom_fields(id) ON DELETE CASCADE;


--
-- Name: property_custom_fields_rels property_custom_fields_rels_property_types_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_custom_fields_rels
    ADD CONSTRAINT property_custom_fields_rels_property_types_fk FOREIGN KEY (property_types_id) REFERENCES public.property_types(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: property_subtypes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."property_subtypes" (
    id integer NOT NULL,
    slug character varying NOT NULL,
    parent_type_id integer NOT NULL,
    icon character varying,
    is_active boolean DEFAULT true,
    sort_order numeric DEFAULT 0,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: property_subtypes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."property_subtypes_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: property_subtypes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.property_subtypes_id_seq OWNED BY public.property_subtypes.id;


--
-- Name: property_subtypes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_subtypes ALTER COLUMN id SET DEFAULT nextval('public.property_subtypes_id_seq'::regclass);


--
-- Name: property_subtypes property_subtypes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_subtypes
    ADD CONSTRAINT property_subtypes_pkey PRIMARY KEY (id);


--
-- Name: property_subtypes_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_subtypes_created_at_idx" ON "public"."property_subtypes" USING btree (created_at);


--
-- Name: property_subtypes_is_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_subtypes_is_active_idx" ON "public"."property_subtypes" USING btree (is_active);


--
-- Name: property_subtypes_parent_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_subtypes_parent_type_idx" ON "public"."property_subtypes" USING btree (parent_type_id);


--
-- Name: property_subtypes_slug_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "property_subtypes_slug_idx" ON "public"."property_subtypes" USING btree (slug);


--
-- Name: property_subtypes_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "property_subtypes_updated_at_idx" ON "public"."property_subtypes" USING btree (updated_at);


--
-- Name: property_subtypes property_subtypes_parent_type_id_property_types_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_subtypes
    ADD CONSTRAINT property_subtypes_parent_type_id_property_types_id_fk FOREIGN KEY (parent_type_id) REFERENCES public.property_types(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: property_subtypes_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."property_subtypes_locales" (
    name character varying NOT NULL,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: property_subtypes_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."property_subtypes_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: property_subtypes_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.property_subtypes_locales_id_seq OWNED BY public.property_subtypes_locales.id;


--
-- Name: property_subtypes_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_subtypes_locales ALTER COLUMN id SET DEFAULT nextval('public.property_subtypes_locales_id_seq'::regclass);


--
-- Name: property_subtypes_locales property_subtypes_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_subtypes_locales
    ADD CONSTRAINT property_subtypes_locales_pkey PRIMARY KEY (id);


--
-- Name: property_subtypes_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "property_subtypes_locales_locale_parent_id_unique" ON "public"."property_subtypes_locales" USING btree (_locale, _parent_id);


--
-- Name: property_subtypes_locales property_subtypes_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_subtypes_locales
    ADD CONSTRAINT property_subtypes_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.property_subtypes(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: saved_searches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."saved_searches" (
    id integer NOT NULL,
    customer_id integer NOT NULL,
    purpose public.enum_saved_searches_purpose,
    min_price numeric,
    max_price numeric,
    bedrooms numeric,
    bathrooms numeric,
    min_area numeric,
    furnishing public.enum_saved_searches_furnishing,
    alerts_enabled boolean DEFAULT false,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: saved_searches_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."saved_searches_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: saved_searches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.saved_searches_id_seq OWNED BY public.saved_searches.id;


--
-- Name: saved_searches id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_searches ALTER COLUMN id SET DEFAULT nextval('public.saved_searches_id_seq'::regclass);


--
-- Name: saved_searches saved_searches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_searches
    ADD CONSTRAINT saved_searches_pkey PRIMARY KEY (id);


--
-- Name: saved_searches_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "saved_searches_created_at_idx" ON "public"."saved_searches" USING btree (created_at);


--
-- Name: saved_searches_customer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "saved_searches_customer_idx" ON "public"."saved_searches" USING btree (customer_id);


--
-- Name: saved_searches_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "saved_searches_updated_at_idx" ON "public"."saved_searches" USING btree (updated_at);


--
-- Name: saved_searches saved_searches_customer_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_searches
    ADD CONSTRAINT saved_searches_customer_id_users_id_fk FOREIGN KEY (customer_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: saved_searches_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."saved_searches_locales" (
    name character varying NOT NULL,
    property_type character varying,
    location character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: saved_searches_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."saved_searches_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: saved_searches_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.saved_searches_locales_id_seq OWNED BY public.saved_searches_locales.id;


--
-- Name: saved_searches_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_searches_locales ALTER COLUMN id SET DEFAULT nextval('public.saved_searches_locales_id_seq'::regclass);


--
-- Name: saved_searches_locales saved_searches_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_searches_locales
    ADD CONSTRAINT saved_searches_locales_pkey PRIMARY KEY (id);


--
-- Name: saved_searches_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "saved_searches_locales_locale_parent_id_unique" ON "public"."saved_searches_locales" USING btree (_locale, _parent_id);


--
-- Name: saved_searches_locales saved_searches_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_searches_locales
    ADD CONSTRAINT saved_searches_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.saved_searches(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: users_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."users_locales" (
    name character varying NOT NULL,
    phone character varying,
    timezone character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: users_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."users_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_locales_id_seq OWNED BY public.users_locales.id;


--
-- Name: users_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_locales ALTER COLUMN id SET DEFAULT nextval('public.users_locales_id_seq'::regclass);


--
-- Name: users_locales users_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_locales
    ADD CONSTRAINT users_locales_pkey PRIMARY KEY (id);


--
-- Name: users_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "users_locales_locale_parent_id_unique" ON "public"."users_locales" USING btree (_locale, _parent_id);


--
-- Name: users_locales users_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_locales
    ADD CONSTRAINT users_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: utilities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."utilities" (
    id integer NOT NULL,
    slug character varying NOT NULL,
    icon character varying,
    is_active boolean DEFAULT true,
    sort_order numeric DEFAULT 0,
    updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
    created_at timestamp(3) with time zone DEFAULT now() NOT NULL
);


--
-- Name: utilities_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."utilities_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: utilities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.utilities_id_seq OWNED BY public.utilities.id;


--
-- Name: utilities id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.utilities ALTER COLUMN id SET DEFAULT nextval('public.utilities_id_seq'::regclass);


--
-- Name: utilities utilities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.utilities
    ADD CONSTRAINT utilities_pkey PRIMARY KEY (id);


--
-- Name: utilities_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "utilities_created_at_idx" ON "public"."utilities" USING btree (created_at);


--
-- Name: utilities_slug_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "utilities_slug_idx" ON "public"."utilities" USING btree (slug);


--
-- Name: utilities_updated_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "utilities_updated_at_idx" ON "public"."utilities" USING btree (updated_at);


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: utilities_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."utilities_locales" (
    name character varying NOT NULL,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: utilities_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."utilities_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: utilities_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.utilities_locales_id_seq OWNED BY public.utilities_locales.id;


--
-- Name: utilities_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.utilities_locales ALTER COLUMN id SET DEFAULT nextval('public.utilities_locales_id_seq'::regclass);


--
-- Name: utilities_locales utilities_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.utilities_locales
    ADD CONSTRAINT utilities_locales_pkey PRIMARY KEY (id);


--
-- Name: utilities_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "utilities_locales_locale_parent_id_unique" ON "public"."utilities_locales" USING btree (_locale, _parent_id);


--
-- Name: utilities_locales utilities_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.utilities_locales
    ADD CONSTRAINT utilities_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.utilities(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--



--
-- PostgreSQL database dump
--


-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', 'public', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: viewing_requests_locales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."viewing_requests_locales" (
    customer_notes character varying,
    next_action character varying,
    customer_feedback character varying,
    internal_notes character varying,
    id integer NOT NULL,
    _locale public._locales NOT NULL,
    _parent_id integer NOT NULL
);


--
-- Name: viewing_requests_locales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE IF NOT EXISTS "public"."viewing_requests_locales_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: viewing_requests_locales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.viewing_requests_locales_id_seq OWNED BY public.viewing_requests_locales.id;


--
-- Name: viewing_requests_locales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.viewing_requests_locales ALTER COLUMN id SET DEFAULT nextval('public.viewing_requests_locales_id_seq'::regclass);


--
-- Name: viewing_requests_locales viewing_requests_locales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.viewing_requests_locales
    ADD CONSTRAINT viewing_requests_locales_pkey PRIMARY KEY (id);


--
-- Name: viewing_requests_locales_locale_parent_id_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "viewing_requests_locales_locale_parent_id_unique" ON "public"."viewing_requests_locales" USING btree (_locale, _parent_id);


--
-- Name: viewing_requests_locales viewing_requests_locales_parent_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.viewing_requests_locales
    ADD CONSTRAINT viewing_requests_locales_parent_id_fk FOREIGN KEY (_parent_id) REFERENCES public.viewing_requests(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--


`))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`DROP TABLE IF EXISTS "viewing_requests_locales" CASCADE;
DROP TABLE IF EXISTS "utilities_locales" CASCADE;
DROP TABLE IF EXISTS "utilities" CASCADE;
DROP TABLE IF EXISTS "users_locales" CASCADE;
DROP TABLE IF EXISTS "saved_searches_locales" CASCADE;
DROP TABLE IF EXISTS "saved_searches" CASCADE;
DROP TABLE IF EXISTS "property_subtypes_locales" CASCADE;
DROP TABLE IF EXISTS "property_subtypes" CASCADE;
DROP TABLE IF EXISTS "property_custom_fields_rels" CASCADE;
DROP TABLE IF EXISTS "property_custom_fields_options" CASCADE;
DROP TABLE IF EXISTS "property_custom_fields_locales" CASCADE;
DROP TABLE IF EXISTS "property_custom_fields" CASCADE;
DROP TABLE IF EXISTS "properties_virtual_tours" CASCADE;
DROP TABLE IF EXISTS "properties_view_type" CASCADE;
DROP TABLE IF EXISTS "properties_videos" CASCADE;
DROP TABLE IF EXISTS "properties_utilities" CASCADE;
DROP TABLE IF EXISTS "properties_status_history" CASCADE;
DROP TABLE IF EXISTS "properties_property_media_locales" CASCADE;
DROP TABLE IF EXISTS "properties_property_media" CASCADE;
DROP TABLE IF EXISTS "properties_property_documents" CASCADE;
DROP TABLE IF EXISTS "properties_floor_plans" CASCADE;
DROP TABLE IF EXISTS "properties_agent_assignments" CASCADE;
DROP TABLE IF EXISTS "projects_milestones" CASCADE;
DROP TABLE IF EXISTS "projects_floor_plans" CASCADE;
DROP TABLE IF EXISTS "projects_custom_highlights" CASCADE;
DROP TABLE IF EXISTS "plugin_ai_instructions_locales" CASCADE;
DROP TABLE IF EXISTS "plugin_ai_instructions_images" CASCADE;
DROP TABLE IF EXISTS "plugin_ai_instructions" CASCADE;
DROP TABLE IF EXISTS "notifications_locales" CASCADE;
DROP TABLE IF EXISTS "notifications" CASCADE;
DROP TABLE IF EXISTS "notification_templates_variables" CASCADE;
DROP TABLE IF EXISTS "notification_templates" CASCADE;
DROP TABLE IF EXISTS "lead_activities_locales" CASCADE;
DROP TABLE IF EXISTS "lead_activities" CASCADE;
DROP TABLE IF EXISTS "follow_ups_locales" CASCADE;
DROP TABLE IF EXISTS "follow_ups" CASCADE;
DROP TABLE IF EXISTS "features_locales" CASCADE;
DROP TABLE IF EXISTS "features" CASCADE;
DROP TABLE IF EXISTS "feature_flags_locales" CASCADE;
DROP TABLE IF EXISTS "feature_flags" CASCADE;
DROP TABLE IF EXISTS "feature_categories_locales" CASCADE;
DROP TABLE IF EXISTS "feature_categories" CASCADE;
DROP TABLE IF EXISTS "enquiries_locales" CASCADE;
DROP TABLE IF EXISTS "document_types_locales" CASCADE;
DROP TABLE IF EXISTS "document_types" CASCADE;
DROP TABLE IF EXISTS "audit_logs" CASCADE;
DROP TABLE IF EXISTS "amenity_categories_locales" CASCADE;
DROP TABLE IF EXISTS "amenity_categories" CASCADE;
DROP TABLE IF EXISTS "agent_availability_locales" CASCADE;
DROP TABLE IF EXISTS "agent_availability" CASCADE;
DROP TABLE IF EXISTS "agent_applications_locales" CASCADE;
DROP TABLE IF EXISTS "agent_applications" CASCADE;`))
}
