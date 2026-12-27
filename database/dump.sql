--
-- PostgreSQL database dump
--

\restrict QYPwlgWEbY2fsE6aLmi1WEn546mMPpSLnDxDsRETflhTMly8teIBkpoi9SgfvbH

-- Dumped from database version 15.19 (Debian 15.19-1.pgdg13+2)
-- Dumped by pg_dump version 15.19 (Debian 15.19-1.pgdg13+2)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: address_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.address_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.address_id_seq OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: address; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.address (
    address_id text DEFAULT (nextval('public.address_id_seq'::regclass))::text NOT NULL,
    user_id text NOT NULL,
    name text NOT NULL,
    phone text NOT NULL,
    province text NOT NULL,
    district text NOT NULL,
    ward text NOT NULL,
    detail text NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.address OWNER TO postgres;

--
-- Name: ai_content_gen_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ai_content_gen_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.ai_content_gen_id_seq OWNER TO postgres;

--
-- Name: ai_content_generation_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ai_content_generation_history (
    ai_content_gen_id text DEFAULT (nextval('public.ai_content_gen_id_seq'::regclass))::text NOT NULL,
    blog_article_id text,
    admin_user_id text,
    input_json jsonb NOT NULL,
    output_json jsonb,
    model text,
    status text DEFAULT 'success'::text NOT NULL,
    error_message text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.ai_content_generation_history OWNER TO postgres;

--
-- Name: blog_article_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.blog_article_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.blog_article_id_seq OWNER TO postgres;

--
-- Name: blog_article; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.blog_article (
    blog_article_id text DEFAULT (nextval('public.blog_article_id_seq'::regclass))::text NOT NULL,
    title text NOT NULL,
    slug text NOT NULL,
    excerpt text NOT NULL,
    content text NOT NULL,
    cover_image_url text,
    content_type text DEFAULT 'fashion_blog'::text NOT NULL,
    tone text,
    audience text,
    language text DEFAULT 'vi'::text NOT NULL,
    season text,
    gender text,
    style text,
    status text DEFAULT 'draft'::text NOT NULL,
    published_at timestamp(3) without time zone,
    read_time_minutes integer DEFAULT 5 NOT NULL,
    hashtags text[] DEFAULT ARRAY[]::text[],
    cta_text text,
    cta_link text,
    generated_by_ai boolean DEFAULT false NOT NULL,
    regenerate_count integer DEFAULT 0 NOT NULL,
    author_id text,
    blog_category_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.blog_article OWNER TO postgres;

--
-- Name: blog_article_tag; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.blog_article_tag (
    blog_article_id text NOT NULL,
    blog_tag_id text NOT NULL
);


ALTER TABLE public.blog_article_tag OWNER TO postgres;

--
-- Name: blog_category_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.blog_category_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.blog_category_id_seq OWNER TO postgres;

--
-- Name: blog_category; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.blog_category (
    blog_category_id text DEFAULT (nextval('public.blog_category_id_seq'::regclass))::text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.blog_category OWNER TO postgres;

--
-- Name: blog_product_ref_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.blog_product_ref_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.blog_product_ref_id_seq OWNER TO postgres;

--
-- Name: blog_product_reference; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.blog_product_reference (
    blog_product_ref_id text DEFAULT (nextval('public.blog_product_ref_id_seq'::regclass))::text NOT NULL,
    blog_article_id text NOT NULL,
    product_id text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    label text
);


ALTER TABLE public.blog_product_reference OWNER TO postgres;

--
-- Name: blog_seo_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.blog_seo_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.blog_seo_id_seq OWNER TO postgres;

--
-- Name: blog_seo; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.blog_seo (
    blog_seo_id text DEFAULT (nextval('public.blog_seo_id_seq'::regclass))::text NOT NULL,
    blog_article_id text NOT NULL,
    meta_title text NOT NULL,
    meta_description text NOT NULL,
    og_image_url text,
    keywords text[] DEFAULT ARRAY[]::text[],
    canonical_url text,
    schema_json jsonb,
    seo_score integer,
    internal_links text[] DEFAULT ARRAY[]::text[],
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.blog_seo OWNER TO postgres;

--
-- Name: blog_tag_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.blog_tag_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.blog_tag_id_seq OWNER TO postgres;

--
-- Name: blog_tag; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.blog_tag (
    blog_tag_id text DEFAULT (nextval('public.blog_tag_id_seq'::regclass))::text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.blog_tag OWNER TO postgres;

--
-- Name: brand_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.brand_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.brand_id_seq OWNER TO postgres;

--
-- Name: brand; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.brand (
    brand_id text DEFAULT (nextval('public.brand_id_seq'::regclass))::text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text,
    logo_url text,
    logo_public_id text,
    is_active boolean DEFAULT true NOT NULL,
    deleted_at timestamp(3) without time zone,
    deleted_by_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.brand OWNER TO postgres;

--
-- Name: cancel_request_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.cancel_request_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.cancel_request_id_seq OWNER TO postgres;

--
-- Name: cancel_request; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cancel_request (
    cancel_request_id text DEFAULT (nextval('public.cancel_request_id_seq'::regclass))::text NOT NULL,
    order_id text NOT NULL,
    user_id text NOT NULL,
    reason text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    admin_response text,
    resolved_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.cancel_request OWNER TO postgres;

--
-- Name: cart_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.cart_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.cart_id_seq OWNER TO postgres;

--
-- Name: cart; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cart (
    cart_id text DEFAULT (nextval('public.cart_id_seq'::regclass))::text NOT NULL,
    user_id text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.cart OWNER TO postgres;

--
-- Name: cart_item_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.cart_item_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.cart_item_id_seq OWNER TO postgres;

--
-- Name: cart_item; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cart_item (
    cart_item_id text DEFAULT (nextval('public.cart_item_id_seq'::regclass))::text NOT NULL,
    cart_id text NOT NULL,
    variant_id text NOT NULL,
    size_id text NOT NULL,
    quantity integer NOT NULL,
    price numeric(12,0) NOT NULL,
    product_name text NOT NULL,
    image text NOT NULL,
    is_selected boolean DEFAULT true NOT NULL,
    is_available boolean DEFAULT true NOT NULL,
    unavailable_reason text
);


ALTER TABLE public.cart_item OWNER TO postgres;

--
-- Name: category_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.category_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.category_id_seq OWNER TO postgres;

--
-- Name: category; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.category (
    category_id text DEFAULT (nextval('public.category_id_seq'::regclass))::text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    type text NOT NULL,
    description text,
    banner_title text,
    banner_subtitle text,
    banner_image_url text,
    is_active boolean DEFAULT true NOT NULL,
    deleted_at timestamp(3) without time zone,
    deleted_by_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.category OWNER TO postgres;

--
-- Name: chat_message_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chat_message_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.chat_message_id_seq OWNER TO postgres;

--
-- Name: chat_message; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chat_message (
    chat_message_id text DEFAULT (nextval('public.chat_message_id_seq'::regclass))::text NOT NULL,
    chat_session_id text NOT NULL,
    role text NOT NULL,
    content text NOT NULL,
    metadata jsonb,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.chat_message OWNER TO postgres;

--
-- Name: chat_session_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chat_session_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.chat_session_id_seq OWNER TO postgres;

--
-- Name: chat_session; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chat_session (
    chat_session_id text DEFAULT (nextval('public.chat_session_id_seq'::regclass))::text NOT NULL,
    user_id text,
    guest_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.chat_session OWNER TO postgres;

--
-- Name: color_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.color_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.color_id_seq OWNER TO postgres;

--
-- Name: color; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.color (
    color_id text DEFAULT (nextval('public.color_id_seq'::regclass))::text NOT NULL,
    name text NOT NULL,
    code text,
    colors text[],
    type text DEFAULT 'solid'::text NOT NULL,
    deleted_at timestamp(3) without time zone,
    deleted_by_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.color OWNER TO postgres;

--
-- Name: coupon_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.coupon_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.coupon_id_seq OWNER TO postgres;

--
-- Name: coupon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.coupon (
    coupon_id text DEFAULT (nextval('public.coupon_id_seq'::regclass))::text NOT NULL,
    code text NOT NULL,
    description text NOT NULL,
    type text NOT NULL,
    value numeric(12,0) NOT NULL,
    max_discount numeric(12,0),
    min_order_value numeric(12,0) NOT NULL,
    start_date timestamp(3) without time zone NOT NULL,
    end_date timestamp(3) without time zone NOT NULL,
    max_uses integer,
    current_uses integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    is_public boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    image_url text,
    image_public_id text
);


ALTER TABLE public.coupon OWNER TO postgres;

--
-- Name: featured_article_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.featured_article_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.featured_article_id_seq OWNER TO postgres;

--
-- Name: featured_article; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.featured_article (
    featured_article_id text DEFAULT (nextval('public.featured_article_id_seq'::regclass))::text NOT NULL,
    blog_article_id text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    active_from timestamp(3) without time zone,
    active_until timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.featured_article OWNER TO postgres;

--
-- Name: homepage_setting; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.homepage_setting (
    homepage_setting_id text NOT NULL,
    hero_title text DEFAULT ''::text NOT NULL,
    hero_subtitle text DEFAULT ''::text NOT NULL,
    hero_image_url text DEFAULT ''::text NOT NULL,
    hero_button_text text DEFAULT ''::text NOT NULL,
    hero_button_link text DEFAULT ''::text NOT NULL,
    side_title text DEFAULT ''::text NOT NULL,
    side_subtitle text DEFAULT ''::text NOT NULL,
    side_image_url text DEFAULT ''::text NOT NULL,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.homepage_setting OWNER TO postgres;

--
-- Name: order_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.order_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.order_id_seq OWNER TO postgres;

--
-- Name: order; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."order" (
    order_id text DEFAULT (nextval('public.order_id_seq'::regclass))::text NOT NULL,
    code text NOT NULL,
    user_id text NOT NULL,
    shipping_name text NOT NULL,
    shipping_phone text NOT NULL,
    shipping_province text NOT NULL,
    shipping_district text NOT NULL,
    shipping_ward text NOT NULL,
    shipping_detail text NOT NULL,
    note text,
    sub_total numeric(12,0) NOT NULL,
    shipping_fee numeric(12,0) DEFAULT 30000 NOT NULL,
    discount numeric(12,0) DEFAULT 0 NOT NULL,
    total_after_discount_and_shipping numeric(12,0) NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    shipping_status text DEFAULT 'pending'::text NOT NULL,
    inventory_deducted boolean DEFAULT false NOT NULL,
    coupon_id text,
    coupon_code text,
    coupon_type text,
    coupon_value numeric(12,0),
    coupon_max_discount numeric(12,0),
    payment_method text NOT NULL,
    payment_status text DEFAULT 'unpaid'::text NOT NULL,
    payment_transaction_id text,
    paid_at timestamp(3) without time zone,
    has_cancel_request boolean DEFAULT false NOT NULL,
    cancel_reason text,
    cancelled_at timestamp(3) without time zone,
    delivered_at timestamp(3) without time zone,
    confirmed_at timestamp(3) without time zone,
    shipping_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    shipper_id text,
    assigned_at timestamp(3) without time zone,
    picked_up_at timestamp(3) without time zone,
    delivery_failed_at timestamp(3) without time zone,
    delivery_fail_reason text,
    pickup_proof_url text,
    delivery_proof_url text
);


ALTER TABLE public."order" OWNER TO postgres;

--
-- Name: order_item_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.order_item_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.order_item_id_seq OWNER TO postgres;

--
-- Name: order_item; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.order_item (
    order_item_id text DEFAULT (nextval('public.order_item_id_seq'::regclass))::text NOT NULL,
    order_id text NOT NULL,
    variant_id text NOT NULL,
    size_id text NOT NULL,
    product_name text NOT NULL,
    quantity integer NOT NULL,
    price numeric(12,0) NOT NULL,
    image text NOT NULL
);


ALTER TABLE public.order_item OWNER TO postgres;

--
-- Name: order_payment_history_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.order_payment_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.order_payment_history_id_seq OWNER TO postgres;

--
-- Name: order_payment_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.order_payment_history (
    order_payment_history_id text DEFAULT (nextval('public.order_payment_history_id_seq'::regclass))::text NOT NULL,
    order_id text NOT NULL,
    status text NOT NULL,
    transaction_id text,
    amount numeric(12,0),
    method text,
    response_data jsonb,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.order_payment_history OWNER TO postgres;

--
-- Name: order_status_history_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.order_status_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.order_status_history_id_seq OWNER TO postgres;

--
-- Name: order_status_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.order_status_history (
    order_status_history_id text DEFAULT (nextval('public.order_status_history_id_seq'::regclass))::text NOT NULL,
    order_id text NOT NULL,
    status text NOT NULL,
    note text,
    updated_by_id text,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.order_status_history OWNER TO postgres;

--
-- Name: otp_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.otp_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.otp_id_seq OWNER TO postgres;

--
-- Name: otp; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.otp (
    otp_id text DEFAULT (nextval('public.otp_id_seq'::regclass))::text NOT NULL,
    email text NOT NULL,
    code text NOT NULL,
    type text NOT NULL,
    expires_at timestamp(3) without time zone NOT NULL,
    is_used boolean DEFAULT false NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.otp OWNER TO postgres;

--
-- Name: payment_transaction; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.payment_transaction (
    payment_transaction_id text DEFAULT (gen_random_uuid())::text NOT NULL,
    order_id text NOT NULL,
    gateway text NOT NULL,
    gateway_txn_ref text,
    transaction_no text,
    amount numeric(12,0) NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    response_code text,
    raw_response jsonb,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.payment_transaction OWNER TO postgres;

--
-- Name: product_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.product_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.product_id_seq OWNER TO postgres;

--
-- Name: product; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product (
    product_id text DEFAULT (nextval('public.product_id_seq'::regclass))::text NOT NULL,
    product_code integer,
    name text NOT NULL,
    slug text NOT NULL,
    description text NOT NULL,
    category_id text NOT NULL,
    brand_id text NOT NULL,
    gender text,
    colors text[] DEFAULT ARRAY[]::text[] NOT NULL,
    styles text[] DEFAULT ARRAY[]::text[] NOT NULL,
    occasions text[] DEFAULT ARRAY[]::text[] NOT NULL,
    fits text[] DEFAULT ARRAY[]::text[] NOT NULL,
    seasons text[] DEFAULT ARRAY[]::text[] NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    rating double precision DEFAULT 0 NOT NULL,
    num_reviews integer DEFAULT 0 NOT NULL,
    deleted_at timestamp(3) without time zone,
    deleted_by_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.product OWNER TO postgres;

--
-- Name: product_image_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.product_image_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.product_image_id_seq OWNER TO postgres;

--
-- Name: product_image; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_image (
    product_image_id text DEFAULT (nextval('public.product_image_id_seq'::regclass))::text NOT NULL,
    product_id text NOT NULL,
    url text NOT NULL,
    public_id text NOT NULL,
    is_main boolean DEFAULT false NOT NULL,
    display_order integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.product_image OWNER TO postgres;

--
-- Name: product_question_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.product_question_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.product_question_id_seq OWNER TO postgres;

--
-- Name: product_question; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_question (
    product_question_id text DEFAULT (nextval('public.product_question_id_seq'::regclass))::text NOT NULL,
    product_id text NOT NULL,
    user_id text NOT NULL,
    content text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    answer text,
    answered_by text,
    answered_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT product_question_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'answered'::text, 'hidden'::text])))
);


ALTER TABLE public.product_question OWNER TO postgres;

--
-- Name: product_set_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.product_set_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.product_set_id_seq OWNER TO postgres;

--
-- Name: product_set; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_set (
    product_set_id text DEFAULT (nextval('public.product_set_id_seq'::regclass))::text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text,
    cover_image_url text,
    is_active boolean DEFAULT true NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    deleted_at timestamp(3) without time zone,
    deleted_by_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    cover_image_public_id text,
    sale_status text DEFAULT 'selling'::text NOT NULL,
    CONSTRAINT product_set_sale_status_check CHECK ((sale_status = ANY (ARRAY['selling'::text, 'paused'::text, 'stopped'::text])))
);


ALTER TABLE public.product_set OWNER TO postgres;

--
-- Name: product_set_image_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.product_set_image_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.product_set_image_id_seq OWNER TO postgres;

--
-- Name: product_set_image; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_set_image (
    product_set_image_id text DEFAULT (nextval('public.product_set_image_id_seq'::regclass))::text NOT NULL,
    product_set_id text NOT NULL,
    source_type text NOT NULL,
    url text,
    public_id text,
    product_id text,
    product_image_id text,
    variant_image_id text,
    is_visible boolean DEFAULT true NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT product_set_image_source_type_check CHECK ((source_type = ANY (ARRAY['upload'::text, 'product'::text, 'variant'::text])))
);


ALTER TABLE public.product_set_image OWNER TO postgres;

--
-- Name: product_set_item_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.product_set_item_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.product_set_item_id_seq OWNER TO postgres;

--
-- Name: product_set_item; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_set_item (
    product_set_item_id text DEFAULT (nextval('public.product_set_item_id_seq'::regclass))::text NOT NULL,
    product_set_id text NOT NULL,
    product_id text NOT NULL,
    default_variant_id text,
    role_label text,
    is_required boolean DEFAULT true NOT NULL,
    display_order integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.product_set_item OWNER TO postgres;

--
-- Name: product_view_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.product_view_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.product_view_id_seq OWNER TO postgres;

--
-- Name: product_view; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_view (
    product_view_id text DEFAULT (nextval('public.product_view_id_seq'::regclass))::text NOT NULL,
    user_id text NOT NULL,
    product_id text NOT NULL,
    viewed_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.product_view OWNER TO postgres;

--
-- Name: review_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.review_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.review_id_seq OWNER TO postgres;

--
-- Name: review; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.review (
    review_id text DEFAULT (nextval('public.review_id_seq'::regclass))::text NOT NULL,
    user_id text NOT NULL,
    product_id text NOT NULL,
    order_item_id text NOT NULL,
    rating integer NOT NULL,
    content text NOT NULL,
    number_of_likes integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    deleted_at timestamp(3) without time zone,
    deleted_by_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.review OWNER TO postgres;

--
-- Name: review_image_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.review_image_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.review_image_id_seq OWNER TO postgres;

--
-- Name: review_image; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.review_image (
    review_image_id text DEFAULT (nextval('public.review_image_id_seq'::regclass))::text NOT NULL,
    review_id text NOT NULL,
    url text NOT NULL,
    public_id text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.review_image OWNER TO postgres;

--
-- Name: review_like_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.review_like_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.review_like_id_seq OWNER TO postgres;

--
-- Name: review_like; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.review_like (
    review_like_id text DEFAULT (nextval('public.review_like_id_seq'::regclass))::text NOT NULL,
    review_id text NOT NULL,
    user_id text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.review_like OWNER TO postgres;

--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.schema_migrations (
    id text NOT NULL,
    applied_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.schema_migrations OWNER TO postgres;

--
-- Name: session_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.session_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.session_id_seq OWNER TO postgres;

--
-- Name: session; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.session (
    session_id text DEFAULT (nextval('public.session_id_seq'::regclass))::text NOT NULL,
    user_id text NOT NULL,
    refresh_token text NOT NULL,
    user_agent text,
    ip text,
    browser_name text,
    os_name text,
    last_active timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    expires_at timestamp(3) without time zone NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.session OWNER TO postgres;

--
-- Name: size_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.size_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.size_id_seq OWNER TO postgres;

--
-- Name: size; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.size (
    size_id text DEFAULT (nextval('public.size_id_seq'::regclass))::text NOT NULL,
    value text NOT NULL,
    description text,
    type text NOT NULL,
    deleted_at timestamp(3) without time zone,
    deleted_by_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.size OWNER TO postgres;

--
-- Name: trending_keyword_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.trending_keyword_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.trending_keyword_id_seq OWNER TO postgres;

--
-- Name: trending_keyword; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.trending_keyword (
    trending_keyword_id text DEFAULT (nextval('public.trending_keyword_id_seq'::regclass))::text NOT NULL,
    keyword text NOT NULL,
    search_count integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.trending_keyword OWNER TO postgres;

--
-- Name: user_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.user_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.user_id_seq OWNER TO postgres;

--
-- Name: user; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."user" (
    user_id text DEFAULT (nextval('public.user_id_seq'::regclass))::text NOT NULL,
    user_code integer,
    name text NOT NULL,
    email text NOT NULL,
    password text NOT NULL,
    phone text,
    role text DEFAULT 'user'::text NOT NULL,
    is_verified boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    blocked_at timestamp(3) without time zone,
    avatar_url text,
    avatar_public_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    notify_new_products boolean DEFAULT false NOT NULL
);


ALTER TABLE public."user" OWNER TO postgres;

--
-- Name: user_coupon_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.user_coupon_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.user_coupon_id_seq OWNER TO postgres;

--
-- Name: user_coupon; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_coupon (
    user_coupon_id text DEFAULT (nextval('public.user_coupon_id_seq'::regclass))::text NOT NULL,
    user_id text NOT NULL,
    coupon_id text NOT NULL,
    collected_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    used_at timestamp(3) without time zone,
    is_used boolean DEFAULT false NOT NULL
);


ALTER TABLE public.user_coupon OWNER TO postgres;

--
-- Name: variant_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.variant_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.variant_id_seq OWNER TO postgres;

--
-- Name: variant; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.variant (
    variant_id text DEFAULT (nextval('public.variant_id_seq'::regclass))::text NOT NULL,
    product_id text NOT NULL,
    color_id text NOT NULL,
    price numeric(12,0) NOT NULL,
    cost_price numeric(12,0) NOT NULL,
    percent_discount integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    deleted_at timestamp(3) without time zone,
    deleted_by_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.variant OWNER TO postgres;

--
-- Name: variant_image_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.variant_image_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.variant_image_id_seq OWNER TO postgres;

--
-- Name: variant_image; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.variant_image (
    variant_image_id text DEFAULT (nextval('public.variant_image_id_seq'::regclass))::text NOT NULL,
    variant_id text NOT NULL,
    url text NOT NULL,
    public_id text NOT NULL,
    is_main boolean DEFAULT false NOT NULL,
    display_order integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.variant_image OWNER TO postgres;

--
-- Name: variant_size_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.variant_size_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.variant_size_id_seq OWNER TO postgres;

--
-- Name: variant_size; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.variant_size (
    variant_size_id text DEFAULT (nextval('public.variant_size_id_seq'::regclass))::text NOT NULL,
    variant_id text NOT NULL,
    size_id text NOT NULL,
    quantity integer DEFAULT 0 NOT NULL,
    sku text,
    is_size_available boolean DEFAULT true NOT NULL
);


ALTER TABLE public.variant_size OWNER TO postgres;

--
-- Name: weekly_product_digest; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.weekly_product_digest (
    week_key text NOT NULL,
    period_start timestamp(3) without time zone NOT NULL,
    period_end timestamp(3) without time zone NOT NULL,
    product_count integer NOT NULL,
    recipient_count integer NOT NULL,
    sent_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.weekly_product_digest OWNER TO postgres;

--
-- Name: wishlist_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.wishlist_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.wishlist_id_seq OWNER TO postgres;

--
-- Name: wishlist; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.wishlist (
    wishlist_id text DEFAULT (nextval('public.wishlist_id_seq'::regclass))::text NOT NULL,
    user_id text NOT NULL,
    product_id text NOT NULL,
    variant_id text,
    added_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.wishlist OWNER TO postgres;

--
-- Data for Name: address; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.address (address_id, user_id, name, phone, province, district, ward, detail, is_default, created_at, updated_at) FROM stdin;
1	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9	t	2026-10-16 11:26:44.333	2026-10-16 11:26:44.333
2	4	Tri Nguyen Minh	0816288550	Thành phố Hồ Chí Minh	Thành phố Hồ Chí Minh	Thành phố Hồ Chí Minh	Tăng Nhơn Phú	t	2026-12-24 20:27:09.223	2026-12-24 20:27:09.223
\.


--
-- Data for Name: ai_content_generation_history; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ai_content_generation_history (ai_content_gen_id, blog_article_id, admin_user_id, input_json, output_json, model, status, error_message, created_at) FROM stdin;
1	\N	1	{"tone": "minimal luxury", "style": "contemporary", "topic": "Trang Phục Đi Biển", "gender": "nam", "length": "short", "season": "hè", "audience": "nam 18-30, yêu thời trang tối giản", "language": "vi", "contentType": "styling_guide"}	\N	\N	failed	AI trả về dữ liệu JSON không hợp lệ	2026-12-18 07:55:39.722
2	\N	1	{"tone": "minimal luxury", "style": "contemporary", "topic": "Trang Phục Đi Biển", "gender": "nam", "length": "short", "season": "hè", "audience": "nam 18-30, yêu thời trang tối giản", "language": "vi", "contentType": "styling_guide"}	{"seo": {"keywords": ["thoi trang di bien nam", "phối đồ đi biển", "minimal luxury nam", "thời trang nam mùa hè", "phong cách tối giản", "icon denim"], "seoScore": 92, "metaTitle": "Thời Trang Đi Biển Nam: Phong Cách Minimal Luxury Tinh Tế", "internalLinks": ["/products", "/product/ao-so-mi", "/product/ao-thun-test-2", "/product/quan-short-be"], "metaDescription": "Gợi ý phối đồ đi biển cho nam theo phong cách tối giản, sang trọng. Khám phá ngay các item áo sơ mi, áo thun và quần short be cao cấp cho mùa hè.", "ogImageSuggestion": "Nam người mẫu mặc áo sơ mi và quần short màu be, đứng trên bãi biển cát trắng lúc hoàng hôn, ánh sáng tự nhiên, phong cách editorial."}, "faqs": [{"answer": "Bạn nên ưu tiên các thiết kế có phom dáng rộng rãi vừa phải, chất liệu tự nhiên như linen hoặc cotton cao cấp, kết hợp cùng các gam màu trung tính.", "question": "Đi biển mặc gì để vừa thoải mái vừa sang trọng?"}, {"answer": "Hoàn toàn được, đặc biệt là vào những buổi tối se lạnh khi dạo bờ biển. Hãy chọn những dáng quần ôm vừa phải như slim-fit với chất liệu denim mỏng nhẹ.", "question": "Có nên mặc quần jean khi đi biển không?"}], "slug": "ban-phoi-toi-gian-cho-ky-nghi-bien", "title": "Bản Phối Tối Giản Cho Kỳ Nghỉ Biển: Nâng Tầm Phong Cách Nam Giới", "ctaLink": "/products", "ctaText": "Khám Phá Bộ Sưu Tập Hè", "excerpt": "Tạm gác lại những họa tiết nhiệt đới cầu kỳ, mùa hè năm nay gọi tên sự tĩnh lặng và tinh tế. Khám phá cách phối đồ đi biển theo tinh thần minimal luxury dành cho phái mạnh.", "hashtags": ["menswear", "minimalist", "summerstyle", "beachoutfit", "iconmin", "contemporary", "luxurymen"], "contentMarkdown": "## Tinh thần Minimal Luxury bên bờ biển\\n\\nThời trang đi biển hiện đại không còn xoay quanh những chiếc áo sơ mi sặc sỡ hay quần bơi lòe loẹt. Đối với người đàn ông theo đuổi phong cách contemporary, sự sang trọng nằm ở phom dáng chuẩn xác, chất liệu thoáng mát và bảng màu trung tính gợi nhắc đến cát trắng, nắng vàng và sóng biển.\\n\\n### Bảng màu của sự tĩnh tại\\n\\nNhững tông màu như be, trắng cát, kem và xanh navy luôn chiếm ưu thế trong tủ đồ mùa hè của quý ông tối giản. Chúng không chỉ phản chiếu ánh nắng tốt hơn mà còn mang lại vẻ ngoài lịch lãm, phóng khoáng nhưng không kém phần chỉn chu ngay cả khi bạn đang dạo bước trên bãi cát.\\n\\n## Gợi ý cách phối đồ tinh tế\\n\\n### Look 1: Layering nhẹ nhàng cho buổi hoàng hôn\\n\\nKết hợp một chiếc **Áo Thun Be** bên trong cùng **Áo Sơ Mi** khoác hờ bên ngoài. Phối cùng **Quần Short Be** tạo nên tổng thể monochrome đồng điệu. Set đồ này mang lại sự thoải mái tối đa khi di chuyển nhưng vẫn giữ được nét lịch sự cần thiết cho những buổi tối hẹn hò bên bờ biển.\\n\\n### Look 2: Năng động và phóng khoáng\\n\\nĐơn giản hóa với **Áo thun nam cổ tròn basic** kết hợp cùng **Quần jean nam slim** cho những buổi chiều dạo phố biển. Sự đối lập nhẹ nhàng giữa nét casual của áo thun và sự chỉn chu của quần jean slim-fit sẽ tạo nên điểm nhấn nam tính đầy cuốn hút.\\n\\n## Shop The Look\\n\\n- [Áo Sơ Mi](/product/ao-so-mi)\\n- [Áo Thun Be](/product/ao-thun-test-2)\\n- [Quần Short Be](/product/quan-short-be)\\n- [Quần jean nam slim](/product/quan-jean-nam-slim-1004)\\n\\n## Câu hỏi thường gặp\\n\\n### Đi biển mặc gì để vừa thoải mái vừa sang trọng?\\n\\nBạn nên ưu tiên các thiết kế có phom dáng rộng rãi vừa phải, chất liệu tự nhiên như linen hoặc cotton cao cấp, kết hợp cùng các gam màu trung tính.\\n\\n### Có nên mặc quần jean khi đi biển không?\\n\\nHoàn toàn được, đặc biệt là vào những buổi tối se lạnh khi dạo bờ biển. Hãy chọn những dáng quần ôm vừa phải như slim-fit với chất liệu denim mỏng nhẹ.", "readTimeMinutes": 4, "imageSuggestions": ["Toàn thân nam người mẫu mặc áo sơ mi khoác ngoài áo thun be và quần short be trên bãi biển.", "Cận cảnh chi tiết chất vải linen và cotton của áo sơ mi và áo thun trong ánh sáng hè.", "Nam giới diện áo thun basic và quần jean slim dạo phố biển lúc chiều tà."], "suggestedProductIds": ["5", "3", "4", "10"], "suggestedProductSlugs": ["ao-thun-test-2", "ao-so-mi", "quan-short-be", "quan-jean-nam-slim-1004"]}	gemini-2.5-flash	success	\N	2026-12-18 07:59:46.621
3	\N	1	{"tone": "minimal luxury", "style": "contemporary", "topic": "Trang Phục Mùa Hè", "gender": "nam", "length": "short", "season": "hè", "audience": "nam 18-30, yêu thời trang tối giản", "language": "vi", "contentType": "styling_guide"}	{"seo": {"keywords": ["thời trang nam mùa hè", "minimal luxury", "phối đồ tối giản", "thời trang contemporary", "icon denim", "outfit nam hè"], "seoScore": 92, "metaTitle": "Thời trang hè nam tối giản: Phong cách contemporary", "internalLinks": ["/products", "/product/ao-thun-test-2", "/product/quan-short-be"], "metaDescription": "Gợi ý phối đồ mùa hè tối giản cho nam với tinh thần minimal luxury. Khám phá các thiết kế tinh tế từ chất liệu đến phom dáng.", "ogImageSuggestion": "Lookbook nam mặc áo sơ mi be và quần short tông neutral dưới ánh nắng nhẹ buổi chiều."}, "faqs": [{"answer": "Bạn nên ưu tiên các chất liệu mỏng nhẹ, thoáng khí và chọn phom dáng relaxed-fit để không khí dễ dàng lưu thông.", "question": "Làm sao để mặc layering mùa hè không bị nóng?"}, {"answer": "Beige, trắng, kem và các sắc độ trung tính là lựa chọn hàng đầu, dễ phối và mang lại cảm giác dịu mắt.", "question": "Gam màu nào là chủ đạo cho phong cách minimal luxury hè này?"}], "slug": "ban-phoi-mua-he-toi-gian-cho-nam", "title": "Bản Phối Mùa Hè Tối Giản Cho Nam: Định Nghĩa Lại Sự Thoải Mái", "ctaLink": "/products", "ctaText": "Khám phá BST Mùa Hè", "excerpt": "Mùa hè không đồng nghĩa với sự phô trương. Khám phá cách tiết chế màu sắc và chất liệu để tạo nên bản phối contemporary tinh tế, mang lại sự nhẹ nhàng trong từng chuyển động.", "hashtags": ["menswear", "minimalist", "summerstyle", "contemporary", "iconmin", "ootd", "luxurybasics"], "contentMarkdown": "## Tinh thần mùa hè từ góc nhìn tối giản\\n\\nKhi cái nóng hiện diện, thời trang nam đương đại dịch chuyển về giá trị cốt lõi: phom dáng thoáng rộng, chất liệu thở được và bảng màu trung tính. Sự sang trọng không nằm ở việc khoác lên nhiều lớp áo, mà ở cách bạn xử lý khoảng hở và độ rũ của vải vóc.\\n\\n## Sắc thái trung tính và phom dáng đương đại\\n\\nNhững gam màu như beige, kem, trắng ngà luôn là nền tảng vững chắc cho tủ đồ mùa hè. Thay vì những họa tiết ồn ào, hãy tập trung vào kết cấu bề mặt và đường cắt may sắc sảo. Một chiếc áo sơ mi khoác hờ bên ngoài áo thun basic tạo nên lớp lang (layering) tinh tế mà không gây oi bức.\\n\\n## Công thức phối đồ gợi ý\\n\\n### Look 1: Nhẹ nhàng dạo phố\\nKết hợp Áo Thun Be cùng Quần Short Be tạo nên tổng thể đồng điệu về sắc độ (ton-sur-ton). Thêm một đôi sneaker trắng tối giản để hoàn thiện diện mạo phóng khoáng.\\n\\n### Look 2: Lịch lãm ngày nắng\\nKhoác ngoài Áo Sơmi Be cùng Áo thun nam cổ tròn basic bên trong, kết hợp với Quần jean nam slim. Sự cân bằng giữa độ ôm vừa vặn của quần jean và nét thả lỏng của áo sơ mi mang đến phong thái tự tin.\\n\\n## Shop The Look\\n- [Áo Thun Be](/product/ao-thun-test-2)\\n- [Quần Short Be](/product/quan-short-be)\\n- [Áo Sơmi Be](/product/ao-somi-be)\\n- [Quần jean nam slim](/product/quan-jean-nam-slim-1004)\\n\\n## Câu hỏi thường gặp\\n\\n### Làm sao để mặc layering mùa hè không bị nóng?\\nBạn nên ưu tiên các chất liệu mỏng nhẹ như cotton, linen pha hoặc bamboo. Chọn phom dáng relaxed-fit để không khí lưu thông tốt hơn.\\n\\n### Gam màu nào là chủ đạo cho phong cách minimal luxury hè này?\\nBeige, trắng, kem và xanh navy là những sắc màu kinh điển dễ phối và không bao giờ lỗi mốt.", "readTimeMinutes": 3, "imageSuggestions": ["Nam người mẫu mặc áo sơ mi khoác ngoài áo thun basic tông be, phong cách tối giản đường phố.", "Cận cảnh chất liệu vải linen và cotton cao cấp trong bộ sưu tập mùa hè."], "suggestedProductIds": ["3", "4", "6", "10"], "suggestedProductSlugs": ["ao-thun-test-2", "quan-short-be", "ao-somi-be", "quan-jean-nam-slim-1004"]}	gemini-2.5-flash	success	\N	2026-12-18 10:38:18.587
\.


--
-- Data for Name: blog_article; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.blog_article (blog_article_id, title, slug, excerpt, content, cover_image_url, content_type, tone, audience, language, season, gender, style, status, published_at, read_time_minutes, hashtags, cta_text, cta_link, generated_by_ai, regenerate_count, author_id, blog_category_id, created_at, updated_at) FROM stdin;
2	Bản Phối Mùa Hè Tối Giản Cho Nam: Định Nghĩa Lại Sự Thoải Mái	ban-phoi-mua-he-toi-gian-cho-nam	Mùa hè không đồng nghĩa với sự phô trương. Khám phá cách tiết chế màu sắc và chất liệu để tạo nên bản phối contemporary tinh tế, mang lại sự nhẹ nhàng trong từng chuyển động.	## Tinh thần mùa hè từ góc nhìn tối giản\n\nKhi cái nóng hiện diện, thời trang nam đương đại dịch chuyển về giá trị cốt lõi: phom dáng thoáng rộng, chất liệu thở được và bảng màu trung tính. Sự sang trọng không nằm ở việc khoác lên nhiều lớp áo, mà ở cách bạn xử lý khoảng hở và độ rũ của vải vóc.\n\n## Sắc thái trung tính và phom dáng đương đại\n\nNhững gam màu như beige, kem, trắng ngà luôn là nền tảng vững chắc cho tủ đồ mùa hè. Thay vì những họa tiết ồn ào, hãy tập trung vào kết cấu bề mặt và đường cắt may sắc sảo. Một chiếc áo sơ mi khoác hờ bên ngoài áo thun basic tạo nên lớp lang (layering) tinh tế mà không gây oi bức.\n\n## Công thức phối đồ gợi ý\n\n### Look 1: Nhẹ nhàng dạo phố\nKết hợp Áo Thun Be cùng Quần Short Be tạo nên tổng thể đồng điệu về sắc độ (ton-sur-ton). Thêm một đôi sneaker trắng tối giản để hoàn thiện diện mạo phóng khoáng.\n\n### Look 2: Lịch lãm ngày nắng\nKhoác ngoài Áo Sơmi Be cùng Áo thun nam cổ tròn basic bên trong, kết hợp với Quần jean nam slim. Sự cân bằng giữa độ ôm vừa vặn của quần jean và nét thả lỏng của áo sơ mi mang đến phong thái tự tin.\n\n## Shop The Look\n- [Áo Thun Be](/product/ao-thun-test-2)\n- [Quần Short Be](/product/quan-short-be)\n- [Áo Sơmi Be](/product/ao-somi-be)\n- [Quần jean nam slim](/product/quan-jean-nam-slim-1004)\n\n## Câu hỏi thường gặp\n\n### Làm sao để mặc layering mùa hè không bị nóng?\nBạn nên ưu tiên các chất liệu mỏng nhẹ như cotton, linen pha hoặc bamboo. Chọn phom dáng relaxed-fit để không khí lưu thông tốt hơn.\n\n### Gam màu nào là chủ đạo cho phong cách minimal luxury hè này?\nBeige, trắng, kem và xanh navy là những sắc màu kinh điển dễ phối và không bao giờ lỗi mốt.	\N	fashion_blog	\N	\N	vi	\N	\N	\N	published	2026-12-17 20:39:33.668	3	{}	Khám phá BST Mùa Hè	/products	f	0	1	\N	2026-12-18 10:39:33.669	2026-12-19 21:13:45.761
\.


--
-- Data for Name: blog_article_tag; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.blog_article_tag (blog_article_id, blog_tag_id) FROM stdin;
\.


--
-- Data for Name: blog_category; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.blog_category (blog_category_id, name, slug, description, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: blog_product_reference; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.blog_product_reference (blog_product_ref_id, blog_article_id, product_id, sort_order, label) FROM stdin;
13	2	3	0	Shop The Look
14	2	4	1	\N
15	2	6	2	\N
16	2	10	3	\N
\.


--
-- Data for Name: blog_seo; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.blog_seo (blog_seo_id, blog_article_id, meta_title, meta_description, og_image_url, keywords, canonical_url, schema_json, seo_score, internal_links, created_at, updated_at) FROM stdin;
3	2	Thời trang hè nam tối giản: Phong cách contemporary	Gợi ý phối đồ mùa hè tối giản cho nam với tinh thần minimal luxury. Khám phá các thiết kế tinh tế từ chất liệu đến phom dáng.	\N	{"thời trang nam mùa hè","minimal luxury","phối đồ tối giản","thời trang contemporary","icon denim","outfit nam hè"}	\N	\N	92	{}	2026-12-18 10:39:33.699	2026-12-19 21:13:45.778
\.


--
-- Data for Name: blog_tag; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.blog_tag (blog_tag_id, name, slug, created_at) FROM stdin;
\.


--
-- Data for Name: brand; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.brand (brand_id, name, slug, description, logo_url, logo_public_id, is_active, deleted_at, deleted_by_id, created_at, updated_at) FROM stdin;
1	IconDemin	icondemin	Thương hiệu thời trang nam Việt Nam định vị theo tinh thần "Enjoy Life", nổi bật với các dòng sản phẩm denim và phong cách trẻ trung, hiện đại, đề cao tính ứng dụng cao trong đời sống hằng ngày.	https://res.cloudinary.com/dugn6zstw/image/upload/v1798104886/brands/icondemin-logo-86939464-b4cc-46f4-9ad8-4055576c26be.png	brands/icondemin-logo-86939464-b4cc-46f4-9ad8-4055576c26be	t	\N	\N	2026-10-16 10:34:45.685	2026-12-24 16:34:47.732
2	Yame	yame	Thương hiệu thời trang nội địa Việt Nam nổi tiếng với phân khúc giá tầm trung, hướng đến sự bền bỉ, thoải mái và tính ứng dụng cao trong đời sống hằng ngày.	https://res.cloudinary.com/dugn6zstw/image/upload/v1798104902/brands/yame-logo-2a6d7bce-3593-4f93-b037-3a151fb3f456.png	brands/yame-logo-2a6d7bce-3593-4f93-b037-3a151fb3f456	t	\N	\N	2026-12-24 16:28:02.391	2026-12-24 16:35:04.152
\.


--
-- Data for Name: cancel_request; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.cancel_request (cancel_request_id, order_id, user_id, reason, status, admin_response, resolved_at, created_at, updated_at) FROM stdin;
1	15	1	Tìm được sản phẩm tương tự với giá tốt hơn	pending	\N	\N	2026-12-18 09:50:09.798	2026-12-18 09:50:09.798
\.


--
-- Data for Name: cart; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.cart (cart_id, user_id, created_at, updated_at) FROM stdin;
2	1	2026-09-24 08:27:54.741	2026-09-24 08:27:54.741
3	4	2026-12-11 00:47:57.074	2026-12-11 00:47:57.074
4	5	2026-12-11 01:40:51.705	2026-12-11 01:40:51.705
\.


--
-- Data for Name: cart_item; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.cart_item (cart_item_id, cart_id, variant_id, size_id, quantity, price, product_name, image, is_selected, is_available, unavailable_reason) FROM stdin;
22	2	50	1	1	349000	Áo Thun Nam Impulse	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117474/variants/variant-50-impulse1-1-c9e5ea5e-5648-4d51-bbb2-931c32fbeda9.webp	f	t	\N
\.


--
-- Data for Name: category; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.category (category_id, name, slug, type, description, banner_title, banner_subtitle, banner_image_url, is_active, deleted_at, deleted_by_id, created_at, updated_at) FROM stdin;
1	Áo thun	ao-thun	Áo	Dùng để mặc hằng ngày, đi chơi hoặc vận động nhẹ; mang lại cảm giác thoải mái, thấm hút mồ hôi tốt và dễ phối với nhiều loại quần.	\N	\N	\N	t	\N	\N	2026-10-16 10:51:42.002	2026-12-24 16:45:54.069
2	Quần Thun	quan-thun	Quần	Dùng khi ở nhà, tập luyện thể thao hoặc dạo phố; giúp co giãn linh hoạt, nhẹ nhàng và tạo sự thoải mái tối đa khi di chuyển.	\N	\N	\N	t	\N	\N	2026-11-11 21:53:42.968	2026-12-24 16:46:06.181
4	Quần Jean	quan-jean	Quần	Dùng cho đi học, đi làm hoặc dạo phố; chất liệu bền chắc giúp giữ form tốt, dễ phối đồ và tạo vẻ ngoài năng động, cá tính.	\N	\N	\N	t	\N	\N	2026-12-24 16:46:30.393	2026-12-24 16:46:30.393
3	Áo sơ mi	ao-so-mi	Áo	Dùng cho môi trường công sở, gặp gỡ đối tác hoặc dạo phố; mang lại vẻ ngoài lịch sự, gọn gàng và thoáng mát khi mặc.				t	\N	\N	2026-11-27 07:17:15.725	2026-12-24 16:52:33.667
\.


--
-- Data for Name: chat_message; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chat_message (chat_message_id, chat_session_id, role, content, metadata, created_at) FROM stdin;
1	6	system	Fashion store assistant session started.	\N	2026-12-18 07:53:52.779
2	7	system	Fashion store assistant session started.	\N	2026-12-18 07:54:12.128
3	7	user	mình muốn tìm quần thun	\N	2026-12-18 07:54:23.5
4	7	assistant	Chào bạn! Tại cửa hàng Fashion, tụi mình hiện có các mẫu quần thuộc danh mục quần thun rất trẻ trung và dễ phối đồ để bạn lựa chọn. \n\nBạn có thể tham khảo **Quần Short Be** (giá 270.000đ) mang lại sự thoải mái, năng động cho những ngày dạo phố, hoặc **Quần jean nam slim** (giá 531.000đ) với form ôm vừa vặn, tôn dáng và lịch sự hơn.\n\nBạn thích mẫu quần nào trong hai sản phẩm trên để mình tư vấn thêm size và màu sắc cho bạn nhé!	{"intent": "product_search", "search": {"keywords": "quần thun", "usedFallback": false, "fullTextMatchCount": 2, "metadataMatchCount": 0}, "keywords": "quần thun", "intentSource": "gemini"}	2026-12-18 07:54:25.423
5	8	system	Fashion store assistant session started.	\N	2026-12-24 21:14:49.167
6	8	user	tôi cao 1m7 , nặng 60kg , tôi cần sản phẩm quần thun ngắn để đi biển	\N	2026-12-24 21:16:07.029
7	8	assistant	Chào bạn! Với chiều cao 1m7 và cân nặng 60kg, bạn có thể chọn các mẫu quần short thun thoải mái cho chuyến đi biển sắp tới. \n\nFashion gợi ý cho bạn **Quần Nam Distance** (197.100đ), **Quần Short Nam Heather** (379.000đ) và **Quần Short Nam Soft Mark** (249.000đ). Đây đều là các thiết kế quần thun/short năng động, nhẹ nhàng, rất phù hợp để mặc đi biển và vận động trong mùa hè.\n\nBạn thích mẫu quần thun ngắn nào trong các lựa chọn trên để Fashion hỗ trợ bạn đặt hàng nhé!	{"intent": "product_search", "search": {"keywords": "quần thun ngắn đi biển", "usedFallback": false, "fullTextMatchCount": 5, "metadataMatchCount": 0}, "keywords": "quần thun ngắn đi biển", "intentSource": "gemini"}	2026-12-24 21:16:09.085
8	8	user	tôi cao 1m7 , nặng 60kg  thì sản phẩm hiện tại tôi chọn size L có vừa hay không ?	\N	2026-12-24 21:20:00.502
9	8	assistant	Chào bạn! Với chiều cao 1m7 và cân nặng 60kg, bạn có thể chọn size L để mặc thoải mái, nhưng để chính xác nhất, Fashion mời bạn xem bảng size riêng của từng sản phẩm trên trang chi tiết vì mỗi loại có form dáng khác nhau.\n\nTheo quy định của Fashion, bạn có thể đổi/trả trong vòng 7 ngày nếu sản phẩm còn nguyên tem và chưa qua sử dụng nếu mặc không vừa nhé. Bạn đã chọn được mẫu quần ưng ý chưa để Fashion hỗ trợ thêm cho bạn?	{"intent": "support", "intentSource": "gemini"}	2026-12-24 21:20:03.997
\.


--
-- Data for Name: chat_session; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chat_session (chat_session_id, user_id, guest_id, created_at, updated_at) FROM stdin;
1	1	\N	2026-12-11 14:24:45.636	2026-12-11 14:24:45.636
2	1	\N	2026-12-11 14:24:52.597	2026-12-11 14:24:52.597
3	1	\N	2026-12-18 07:12:04.613	2026-12-18 07:12:04.613
4	1	\N	2026-12-18 07:51:41.223	2026-12-18 07:51:41.223
5	1	\N	2026-12-18 07:51:46.028	2026-12-18 07:51:46.028
6	\N	d99b94b2-a3b7-497b-a950-72c0d072d03b	2026-12-18 07:53:52.774	2026-12-18 07:53:52.774
7	1	\N	2026-12-18 07:54:12.118	2026-12-18 07:54:25.43
8	\N	d066b6ec-61b8-4e47-81b6-c7f7f003b61f	2026-12-24 21:14:49.152	2026-12-24 21:20:04
\.


--
-- Data for Name: color; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.color (color_id, name, code, colors, type, deleted_at, deleted_by_id, created_at, updated_at) FROM stdin;
1	Đen	#000000	{}	solid	\N	\N	2026-10-16 10:44:37.029	2026-10-16 10:44:37.029
2	Trắng	#ffffff	{}	solid	\N	\N	2026-12-24 16:38:12.782	2026-12-24 16:38:12.782
3	Trắng - Đen	\N	{#ffffff,#000000}	half	\N	\N	2026-12-24 16:38:40.337	2026-12-24 16:38:40.337
4	Đỏ	#ff0000	{}	solid	\N	\N	2026-12-24 16:38:51.131	2026-12-24 16:38:51.131
5	Xanh Đậm	#5f9ea0	{}	solid	\N	\N	2026-12-24 16:44:06.387	2026-12-24 16:44:06.387
6	Nâu	#59331d	{}	solid	\N	\N	2026-12-24 17:05:42.711	2026-12-24 17:05:42.711
7	Xanh Nhạt	#99e6ff	{}	solid	\N	\N	2026-12-24 17:35:32.789	2026-12-24 17:35:32.789
\.


--
-- Data for Name: coupon; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.coupon (coupon_id, code, description, type, value, max_discount, min_order_value, start_date, end_date, max_uses, current_uses, status, is_public, created_at, updated_at, image_url, image_public_id) FROM stdin;
2	SALE70K	chưa có 	fixed	70000	\N	0	2026-12-11 00:00:00	2026-12-26 00:00:00	10	3	active	t	2026-12-18 09:36:31.674	2026-12-24 20:41:54.928	https://res.cloudinary.com/dugn6zstw/image/upload/v1798103049/coupons/coupon-test-14b28b30-5683-457d-a86e-272006825880.png	coupons/coupon-test-14b28b30-5683-457d-a86e-272006825880
1	SALE50K	chưa có	fixed	50000	\N	0	2026-10-21 00:00:00	2027-01-22 00:00:00	7	2	active	t	2026-10-30 12:44:56.283	2026-12-24 21:29:31.515	https://res.cloudinary.com/dugn6zstw/image/upload/v1798103036/coupons/coupon-summer-c24cdd38-f680-44ea-b39c-cbb072c2971d.png	coupons/coupon-summer-c24cdd38-f680-44ea-b39c-cbb072c2971d
3	SAVEUI	Ma kiem tra giao dien luu	fixed	20000	\N	0	2026-12-19 00:00:00	2026-12-31 00:00:00	10	0	archived	t	2026-12-19 17:50:00.977	2026-12-19 18:03:23.223	\N	\N
5	FUTURE1	Ma tuong lai de kiem tra	fixed	15000	\N	0	2026-12-25 00:00:00	2027-01-10 00:00:00	5	0	archived	t	2026-12-19 17:56:03.874	2026-12-24 20:11:26.924	\N	\N
4	EXPIRED1	Ma het han de kiem tra	fixed	10000	\N	0	2026-12-01 00:00:00	2026-12-10 00:00:00	5	0	archived	t	2026-12-19 17:56:03.861	2026-12-24 20:11:33.436	\N	\N
\.


--
-- Data for Name: featured_article; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.featured_article (featured_article_id, blog_article_id, sort_order, active_from, active_until, created_at) FROM stdin;
\.


--
-- Data for Name: homepage_setting; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.homepage_setting (homepage_setting_id, hero_title, hero_subtitle, hero_image_url, hero_button_text, hero_button_link, side_title, side_subtitle, side_image_url, updated_at) FROM stdin;
default	FashionStore		https://res.cloudinary.com/dugn6zstw/image/upload/v1798119077/site-banners/banner-406dddcd-52ee-4d72-b5db-e401e3653856.webp		/products			https://res.cloudinary.com/dugn6zstw/image/upload/v1798119168/site-banners/banner2-86ad2d83-094d-486c-a0b2-2c80ff43face.webp	2026-12-24 20:32:52.13
\.


--
-- Data for Name: order; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."order" (order_id, code, user_id, shipping_name, shipping_phone, shipping_province, shipping_district, shipping_ward, shipping_detail, note, sub_total, shipping_fee, discount, total_after_discount_and_shipping, status, shipping_status, inventory_deducted, coupon_id, coupon_code, coupon_type, coupon_value, coupon_max_discount, payment_method, payment_status, payment_transaction_id, paid_at, has_cancel_request, cancel_reason, cancelled_at, delivered_at, confirmed_at, shipping_at, created_at, updated_at, shipper_id, assigned_at, picked_up_at, delivery_failed_at, delivery_fail_reason, pickup_proof_url, delivery_proof_url) FROM stdin;
3	DH20261016113033	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		500000	30000	0	530000	cancelled	pending	t	\N	\N	\N	\N	\N	cod	unpaid	\N	\N	f	Thay đổi ý định mua hàng	2026-10-16 11:34:33.82	\N	\N	\N	2026-10-16 11:30:33.621	2026-10-16 11:34:33.819	\N	\N	\N	\N	\N	\N	\N
8	DH20261211131931	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		500000	30000	0	530000	pending	pending	t	\N	\N	\N	\N	\N	vnpay	pending	\N	\N	f	\N	\N	\N	\N	\N	2026-12-11 13:19:31.183	2026-12-11 13:19:31.183	\N	\N	\N	\N	\N	\N	\N
9	DH20261211132324	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		500000	30000	0	530000	pending	pending	t	\N	\N	\N	\N	\N	vnpay	pending	\N	\N	f	\N	\N	\N	\N	\N	2026-12-11 13:23:24.113	2026-12-11 13:23:24.113	\N	\N	\N	\N	\N	\N	\N
7	DH20261118151418	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		600000	30000	0	630000	pending	pending	t	\N	\N	\N	\N	\N	cod	unpaid	\N	\N	f	\N	\N	\N	\N	\N	2026-11-18 15:14:18.245	2026-11-18 15:14:18.245	\N	\N	\N	\N	\N	\N	\N
4	DH20261016113454	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		500000	30000	0	530000	delivered	delivered	t	\N	\N	\N	\N	\N	cod	paid	\N	2026-10-29 23:21:49.248	f	\N	\N	2026-10-29 23:21:49.248	\N	2026-10-29 23:21:45.162	2026-10-16 11:34:54.693	2026-10-29 23:21:49.249	\N	2026-10-29 23:15:42.042	2026-10-29 23:21:42.025	\N	\N	\N	\N
5	DH20261030133920	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		500000	30000	0	530000	awaiting_shipper	packing	t	\N	\N	\N	\N	\N	cod	unpaid	\N	\N	f	\N	\N	\N	2026-10-30 13:39:43.71	\N	2026-10-30 13:39:20.687	2026-10-30 13:39:59.33	\N	2026-10-30 13:39:59.33	\N	\N	\N	\N	\N
6	DH20261030134015	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		500000	30000	0	530000	delivered	delivered	t	\N	\N	\N	\N	\N	cod	paid	\N	2026-10-30 14:46:06.802	f	\N	\N	2026-10-30 14:46:06.801	2026-10-30 14:45:25.821	2026-10-30 14:45:52.606	2026-10-30 13:40:15.102	2026-10-30 14:46:06.803	\N	2026-10-30 14:45:34.915	2026-10-30 14:45:50.623	\N	\N	\N	\N
13	DH20261218094149	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		350000	30000	50000	330000	pending	pending	t	2	TEST	fixed	50000	\N	cod	unpaid	\N	\N	f	\N	\N	\N	\N	\N	2026-12-18 09:41:49.674	2026-12-18 09:41:49.674	\N	\N	\N	\N	\N	\N	\N
10	DH20261211134555	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		500000	30000	0	530000	delivered	delivered	t	\N	\N	\N	\N	\N	vnpay	paid	15766279	2026-12-11 13:47:05.86	f	\N	\N	2026-12-18 07:25:45.498	2026-12-11 13:47:05.86	2026-12-18 07:25:44.133	2026-12-11 13:45:55.35	2026-12-18 07:25:45.499	4	2026-12-18 07:24:53.541	2026-12-18 07:25:42.752	\N	\N	\N	\N
11	DH20261218084550	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		590000	0	0	590000	delivered	delivered	t	\N	\N	\N	\N	\N	vnpay	paid	15773294	2026-12-18 08:46:49.371	f	\N	\N	2026-12-18 08:48:34.942	2026-12-18 08:46:49.371	2026-12-18 08:48:15.815	2026-12-18 08:45:50.406	2026-12-18 08:48:34.943	4	2026-12-18 08:47:21.657	2026-12-18 08:48:13.258	\N	\N	http://localhost:5005/uploads/delivery-proofs/pickup-11.jpg	http://localhost:5005/uploads/delivery-proofs/delivery-11.jpg
12	DH20261218094103	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		1000000	0	0	1000000	pending	pending	t	\N	\N	\N	\N	\N	cod	unpaid	\N	\N	f	\N	\N	\N	\N	\N	2026-12-18 09:41:03.057	2026-12-18 09:41:03.057	\N	\N	\N	\N	\N	\N	\N
15	DH20261218094258	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		500000	0	0	500000	delivered	delivered	t	\N	\N	\N	\N	\N	vnpay	paid	15773345	2026-12-18 09:44:57.764	t	\N	\N	2026-12-18 10:32:28.897	2026-12-18 09:44:57.764	2026-12-18 10:32:22.37	2026-12-18 09:42:58.646	2026-12-18 10:32:28.9	4	2026-12-18 10:28:24.129	2026-12-18 10:32:20.537	\N	\N	http://localhost:5005/uploads/delivery-proofs/pickup-15.jpg	http://localhost:5005/uploads/delivery-proofs/delivery-15.jpg
14	DH20261218094221	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		500000	0	50000	450000	delivered	delivered	t	2	TEST	fixed	50000	\N	cod	paid	\N	2026-12-20 12:25:29.215	f	\N	\N	2026-12-20 12:25:29.215	2026-12-20 12:21:44.711	2026-12-20 12:25:09.357	2026-12-18 09:42:21.727	2026-12-20 12:25:29.217	4	2026-12-20 12:22:04.872	2026-12-20 12:25:04.84	\N	\N	http://localhost:5005/uploads/delivery-proofs/pickup-14.png	http://localhost:5005/uploads/delivery-proofs/delivery-14.png
17	DH20261224204007	4	Tri Nguyen Minh	0816288550	Thành phố Hồ Chí Minh	Thành phố Hồ Chí Minh	Thành phố Hồ Chí Minh	Tăng Nhơn Phú		349000	30000	0	379000	delivered	delivered	t	\N	\N	\N	\N	\N	cod	paid	\N	2026-12-24 20:49:32.428	f	\N	\N	2026-12-24 20:49:32.428	2026-12-24 20:48:35.127	2026-12-24 20:49:24.844	2026-12-24 20:40:07.221	2026-12-24 20:49:32.429	1	2026-12-24 20:48:43.996	2026-12-24 20:49:23.627	\N	\N	https://res.cloudinary.com/dugn6zstw/image/upload/v1798120162/delivery-proofs/pickup-17-c0b475f7-6626-44c5-90bb-3420531ebf8b.jpg	https://res.cloudinary.com/dugn6zstw/image/upload/v1798120171/delivery-proofs/delivery-17-ae3f0a86-01a1-4038-8be2-8b23eecbe57e.jpg
16	DH20261224203952	1	NguyenMinhTri	0816288550	Hồ Chí Minh	Hồ Chí Minh	Hồ Chí Minh	Phường Hiệp Phú, Quận 9		329000	30000	50000	309000	cancelled	pending	t	1	SALE50K	fixed	50000	\N	vnpay	failed	0	\N	f	\N	2026-12-24 20:40:43.821	\N	\N	\N	2026-12-24 20:39:52.09	2026-12-24 20:40:43.821	\N	\N	\N	\N	\N	\N	\N
18	DH20261224204154	4	Tri Nguyen Minh	0816288550	Thành phố Hồ Chí Minh	Thành phố Hồ Chí Minh	Thành phố Hồ Chí Minh	Tăng Nhơn Phú		599000	0	70000	529000	delivered	delivered	t	2	SALE70K	fixed	70000	\N	vnpay	paid	15780472	2026-12-24 20:42:46.059	f	\N	\N	2026-12-24 20:48:17.166	2026-12-24 20:42:46.059	2026-12-24 20:47:41.378	2026-12-24 20:41:54.928	2026-12-24 20:48:17.167	1	2026-12-24 20:46:31.943	2026-12-24 20:47:34.672	\N	\N	https://res.cloudinary.com/dugn6zstw/image/upload/v1798120053/delivery-proofs/pickup-18-b3e88d4f-dd6a-4cb6-9644-de13ff03dffc.webp	https://res.cloudinary.com/dugn6zstw/image/upload/v1798120096/delivery-proofs/delivery-18-eecd68da-dfa8-42bc-a182-c3be1dc3114a.jpg
19	DH20261224212931	4	Tri Nguyen Minh	0816288550	Thành phố Hồ Chí Minh	Thành phố Hồ Chí Minh	Thành phố Hồ Chí Minh	Tăng Nhơn Phú		249000	30000	50000	229000	confirmed	pending	t	1	SALE50K	fixed	50000	\N	vnpay	paid	15780503	2026-12-24 21:30:18.787	f	\N	\N	\N	2026-12-24 21:30:18.787	\N	2026-12-24 21:29:31.515	2026-12-24 21:30:18.787	\N	\N	\N	\N	\N	\N	\N
\.


--
-- Data for Name: order_item; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.order_item (order_item_id, order_id, variant_id, size_id, product_name, quantity, price, image) FROM stdin;
3	3	1	1	áo thnu	1	500000	http://localhost:5005/uploads/variants/variant-1-screenshot-2026-10-16-110605-1.png
4	4	1	1	áo thnu	1	500000	http://localhost:5005/uploads/variants/variant-1-screenshot-2026-10-16-110605-1.png
5	5	1	1	áo thnu	1	500000	http://localhost:5005/uploads/variants/variant-1-screenshot-2026-10-16-110605-1.png
6	6	1	1	áo thnu	1	500000	http://localhost:5005/uploads/variants/variant-1-screenshot-2026-10-16-110605-1.png
7	7	2	1	Quần Short Be	2	300000	http://localhost:5005/uploads/variants/variant-2-screenshot-2026-11-11-220004-1.png
8	8	3	1	Áo Sơ Mi	1	500000	http://localhost:5005/uploads/variants/variant-3-screenshot-2026-11-27-072613-1.png
9	9	3	1	Áo Sơ Mi	1	500000	http://localhost:5005/uploads/variants/variant-3-screenshot-2026-11-27-072613-1.png
10	10	1	1	Áo Thun Be	1	500000	http://localhost:5005/uploads/variants/variant-1-screenshot-2026-10-16-110605-1.png
11	11	41	2	Quần jean nam slim	1	590000	http://localhost:5005/uploads/variants/variant-41-screenshot-2026-12-18-081715-1.png
12	12	3	1	Áo Sơ Mi	2	500000	http://localhost:5005/uploads/variants/variant-3-screenshot-2026-11-27-072613-1.png
13	13	40	1	Áo thun nam cổ tròn basic	1	350000	http://localhost:5005/uploads/products/product-9-screenshot-2026-12-11-132334-1.png
14	14	3	1	Áo Sơ Mi	1	500000	http://localhost:5005/uploads/variants/variant-3-screenshot-2026-11-27-072613-1.png
15	15	1	1	Áo Thun Be	1	500000	http://localhost:5005/uploads/variants/variant-1-screenshot-2026-10-16-110605-1.png
16	16	40	1	Áo Thun Passion	1	329000	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115713/variants/variant-40-passion1-1-58fb2785-269d-499c-9a5b-fbef80374fd7.webp
17	17	50	1	Áo Thun Nam Impulse	1	349000	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117474/variants/variant-50-impulse1-1-c9e5ea5e-5648-4d51-bbb2-931c32fbeda9.webp
18	18	47	2	Quần Jeans Resolute	1	599000	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115450/variants/variant-47-resolute1-1-d73e6bd3-e2d5-4121-bfb7-46db82a4de9e.webp
19	19	49	2	Quần Short Nam Soft Mark	1	249000	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117133/variants/variant-49-softmark1-1-97d7c288-15d5-4fa6-8c31-86965c851ec5.webp
\.


--
-- Data for Name: order_payment_history; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.order_payment_history (order_payment_history_id, order_id, status, transaction_id, amount, method, response_data, updated_at) FROM stdin;
1	4	paid	\N	530000	cod	\N	2026-10-29 23:21:49.249
2	6	paid	\N	530000	cod	\N	2026-10-30 14:46:06.803
3	10	paid	15766279	530000	vnpay	{"vnp_Amount": "53000000", "vnp_TxnRef": "ORDER10T1796971555363", "vnp_PayDate": "20261211134655", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "NCB", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261211134555", "vnp_BankTranNo": "VNP15766279", "vnp_SecureHash": "5233b9824827c23d58d5c78702abe03adfa76946ea4ee499bc3b2cccb0056a8a2f91bb5fdf0225bec2416beb2b3b7b5329b9d861bcada2802ed6cbc8f77fcf48", "vnp_ResponseCode": "00", "vnp_TransactionNo": "15766279", "vnp_TransactionStatus": "00"}	2026-12-11 13:47:05.86
4	11	paid	15773294	590000	vnpay	{"vnp_Amount": "59000000", "vnp_TxnRef": "ORDER11T1797558350424", "vnp_PayDate": "20261218084642", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "NCB", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261218084550", "vnp_BankTranNo": "VNP15773294", "vnp_SecureHash": "b0caeba731406a548edb842db797cd063925e692b9826d21f7185cddc560079517fad3076b7811400eab3302d14f4ff491f19945fb4251463ab2cbfb7a716f78", "vnp_ResponseCode": "00", "vnp_TransactionNo": "15773294", "vnp_TransactionStatus": "00"}	2026-12-18 08:46:49.371
5	15	failed	0	500000	vnpay	{"vnp_Amount": "50000000", "vnp_TxnRef": "ORDER15T1797561778680", "vnp_PayDate": "20261218094258", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "VNPAY", "vnp_CardType": "QRCODE", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261218094258", "vnp_SecureHash": "198ae8d74d447d7cf253c37efeb554107f798d7a83b0cb1574e140d85bd8a38a57b3243e7e3e6532faa3830284a411c6bb4ec7c87ce4b5151ac9647284a0e94e", "vnp_ResponseCode": "24", "vnp_TransactionNo": "0", "vnp_TransactionStatus": "02"}	2026-12-18 09:43:38.245
6	15	paid	15773345	500000	vnpay	{"vnp_Amount": "50000000", "vnp_TxnRef": "ORDER15T1797561851314", "vnp_PayDate": "20261218094441", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "NCB", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261218094258", "vnp_BankTranNo": "VNP15773345", "vnp_SecureHash": "9d47b3febc957a6714e1efa4de47dd8b79303a477035efadbcc411537b20333bfd1746f8c191cc7b0009d7e3332632421b92ea9358d96109aaf2a6669c56a112", "vnp_ResponseCode": "00", "vnp_TransactionNo": "15773345", "vnp_TransactionStatus": "00"}	2026-12-18 09:44:57.764
7	14	paid	\N	450000	cod	\N	2026-12-20 12:25:29.217
8	16	failed	0	309000	vnpay	{"vnp_Amount": "30900000", "vnp_TxnRef": "ORDER16T1798119592120", "vnp_PayDate": "20261224203952", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "VNPAY", "vnp_CardType": "QRCODE", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261224203952", "vnp_SecureHash": "012877ed24b4b37277254759985ebd79af6b3f3a2d7474512a27a32f081b4cc8a0fba9a827768f0f059dca1ea5ec3ad17042754f497424448e54f1bd7ad1eb2f", "vnp_ResponseCode": "24", "vnp_TransactionNo": "0", "vnp_TransactionStatus": "02"}	2026-12-24 20:40:43.821
9	18	paid	15780472	529000	vnpay	{"vnp_Amount": "52900000", "vnp_TxnRef": "ORDER18T1798119714943", "vnp_PayDate": "20261224204235", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "NCB", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261224204154", "vnp_BankTranNo": "VNP15780472", "vnp_SecureHash": "17129d876000369426994c02d99b057bf540a1d2fb359a0d8b78b8e95c3f76f8ead75fda2d68ed24f503e2d9c37c8d84e9a29239f70de11a1442c91d838c166d", "vnp_ResponseCode": "00", "vnp_TransactionNo": "15780472", "vnp_TransactionStatus": "00"}	2026-12-24 20:42:46.059
10	17	paid	\N	379000	cod	\N	2026-12-24 20:49:32.429
11	19	paid	15780503	229000	vnpay	{"vnp_Amount": "22900000", "vnp_TxnRef": "ORDER19T1798122571559", "vnp_PayDate": "20261224213009", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "NCB", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261224212931", "vnp_BankTranNo": "VNP15780503", "vnp_SecureHash": "2a73bccc0b0b3ec5fb5f3b04b92c252acdc95d9eefa7f07f1a17dfc88683408171e482841388039a4f25eae8e04b7c60c0c6e201cc17d1cde723c3b5694fbd87", "vnp_ResponseCode": "00", "vnp_TransactionNo": "15780503", "vnp_TransactionStatus": "00"}	2026-12-24 21:30:18.787
\.


--
-- Data for Name: order_status_history; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.order_status_history (order_status_history_id, order_id, status, note, updated_by_id, updated_at) FROM stdin;
1	3	pending	Order placed	1	2026-10-16 11:30:33.621
2	3	cancelled	Thay đổi ý định mua hàng	1	2026-10-16 11:34:33.819
3	4	pending	Order placed	1	2026-10-16 11:34:54.693
4	4	confirmed	\N	1	2026-10-16 11:39:49.518
5	4	preparing	Đang chuẩn bị hàng	1	2026-10-29 23:12:24.45
6	4	awaiting_shipper	Phân công shipper #2	1	2026-10-29 23:15:42.043
7	4	picked_up	Đã nhận hàng	2	2026-10-29 23:21:42.025
8	4	delivering	Đang giao hàng	2	2026-10-29 23:21:45.162
9	4	delivered	Giao thành công	2	2026-10-29 23:21:49.249
10	5	pending	Order placed	1	2026-10-30 13:39:20.687
11	5	confirmed	Đã xác nhận	1	2026-10-30 13:39:43.71
12	5	preparing	Đang chuẩn bị hàng	1	2026-10-30 13:39:48.23
13	5	awaiting_shipper	Phân công shipper #2	1	2026-10-30 13:39:59.33
14	6	pending	Order placed	1	2026-10-30 13:40:15.102
15	6	confirmed	Đã xác nhận	1	2026-10-30 14:45:25.823
16	6	preparing	Đang chuẩn bị hàng	1	2026-10-30 14:45:28.695
17	6	awaiting_shipper	Phân công shipper #2	1	2026-10-30 14:45:34.916
18	6	picked_up	Đã nhận hàng	2	2026-10-30 14:45:50.625
19	6	delivering	Đang giao hàng	2	2026-10-30 14:45:52.609
20	6	delivered	Giao thành công	2	2026-10-30 14:46:06.803
21	7	pending	Order placed	1	2026-11-18 15:14:18.245
22	8	pending	Order placed	1	2026-12-11 13:19:31.183
23	9	pending	Order placed	1	2026-12-11 13:23:24.113
24	10	pending	Order placed	1	2026-12-11 13:45:55.35
25	10	confirmed	VNPAY payment succeeded	\N	2026-12-11 13:47:05.86
26	10	preparing	Đang chuẩn bị hàng	1	2026-12-18 07:24:45.287
27	10	awaiting_shipper	Phân công shipper #4	1	2026-12-18 07:24:53.543
28	10	picked_up	Đã nhận hàng	4	2026-12-18 07:25:42.753
29	10	delivering	Đang giao hàng	4	2026-12-18 07:25:44.134
30	10	delivered	Giao thành công	4	2026-12-18 07:25:45.499
31	11	pending	Order placed	1	2026-12-18 08:45:50.406
32	11	confirmed	VNPAY payment succeeded	\N	2026-12-18 08:46:49.371
33	11	preparing	Đang chuẩn bị hàng	1	2026-12-18 08:47:13.651
34	11	awaiting_shipper	Phân công shipper #4	1	2026-12-18 08:47:21.658
35	11	picked_up	Đã nhận hàng	4	2026-12-18 08:48:13.26
36	11	delivering	Đang giao hàng	4	2026-12-18 08:48:15.817
37	11	delivered	Giao thành công	4	2026-12-18 08:48:34.943
38	12	pending	Order placed	1	2026-12-18 09:41:03.057
39	13	pending	Order placed	1	2026-12-18 09:41:49.674
40	14	pending	Order placed	1	2026-12-18 09:42:21.727
41	15	pending	Order placed	1	2026-12-18 09:42:58.646
42	15	cancelled	VNPAY failed: 24	\N	2026-12-18 09:43:38.245
43	15	confirmed	VNPAY payment succeeded	\N	2026-12-18 09:44:57.764
44	15	preparing	Đang chuẩn bị hàng	1	2026-12-18 10:28:03.735
45	15	awaiting_shipper	Phân công shipper #4	1	2026-12-18 10:28:24.132
46	15	picked_up	Đã nhận hàng	4	2026-12-18 10:32:20.539
47	15	delivering	Đang giao hàng	4	2026-12-18 10:32:22.373
48	15	delivered	Giao thành công	4	2026-12-18 10:32:28.9
49	14	confirmed	Đã xác nhận	1	2026-12-20 12:21:44.712
50	14	preparing	Đang chuẩn bị hàng	1	2026-12-20 12:21:49.197
51	14	awaiting_shipper	Phân công người giao hàng #4	1	2026-12-20 12:22:04.875
52	14	picked_up	Đã nhận hàng	4	2026-12-20 12:25:04.843
53	14	delivering	Đang giao hàng	4	2026-12-20 12:25:09.357
54	14	delivered	Giao thành công	4	2026-12-20 12:25:29.217
55	16	pending	Order placed	1	2026-12-24 20:39:52.09
56	17	pending	Order placed	4	2026-12-24 20:40:07.221
57	16	cancelled	VNPAY failed: 24	\N	2026-12-24 20:40:43.821
58	18	pending	Order placed	4	2026-12-24 20:41:54.928
59	18	confirmed	VNPAY payment succeeded	\N	2026-12-24 20:42:46.059
60	18	preparing	Đang chuẩn bị hàng	5	2026-12-24 20:46:26.087
61	18	awaiting_shipper	Phân công người giao hàng #1	5	2026-12-24 20:46:31.945
62	18	picked_up	Đã nhận hàng	1	2026-12-24 20:47:34.674
63	18	delivering	Đang giao hàng	1	2026-12-24 20:47:41.38
64	18	delivered	Giao thành công	1	2026-12-24 20:48:17.167
65	17	confirmed	Đã xác nhận	5	2026-12-24 20:48:35.129
66	17	preparing	Đang chuẩn bị hàng	5	2026-12-24 20:48:38.439
67	17	awaiting_shipper	Phân công người giao hàng #1	5	2026-12-24 20:48:43.999
68	17	picked_up	Đã nhận hàng	1	2026-12-24 20:49:23.627
69	17	delivering	Đang giao hàng	1	2026-12-24 20:49:24.844
70	17	delivered	Giao thành công	1	2026-12-24 20:49:32.429
71	19	pending	Order placed	4	2026-12-24 21:29:31.515
72	19	confirmed	VNPAY payment succeeded	\N	2026-12-24 21:30:18.787
\.


--
-- Data for Name: otp; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.otp (otp_id, email, code, type, expires_at, is_used, created_at) FROM stdin;
1	ngminhtri2203@gmail.com	357262	email_verify	2026-09-24 01:24:38.33	f	2026-09-24 08:09:38.336
2	emailtoi2003@gmail.com	426160	email_verify	2026-09-24 01:34:48.561	f	2026-09-24 08:19:48.563
3	ngminhtri2203@gmail.com	299435	password_reset	2026-10-29 15:56:14.242	f	2026-10-29 22:41:14.243
4	ngminhtri2203@gmail.com	259428	password_reset	2026-10-29 16:13:18.505	f	2026-10-29 22:58:18.507
5	emailtoi2003@gmail.com	449303	email_verify	2026-12-10 17:52:27.521	f	2026-12-11 00:37:27.522
7	emailtoi2003@gmail.com	680145	email_verify	2026-12-11 01:01:51.62	t	2026-12-11 00:46:51.62
8	emailtoi2003@gmail.com	511829	password_reset	2026-12-18 07:45:48.036	f	2026-12-18 07:30:48.036
9	ngminhtri2203@gmail.com	399546	password_reset	2026-12-18 07:55:05.018	t	2026-12-18 07:40:05.018
10	emailtoi2003@gmail.com	327865	password_reset	2026-12-18 08:46:19.4	t	2026-12-18 08:31:19.4
\.


--
-- Data for Name: payment_transaction; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.payment_transaction (payment_transaction_id, order_id, gateway, gateway_txn_ref, transaction_no, amount, status, response_code, raw_response, created_at) FROM stdin;
afa63277-ed1f-4e53-9ee8-ddc39e331237	8	vnpay	ORDER8T1796969971204	\N	530000	pending	\N	\N	2026-12-11 13:19:31.183
a14b8d7c-e646-4365-a36e-94191d7868f3	9	vnpay	ORDER9T1796970204125	\N	530000	pending	\N	\N	2026-12-11 13:23:24.113
89a9297c-c41d-43bf-a1d7-5ed0a3e90fac	10	vnpay	ORDER10T1796971555363	15766279	530000	succeeded	00	{"vnp_Amount": "53000000", "vnp_TxnRef": "ORDER10T1796971555363", "vnp_PayDate": "20261211134655", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "NCB", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261211134555", "vnp_BankTranNo": "VNP15766279", "vnp_SecureHash": "5233b9824827c23d58d5c78702abe03adfa76946ea4ee499bc3b2cccb0056a8a2f91bb5fdf0225bec2416beb2b3b7b5329b9d861bcada2802ed6cbc8f77fcf48", "vnp_ResponseCode": "00", "vnp_TransactionNo": "15766279", "vnp_TransactionStatus": "00"}	2026-12-11 13:45:55.35
f418b753-c3f5-44f7-ba77-a78fef26d456	11	vnpay	ORDER11T1797558350424	15773294	590000	succeeded	00	{"vnp_Amount": "59000000", "vnp_TxnRef": "ORDER11T1797558350424", "vnp_PayDate": "20261218084642", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "NCB", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261218084550", "vnp_BankTranNo": "VNP15773294", "vnp_SecureHash": "b0caeba731406a548edb842db797cd063925e692b9826d21f7185cddc560079517fad3076b7811400eab3302d14f4ff491f19945fb4251463ab2cbfb7a716f78", "vnp_ResponseCode": "00", "vnp_TransactionNo": "15773294", "vnp_TransactionStatus": "00"}	2026-12-18 08:45:50.406
1385e819-99ae-48ef-a08d-960a2fb46e0e	15	vnpay	ORDER15T1797561778680	0	500000	failed	24	{"vnp_Amount": "50000000", "vnp_TxnRef": "ORDER15T1797561778680", "vnp_PayDate": "20261218094258", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "VNPAY", "vnp_CardType": "QRCODE", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261218094258", "vnp_SecureHash": "198ae8d74d447d7cf253c37efeb554107f798d7a83b0cb1574e140d85bd8a38a57b3243e7e3e6532faa3830284a411c6bb4ec7c87ce4b5151ac9647284a0e94e", "vnp_ResponseCode": "24", "vnp_TransactionNo": "0", "vnp_TransactionStatus": "02"}	2026-12-18 09:42:58.646
aa09f2a3-bba1-4f80-96f1-9ee0c3210b34	15	vnpay	ORDER15T1797561851314	15773345	500000	succeeded	00	{"vnp_Amount": "50000000", "vnp_TxnRef": "ORDER15T1797561851314", "vnp_PayDate": "20261218094441", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "NCB", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261218094258", "vnp_BankTranNo": "VNP15773345", "vnp_SecureHash": "9d47b3febc957a6714e1efa4de47dd8b79303a477035efadbcc411537b20333bfd1746f8c191cc7b0009d7e3332632421b92ea9358d96109aaf2a6669c56a112", "vnp_ResponseCode": "00", "vnp_TransactionNo": "15773345", "vnp_TransactionStatus": "00"}	2026-12-18 09:44:11.305
6fc7fee2-b0cf-4f21-a894-04bed5be5951	16	vnpay	ORDER16T1798119592120	0	309000	failed	24	{"vnp_Amount": "30900000", "vnp_TxnRef": "ORDER16T1798119592120", "vnp_PayDate": "20261224203952", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "VNPAY", "vnp_CardType": "QRCODE", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261224203952", "vnp_SecureHash": "012877ed24b4b37277254759985ebd79af6b3f3a2d7474512a27a32f081b4cc8a0fba9a827768f0f059dca1ea5ec3ad17042754f497424448e54f1bd7ad1eb2f", "vnp_ResponseCode": "24", "vnp_TransactionNo": "0", "vnp_TransactionStatus": "02"}	2026-12-24 20:39:52.09
9fa973ea-cf52-4289-bbbe-20e907e01d34	18	vnpay	ORDER18T1798119714943	15780472	529000	succeeded	00	{"vnp_Amount": "52900000", "vnp_TxnRef": "ORDER18T1798119714943", "vnp_PayDate": "20261224204235", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "NCB", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261224204154", "vnp_BankTranNo": "VNP15780472", "vnp_SecureHash": "17129d876000369426994c02d99b057bf540a1d2fb359a0d8b78b8e95c3f76f8ead75fda2d68ed24f503e2d9c37c8d84e9a29239f70de11a1442c91d838c166d", "vnp_ResponseCode": "00", "vnp_TransactionNo": "15780472", "vnp_TransactionStatus": "00"}	2026-12-24 20:41:54.928
3e749b92-1611-4307-8dd5-2f68ae5f7315	19	vnpay	ORDER19T1798122571559	15780503	229000	succeeded	00	{"vnp_Amount": "22900000", "vnp_TxnRef": "ORDER19T1798122571559", "vnp_PayDate": "20261224213009", "vnp_TmnCode": "MLNOWQEM", "vnp_BankCode": "NCB", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh_toan_cho_don_DH20261224212931", "vnp_BankTranNo": "VNP15780503", "vnp_SecureHash": "2a73bccc0b0b3ec5fb5f3b04b92c252acdc95d9eefa7f07f1a17dfc88683408171e482841388039a4f25eae8e04b7c60c0c6e201cc17d1cde723c3b5694fbd87", "vnp_ResponseCode": "00", "vnp_TransactionNo": "15780503", "vnp_TransactionStatus": "00"}	2026-12-24 21:29:31.515
\.


--
-- Data for Name: product; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.product (product_id, product_code, name, slug, description, category_id, brand_id, gender, colors, styles, occasions, fits, seasons, is_active, rating, num_reviews, deleted_at, deleted_by_id, created_at, updated_at) FROM stdin;
10	1004	Quần Jeans Ống Suông Elevyn	quan-jean-nam-slim-1004	Chất liệu: Vải denim (100% Cotton)\nForm: Straight	4	1	\N	{}	{}	{}	{}	{}	t	0	0	\N	\N	2026-12-11 14:59:42.286	2026-12-24 19:43:12.737
8	1002	Quần jean nam slim	quan-jean-nam-slim	Jean co giãn nhẹ, màu xanh navy	2	1	\N	{}	{}	{}	{}	{}	t	0	0	2026-12-18 02:22:02.188	1	2026-12-11 14:17:24.9	2026-12-18 02:22:02.188
7	1001	Áo thun nam cổ tròn basic	ao-thun-nam-co-tron-basic	Cotton 100%, form regular	3	1	\N	{}	{}	{}	{}	{}	t	0	0	2026-12-18 08:15:21.646	1	2026-12-11 14:17:24.9	2026-12-18 08:15:21.646
5	1008	Áo Sơ Mi Nam Tay Dài Flannel Gridline	ao-so-mi	Chất liệu: Vải Flannel caro (100% Polyester)\nForm: Loose	3	1	\N	{}	{}	{}	{}	{}	t	0	0	\N	\N	2026-11-27 07:19:42.808	2026-12-24 16:59:03.438
6	1007	Áo Sơ Mi Nam Tay Dài Warp Knit	ao-somi-be	Chất liệu: Vải warp knit sọc/trơn (65% T – 35% Rayon)\nForm: Slim	3	1	\N	{}	{}	{}	{}	{}	t	0	0	\N	\N	2026-11-27 13:07:12.697	2026-12-24 17:36:27.622
4	1006	Quần Nam Distance	quan-short-be	Chất liệu: Nỉ cào CVC\nForm: Baggy	2	1	\N	{}	{}	{}	{}	{}	t	0	0	\N	\N	2026-12-10 21:54:22.533	2026-12-24 17:56:13.421
3	1005	Áo Nam Distance	ao-thun-test-2	Chất liệu: Nỉ cào CVC\nForm: Loose	1	1	\N	{}	{}	{}	{}	{}	t	5	2	\N	\N	2026-10-16 11:01:11.611	2026-12-24 18:16:35.282
9	1003	Áo Thun Passion	ao-thun-nam-co-tron-basic-1003	Chất liệu: 100% Cotton\nForm: Boxy	1	1	\N	{}	{}	{}	{}	{}	t	0	0	\N	\N	2026-12-11 14:59:42.286	2026-12-24 19:45:31.67
12	1010	Quần Short Nam Heather	quan-short-nam-heather	Chất liệu: Vải nỉ chân cua CVC 350gsm (55% Cotton, 45% Polyester)\nForm: Loose	2	2	\N	{}	{}	{}	{}	{}	t	0	0	\N	\N	2026-12-24 19:50:47.03	2026-12-24 19:52:30.861
13	1011	Quần Short Nam Soft Mark	quan-short-kaki-nam	Chất liệu: Kaki (100% Cotton)\nForm: Slim	2	2	\N	{}	{}	{}	{}	{}	t	0	0	\N	\N	2026-12-24 19:54:49.831	2026-12-24 19:59:06.583
14	1012	Áo Thun Nam Impulse	ao-thun-nam-impulse	Chất liệu: 100% Cotton\nForm: Regular	1	1	\N	{}	{}	{}	{}	{}	t	5	1	\N	\N	2026-12-24 20:03:12.644	2026-12-24 20:57:07.35
11	1009	Quần Jeans Resolute	quan-jeans-resolute	Chất liệu: Vải Denim\nForm: Loose	4	2	\N	{}	{}	{}	{}	{}	t	4	1	\N	\N	2026-12-24 19:10:05.987	2026-12-24 20:57:15.472
\.


--
-- Data for Name: product_image; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.product_image (product_image_id, product_id, url, public_id, is_main, display_order) FROM stdin;
60	13	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117061/products/product-13-softmark3-1-8197a8f4-6bd2-46d4-a5f4-70251d194258.webp	products/product-13-softmark3-1-8197a8f4-6bd2-46d4-a5f4-70251d194258	t	0
61	14	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117422/products/product-14-impulse1-1-1d1d3ed4-d955-47f5-a5b1-d7179843f09c.webp	products/product-14-impulse1-1-1d1d3ed4-d955-47f5-a5b1-d7179843f09c	t	0
48	5	https://res.cloudinary.com/dugn6zstw/image/upload/v1798106627/products/product-5-productsomiflannelgridline-1-c804f6ff-c99e-40c5-8b86-3456053ba7ba.webp	products/product-5-productsomiflannelgridline-1-c804f6ff-c99e-40c5-8b86-3456053ba7ba	t	1
49	6	https://res.cloudinary.com/dugn6zstw/image/upload/v1798108660/products/product-6-logosomiwarpknit-1-728b6a75-4b92-41ea-b0bb-1a78ae96a555.webp	products/product-6-logosomiwarpknit-1-728b6a75-4b92-41ea-b0bb-1a78ae96a555	t	0
50	4	https://res.cloudinary.com/dugn6zstw/image/upload/v1798109787/products/product-4-distancenau3-1-c42f19a7-988a-4b0f-95ad-049832314475.webp	products/product-4-distancenau3-1-c42f19a7-988a-4b0f-95ad-049832314475	t	0
51	4	https://res.cloudinary.com/dugn6zstw/image/upload/v1798109924/products/product-4-distancetrang3-1-6395c7d3-01a6-466f-9b0d-ddf05b0d4ef4.webp	products/product-4-distancetrang3-1-6395c7d3-01a6-466f-9b0d-ddf05b0d4ef4	f	1
52	3	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110128/products/product-3-distancenau4-1-0bf3fa09-b26f-4f88-8c0d-f683457652cf.webp	products/product-3-distancenau4-1-0bf3fa09-b26f-4f88-8c0d-f683457652cf	t	0
53	3	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110129/products/product-3-distancetrang2-2-bc5869dc-e8c0-423e-9c00-4eab1414d0af.webp	products/product-3-distancetrang2-2-bc5869dc-e8c0-423e-9c00-4eab1414d0af	f	1
54	10	https://res.cloudinary.com/dugn6zstw/image/upload/v1798114024/products/product-10-quacentnjeanelevyn2-1-a16e38f3-bde5-4392-967a-123ba66ab87f.webp	products/product-10-quacentnjeanelevyn2-1-a16e38f3-bde5-4392-967a-123ba66ab87f	t	0
55	11	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115346/products/product-11-resolute1-1-4609a5db-ad4d-4ccb-804b-b989e3192c84.webp	products/product-11-resolute1-1-4609a5db-ad4d-4ccb-804b-b989e3192c84	t	0
56	9	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115647/products/product-9-passion1-1-8217d4f9-abb8-41d0-aebb-ed699ed09fe3.webp	products/product-9-passion1-1-8217d4f9-abb8-41d0-aebb-ed699ed09fe3	t	0
58	12	https://res.cloudinary.com/dugn6zstw/image/upload/v1798116668/products/product-12-heather2-2-dc001fe9-0e13-404f-aa18-601bf1884322.webp	products/product-12-heather2-2-dc001fe9-0e13-404f-aa18-601bf1884322	t	1
\.


--
-- Data for Name: product_question; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.product_question (product_question_id, product_id, user_id, content, status, answer, answered_by, answered_at, created_at, updated_at) FROM stdin;
1	6	1	nay đặt mai nhận hàng được không shop	answered	được bạn nhé , bạn đặt trước 15h ngày hôm nay sẽ có hàng trước 18h ngày mai ạ	1	2026-11-27 13:57:56.297	2026-11-27 13:57:03.579	2026-12-19 21:00:35.801
2	6	1	bgaddsdsdds	answered	Có nhen bạn ơi	1	2026-12-19 21:00:50.559	2026-11-27 15:11:16.083	2026-12-19 21:00:50.559
\.


--
-- Data for Name: product_set; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.product_set (product_set_id, name, slug, description, cover_image_url, is_active, display_order, deleted_at, deleted_by_id, created_at, updated_at, cover_image_public_id, sale_status) FROM stdin;
2	Set Đồ Ngắn Nam Lazy Fish 1	set-do-ngan-nam-lazy-fish-1	chưa có mô tả	http://localhost:5005/uploads/products/product-9-screenshot-2026-12-18-081641-1.png	f	0	2026-12-24 18:05:31.731	1	2026-12-18 10:24:35.685	2026-12-24 18:05:31.731	products/product-9-screenshot-2026-12-18-081641-1.png	selling
1	Bộ Quần Áo Nam Distance	bo-quan-ao-nam-distance	Giữa mùa hè đầy chuyển động, Poolside Club chọn kể về những khoảng nghỉ ngắn bên ánh nắng, mặt nước và những bộ trang phục thoải mái.\\nMột kỳ nghỉ ngắn “Micro Escape” nhẹ nhàng để bạn tạm ngắt nghịp, tìm lại sự thư thả để trở về với trạng thái tươi mới hơn.	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110626/product-sets/set-1-setdistance-1-2587f40f-ce7d-46d8-8192-ad889cdfe5e5.webp	t	1	\N	\N	2026-11-13 13:26:15.947	2026-12-24 18:56:55.875	product-sets/set-1-setdistance-1-2587f40f-ce7d-46d8-8192-ad889cdfe5e5	selling
\.


--
-- Data for Name: product_set_image; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.product_set_image (product_set_image_id, product_set_id, source_type, url, public_id, product_id, product_image_id, variant_image_id, is_visible, display_order, created_at) FROM stdin;
25	1	upload	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110626/product-sets/set-1-setdistance-1-2587f40f-ce7d-46d8-8192-ad889cdfe5e5.webp	product-sets/set-1-setdistance-1-2587f40f-ce7d-46d8-8192-ad889cdfe5e5	\N	\N	\N	t	0	2026-12-24 18:10:26.961
17	1	variant	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110155/variants/variant-1-distancenau1-1-2ff6d0b6-d236-4b0e-9094-027daf187c68.webp	variants/variant-1-distancenau1-1-2ff6d0b6-d236-4b0e-9094-027daf187c68	3	\N	61	t	0	2026-12-24 18:07:40.693
18	1	variant	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110236/variants/variant-46-distancetrang1-1-b6ed44d2-d7e0-4745-8e07-e73aa0f9bcb3.webp	variants/variant-46-distancetrang1-1-b6ed44d2-d7e0-4745-8e07-e73aa0f9bcb3	3	\N	63	t	0	2026-12-24 18:07:40.696
21	1	variant	https://res.cloudinary.com/dugn6zstw/image/upload/v1798109998/variants/variant-45-distancetrang1-1-2a75cd55-35bf-42bf-8dfc-292fab1fb916.webp	variants/variant-45-distancetrang1-1-2a75cd55-35bf-42bf-8dfc-292fab1fb916	4	\N	59	t	0	2026-12-24 18:07:40.704
22	1	variant	https://res.cloudinary.com/dugn6zstw/image/upload/v1798109844/variants/variant-2-distancenau1-1-a8c6ec63-bcad-4a82-98a9-89286cc0cd7b.webp	variants/variant-2-distancenau1-1-a8c6ec63-bcad-4a82-98a9-89286cc0cd7b	4	\N	57	t	0	2026-12-24 18:07:40.706
19	1	variant	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110237/variants/variant-46-distancetrang3-2-20ae2107-ef65-4441-92df-24b41d2d8924.webp	variants/variant-46-distancetrang3-2-20ae2107-ef65-4441-92df-24b41d2d8924	3	\N	64	t	1	2026-12-24 18:07:40.699
20	1	variant	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110156/variants/variant-1-distancenau4-2-619c3334-eb33-42d7-ba69-9b4570a4054d.webp	variants/variant-1-distancenau4-2-619c3334-eb33-42d7-ba69-9b4570a4054d	3	\N	62	t	1	2026-12-24 18:07:40.701
23	1	variant	https://res.cloudinary.com/dugn6zstw/image/upload/v1798109845/variants/variant-2-distancenau3-2-b1884268-29e1-4791-b1bc-37f52885f4ea.webp	variants/variant-2-distancenau3-2-b1884268-29e1-4791-b1bc-37f52885f4ea	4	\N	58	t	1	2026-12-24 18:07:40.709
24	1	variant	https://res.cloudinary.com/dugn6zstw/image/upload/v1798109999/variants/variant-45-distancetrang3-2-5341e403-9f70-41bc-b312-965a60f7e27d.webp	variants/variant-45-distancetrang3-2-5341e403-9f70-41bc-b312-965a60f7e27d	4	\N	60	t	1	2026-12-24 18:07:40.711
\.


--
-- Data for Name: product_set_item; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.product_set_item (product_set_item_id, product_set_id, product_id, default_variant_id, role_label, is_required, display_order) FROM stdin;
13	2	10	\N	\N	t	0
14	2	9	\N	\N	t	1
19	1	4	\N	\N	t	0
20	1	3	\N	\N	t	1
\.


--
-- Data for Name: product_view; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.product_view (product_view_id, user_id, product_id, viewed_at) FROM stdin;
23	1	7	2026-12-18 01:12:58.561
58	5	10	2026-12-19 17:44:14.428
59	5	9	2026-12-19 17:44:22.247
61	5	3	2026-12-19 18:12:18.316
84	4	5	2026-12-24 17:17:58.124
2	1	6	2026-12-24 17:40:04.335
14	1	5	2026-12-24 18:59:09.562
24	1	10	2026-12-24 19:37:11.581
96	1	11	2026-12-24 19:43:45.168
1	1	4	2026-12-24 19:46:26.292
104	1	12	2026-12-24 19:52:38.596
6	1	3	2026-12-24 19:59:33.671
107	1	14	2026-12-24 20:16:59.186
33	1	9	2026-12-24 20:17:13.038
109	4	14	2026-12-24 20:33:30.078
110	4	11	2026-12-24 20:40:17.23
111	4	13	2026-12-24 21:27:40.432
\.


--
-- Data for Name: review; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.review (review_id, user_id, product_id, order_item_id, rating, content, number_of_likes, is_active, deleted_at, deleted_by_id, created_at, updated_at) FROM stdin;
1	1	3	4	5	sản phẩm chất lượng tốt	1	t	\N	\N	2026-11-27 13:59:48.833	2026-11-27 13:59:48.833
2	1	3	6	5	sản phẩm bình thường	0	t	\N	\N	2026-12-19 18:19:20.98	2026-12-19 18:19:20.98
3	1	3	15	5	Áo mặc vừa vặn, chất vải ổn khi nhận hàng.	0	t	2026-12-19 18:26:01.54	1	2026-12-19 18:25:07.077	2026-12-19 18:26:01.54
4	1	10	11	4	Quần vừa size, giao hàng đúng hẹn.	0	t	2026-12-19 18:26:01.577	1	2026-12-19 18:25:14.212	2026-12-19 18:26:01.577
5	4	14	17	5	sản phẩm tốt	0	t	\N	\N	2026-12-24 20:57:07.35	2026-12-24 20:57:07.35
6	4	11	18	4	sản phẩm ổn	0	t	\N	\N	2026-12-24 20:57:15.472	2026-12-24 20:57:15.472
\.


--
-- Data for Name: review_image; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.review_image (review_image_id, review_id, url, public_id, sort_order, created_at) FROM stdin;
1	3	http://localhost:5005/uploads/reviews/review-1-1797679507074-1.png	reviews/review-1-1797679507074-1.png	0	2026-12-19 18:25:07.077
\.


--
-- Data for Name: review_like; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.review_like (review_like_id, review_id, user_id, created_at) FROM stdin;
2	1	1	2026-12-19 18:18:13.579
\.


--
-- Data for Name: schema_migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.schema_migrations (id, applied_at) FROM stdin;
create_table_20260527120000.sql	2026-09-24 08:06:35.592378+07
alter_table_20260527130000.sql	2026-09-24 08:06:36.180027+07
alter_table_20261029220000.sql	2026-10-29 22:36:48.91207+07
create_table_product_set_20261111210000.sql	2026-11-11 21:45:01.132549+07
create_table_product_set_image_20261113133000.sql	2026-11-13 13:17:24.929123+07
alter_product_set_sale_status_20261113140000.sql	2026-11-13 13:33:17.08143+07
create_table_product_view_20261127133000.sql	2026-11-27 13:35:36.760208+07
create_table_product_question_20261127140000.sql	2026-11-27 13:52:45.720516+07
alter_user_weekly_digest_20261211020000.sql	2026-12-11 01:32:42.712601+07
alter_size_unique_type_value_20261211141500.sql	2026-12-11 14:14:40.204685+07
alter_order_proof_images_20261218120000.sql	2026-12-18 08:37:49.64812+07
alter_coupon_image_20261219173000.sql	2026-12-19 17:30:36.106995+07
create_table_review_image_20261219182100.sql	2026-12-19 18:22:43.176416+07
alter_size_value_to_text_20261224155000.sql	2026-12-24 15:52:42.574551+07
\.


--
-- Data for Name: session; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.session (session_id, user_id, refresh_token, user_agent, ip, browser_name, os_name, last_active, is_active, expires_at, created_at) FROM stdin;
2	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkwMjEzMjc0LCJleHAiOjE3OTA4MTgwNzR9.xCv4pPAUJho1dnNHngoYcNeYas7uh7RrIYNjW3sK7NY	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-09-24 08:27:54.522	f	2026-10-01 01:27:54.52	2026-09-24 08:27:54.522
70	4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjQiLCJlbWFpbCI6ImVtYWlsdG9pMjAwM0BnbWFpbC5jb20iLCJyb2xlIjoic2hpcHBlciIsImlhdCI6MTc5NzU1NzU0OCwiZXhwIjoxNzk4MTYyMzQ4fQ.kSZ914_Na0k-IAUq3ffvjr54EOh9e_9QFwMjUhUnKnU	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0	::1	Edge	Windows	2026-12-18 08:47:29.47	f	2026-12-25 01:32:28.15	2026-12-18 08:32:28.154
80	5	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjUiLCJlbWFpbCI6ImFkbWluQGZhc2hpb24ubG9jYWwiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTc2Nzk1NjksImV4cCI6MTc5ODI4NDM2OX0.0s7jnXGyDEzqzPjWhH21ZVs0wrxVDfXiM3fIoTseo0s	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.35.11 Chrome/150.0.7871.250 Electron/43.8.9 Safari/537.36	::1	Chrome	Windows	2026-12-19 18:26:09.634	t	2026-12-26 11:26:09.632	2026-12-19 18:26:09.634
3	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkwMjE1NjgxLCJleHAiOjE3OTA4MjA0ODF9.SSGSvpy3vJ7m5vTd9Nid5JAm6vhb_2_uZ_Q4I5xElTw	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-09-24 09:08:01.601	f	2026-10-01 02:08:01.595	2026-09-24 09:08:01.601
85	4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjQiLCJlbWFpbCI6ImVtYWlsdG9pMjAwM0BnbWFpbC5jb20iLCJyb2xlIjoic2hpcHBlciIsImlhdCI6MTc5Nzc0NDE5NCwiZXhwIjoxNzk4MzQ4OTk0fQ.DL4bZhAunmpIyvBujqkp-wqAdJGa5pmgx4wPjqcG5Ck	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0	::1	Edge	Windows	2026-12-20 12:23:14.771	f	2026-12-27 05:23:14.769	2026-12-20 12:23:14.771
90	5	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjUiLCJlbWFpbCI6ImFkbWluQGZhc2hpb24ubG9jYWwiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTgwOTI2NTcsImV4cCI6MTc5ODY5NzQ1N30.aXOz_swhItBvd9enpCkTyTYreIAESA1wBqZC1sBqDhc	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-24 13:10:57.48	t	2026-12-31 06:10:57.479	2026-12-24 13:10:57.48
95	4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjQiLCJlbWFpbCI6ImVtYWlsdG9pMjAwM0BnbWFpbC5jb20iLCJyb2xlIjoic2hpcHBlciIsImlhdCI6MTc5ODExODc5NSwiZXhwIjoxNzk4NzIzNTk1fQ.o077jfqOq5atfEX_szmWDaw8gJZhvRnNOZGtXKRJ-Sk	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0	::1	Edge	Windows	2026-12-24 20:41:47.393	f	2026-12-31 13:26:35.446	2026-12-24 20:26:35.448
75	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3Njc0MjAzLCJleHAiOjE3OTgyNzkwMDN9.FTs84kFBUPKBEDTHz-PfZiG4XeIi4EqzutVEDwHmXto	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-19 16:56:43.346	f	2026-12-26 09:56:43.344	2026-12-19 16:56:43.346
99	4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjQiLCJlbWFpbCI6ImVtYWlsdG9pMjAwM0BnbWFpbC5jb20iLCJyb2xlIjoidXNlciIsImlhdCI6MTc5ODEyMjQxMCwiZXhwIjoxNzk4NzI3MjEwfQ.Tmn58sqDAvIkzCIl8QvQnBD-FVpw4YG32uta4_r93aI	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-24 22:20:46.399	t	2026-12-31 14:26:50.627	2026-12-24 21:26:50.628
4	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTIwODc0LCJleHAiOjE3OTI3MjU2NzR9.Rt6SUxy9W_Jl3VH5x2q1eGIGIpfJ_0k7aIeY6kJ0vps	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 10:21:14.836	f	2026-10-23 03:21:14.831	2026-10-16 10:21:14.836
76	5	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjUiLCJlbWFpbCI6ImFkbWluQGZhc2hpb24ubG9jYWwiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTc2NzYzMDYsImV4cCI6MTc5ODI4MTEwNn0.-ut1wAPHJTfGMXaSurFwqT0TFFzBYa_Gqo9oXPpHIhI	node	::1	Unknown	Unknown	2026-12-19 17:31:46.364	t	2026-12-26 10:31:46.349	2026-12-19 17:31:46.364
96	5	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjUiLCJlbWFpbCI6ImFkbWluQGZhc2hpb24ubG9jYWwiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTgxMTk4MzcsImV4cCI6MTc5ODcyNDYzN30.zwrM-gupviMbr66setmeru4027mthKN6PKtZcW0ycuA	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-24 20:43:57.418	f	2026-12-31 13:43:57.416	2026-12-24 20:43:57.418
22	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI2MzIxLCJleHAiOjE3OTI3MzExMjF9.zMmcbCIawfQ0PzyzFBN30ZK8zxYTQxx7PFAZc5FyE0s	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:52:01.69	f	2026-10-23 04:52:01.689	2026-10-16 11:52:01.69
24	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI2MzUwLCJleHAiOjE3OTI3MzExNTB9.nI6MZaubQGWJH4DVSwbUVXCYJQdeIhJ2Utn2gryf41g	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:52:30.107	f	2026-10-23 04:52:30.106	2026-10-16 11:52:30.107
86	4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjQiLCJlbWFpbCI6ImVtYWlsdG9pMjAwM0BnbWFpbC5jb20iLCJyb2xlIjoic2hpcHBlciIsImlhdCI6MTc5Nzc0NDIzMSwiZXhwIjoxNzk4MzQ5MDMxfQ.yrht7awvEUhxU4miI2WEQeBWrwcUAONgDtAbEZclT4M	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0	::1	Edge	Windows	2026-12-20 12:23:51.546	f	2026-12-27 05:23:51.544	2026-12-20 12:23:51.546
71	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NTU4Mjg1LCJleHAiOjE3OTgxNjMwODV9.qIwqKdQBwlzB12oIfSc-AOzo5BavhmRyebPOx2ig7SA	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-18 08:44:45.78	f	2026-12-25 01:44:45.778	2026-12-18 08:44:45.78
81	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3Njg0NDk1LCJleHAiOjE3OTgyODkyOTV9.ssQvhn5pD4rbs22nygzQGCDz8x-H7Z2hHi2h4-6E2fQ	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-19 20:32:53.872	f	2026-12-26 12:48:15.775	2026-12-19 19:48:15.777
26	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI2Mzc5LCJleHAiOjE3OTI3MzExNzl9.3sKnrFOMfyi3kB2iOOTXRGqNOs_9rGhK1QKUlSES6rU	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-16 11:52:59.903	f	2026-10-23 04:52:59.901	2026-10-16 11:52:59.903
27	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTM2MzA1LCJleHAiOjE3OTI3NDExMDV9.aNoak_X-JjFhomlFpXjLltlQPVUWCSJX8BTVGVfZKH0	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-16 14:38:25.522	f	2026-10-23 07:38:25.519	2026-10-16 14:38:25.522
28	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkzMjkwMTIzLCJleHAiOjE3OTM4OTQ5MjN9.EmyHtfphKgGYAucxEWdEw7qkpt73BQDYrtFOhrgnU1U	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-29 23:08:43.88	f	2026-11-05 16:08:43.878	2026-10-29 23:08:43.88
30	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkzMjkwNzE2LCJleHAiOjE3OTM4OTU1MTZ9.zFjXkBx_EDl1Qz51SXY-qkWZTMaQH0WUTU59nCAf8Tc	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-29 23:18:36.427	f	2026-11-05 16:18:36.423	2026-10-29 23:18:36.427
32	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkzMjkwOTUxLCJleHAiOjE3OTM4OTU3NTF9.POzVPUYApwN7o_cRPMa3BQ31oTNW6v6jc5_udfteqCo	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-29 23:22:31.515	f	2026-11-05 16:22:31.512	2026-10-29 23:22:31.515
55	4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjQiLCJlbWFpbCI6ImVtYWlsdG9pMjAwM0BnbWFpbC5jb20iLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjkyNDg3NiwiZXhwIjoxNzk3NTI5Njc2fQ.j-7Sd4XtXxTSOwax3xlqRv64gejxxs3mZb4adChUkZs	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-11 00:47:56.826	f	2026-12-17 17:47:56.824	2026-12-11 00:47:56.826
72	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NTYwOTg0LCJleHAiOjE3OTgxNjU3ODR9.30kqUVBCaQ3Xs9v69o8IsHpZrzX-SdL9QSH0FiPJwQg	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-18 09:29:44.425	f	2026-12-25 02:29:44.42	2026-12-18 09:29:44.425
82	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3Njg4NjkyLCJleHAiOjE3OTgyOTM0OTJ9.x0xyf4J9C2eEuYfXwmVbJiA_iY8iGAfwjtwQ8YHInt4	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-19 21:13:45.704	f	2026-12-26 13:58:12.431	2026-12-19 20:58:12.434
87	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NzQ1MzEwLCJleHAiOjE3OTgzNTAxMTB9.W1DyVBCM17LjvIVxHHV95xfMwMVq40m2Dg5kERVvYcw	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-20 12:41:50.241	f	2026-12-27 05:41:50.239	2026-12-20 12:41:50.241
92	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk4MTAxNDAxLCJleHAiOjE3OTg3MDYyMDF9.LLl_ZXLkFXmwCN2iq9gYWrnMqeEDA9qgEyPrnMCO5HE	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-24 15:36:41.188	f	2026-12-31 08:36:41.186	2026-12-24 15:36:41.188
59	5	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjUiLCJlbWFpbCI6ImFkbWluQGZhc2hpb24ubG9jYWwiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTY5MjgwNDMsImV4cCI6MTc5NzUzMjg0M30.fz8u23g8otz4haQc3EIfJAoYkci4a8GtZQCMVioGV08	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.33.34 Chrome/150.0.7871.250 Electron/43.8.9 Safari/537.36	::1	Chrome	Windows	2026-12-11 01:40:43.954	t	2026-12-17 18:40:43.953	2026-12-11 01:40:43.954
77	5	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjUiLCJlbWFpbCI6ImFkbWluQGZhc2hpb24ubG9jYWwiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTc2NzYzNzQsImV4cCI6MTc5ODI4MTE3NH0.S41UsCC03H2YS9TAVHaQ7qOfIj70m1sCorvoo_gIqDo	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.35.11 Chrome/150.0.7871.250 Electron/43.8.9 Safari/537.36	::1	Chrome	Windows	2026-12-19 18:09:32.689	t	2026-12-26 10:32:54.444	2026-12-19 17:32:54.448
74	4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjQiLCJlbWFpbCI6ImVtYWlsdG9pMjAwM0BnbWFpbC5jb20iLCJyb2xlIjoic2hpcHBlciIsImlhdCI6MTc5NzU2NDYyNCwiZXhwIjoxNzk4MTY5NDI0fQ.AVo4WCXw1hPFefRgZ0om1X10imh7UCZXoYHb3ZvqSlQ	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0	::1	Edge	Windows	2026-12-18 10:30:24.651	f	2026-12-25 03:30:24.648	2026-12-18 10:30:24.651
94	4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjQiLCJlbWFpbCI6ImVtYWlsdG9pMjAwM0BnbWFpbC5jb20iLCJyb2xlIjoic2hpcHBlciIsImlhdCI6MTc5ODEwNzQ3NSwiZXhwIjoxNzk4NzEyMjc1fQ.sBHGzVul1WakGCR5jYl3nG6b-cPRVL1HP82FFRgSqDw	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0	::1	Edge	Windows	2026-12-24 17:17:55.146	f	2026-12-31 10:17:55.145	2026-12-24 17:17:55.146
91	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk4MDk2ODQzLCJleHAiOjE3OTg3MDE2NDN9.ZcWqnGCh-m8GVIJXhDAKxTYo1UhKIJkpx6bTBMHkZ2o	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-24 14:20:43.915	f	2026-12-31 07:20:43.913	2026-12-24 14:20:43.915
69	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NTU0NTcxLCJleHAiOjE3OTgxNTkzNzF9.KE6q6YsHx_CIxVKitGsPL1GlPFrqFtno-5imJG3Y5Xg	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-18 08:15:11.62	f	2026-12-25 00:42:51.269	2026-12-18 07:42:51.272
89	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NzQ2NDI4LCJleHAiOjE3OTgzNTEyMjh9.8kaWj8v-dJhTGPt9O07VfCLA3RUno8NFXsgnkIbcV1g	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-20 13:00:28.552	f	2026-12-27 06:00:28.55	2026-12-20 13:00:28.552
57	5	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjUiLCJlbWFpbCI6ImFkbWluQGZhc2hpb24ubG9jYWwiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTY5MjU4MzUsImV4cCI6MTc5NzUzMDYzNX0.w-RkZrh5D5xo6RKx6sm5O7qD-90-paxwUiYcjSAFNjo	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.10248	::1	Unknown	Windows	2026-12-11 01:03:55.262	t	2026-12-17 18:03:55.26	2026-12-11 01:03:55.262
62	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk2OTcxNTQwLCJleHAiOjE3OTc1NzYzNDB9.spG_FTaqnKqcAv-L6Of5UUI67A7grbLFzDr-bIXxUHc	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-11 14:22:58.99	f	2026-12-18 06:45:40.446	2026-12-11 13:45:40.449
68	4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjQiLCJlbWFpbCI6ImVtYWlsdG9pMjAwM0BnbWFpbC5jb20iLCJyb2xlIjoic2hpcHBlciIsImlhdCI6MTc5NzU1MzUyOSwiZXhwIjoxNzk4MTU4MzI5fQ.9MtxkXO9yd-oMkWQJi7IHIgDXD0kbEOfPMLsuRA7PrM	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0	::1	Edge	Windows	2026-12-18 07:25:29.008	f	2026-12-25 00:25:29.007	2026-12-18 07:25:29.008
66	5	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjUiLCJlbWFpbCI6ImFkbWluQGZhc2hpb24ubG9jYWwiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTc1MzI0NjEsImV4cCI6MTc5ODEzNzI2MX0.apGGFk_uMxflX15sPgVat9c5HF2t0WT05T3uxsKyxuc	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.35.4 Chrome/150.0.7871.250 Electron/43.8.9 Safari/537.36	::1	Chrome	Windows	2026-12-18 01:34:21.244	t	2026-12-24 18:34:21.242	2026-12-18 01:34:21.244
63	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk2OTc1OTEwLCJleHAiOjE3OTc1ODA3MTB9.EhHKsz3ulvSdiWqOC-v32VpBjYNr3rMe7NTdzlvU6jk	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-11 14:58:30.111	f	2026-12-18 07:58:30.108	2026-12-11 14:58:30.111
64	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NTMwNzMxLCJleHAiOjE3OTgxMzU1MzF9.rm3y5wT7nHnPLExfRBRQQE5brSSGRfO5_pNGoGXZegM	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-18 01:05:31.598	f	2026-12-24 18:05:31.6	2026-12-18 01:05:31.598
65	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NTMyMTYxLCJleHAiOjE3OTgxMzY5NjF9.u4nu9Cv2vYQcYd9xqvJCLHRI0JwJg8Q1bslFukg_7Sc	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-18 02:48:43.208	f	2026-12-24 18:29:21.175	2026-12-18 01:29:21.177
67	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NTUyMTMyLCJleHAiOjE3OTgxNTY5MzJ9.IdZCNG6MKQYnFsbvqGt4LGm0mGbtuunylfJIhJkv8P8	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-18 07:18:36.868	f	2026-12-25 00:02:12.35	2026-12-18 07:02:12.351
88	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NzQ2Mjg5LCJleHAiOjE3OTgzNTEwODl9.w3x2KwInAJH7fNypNhm0SP-hyTbws1viTDmC70Aq7-k	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-20 12:58:09.28	f	2026-12-27 05:58:09.278	2026-12-20 12:58:09.28
5	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTIwOTM1LCJleHAiOjE3OTI3MjU3MzV9.A0bzHZ7jS_yG28d7mLPvKrRjoQMcVrobW6rUfVWx1oA	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-16 11:25:13.14	f	2026-10-23 03:22:15.696	2026-10-16 10:22:15.7
6	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTIyODUxLCJleHAiOjE3OTI3Mjc2NTF9.KLVuPEkxTEUTskQui4SvX1x_1eAlPW9HVesDb3y56S4	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 10:54:11.411	f	2026-10-23 03:54:11.408	2026-10-16 10:54:11.411
7	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTIzMjcxLCJleHAiOjE3OTI3MjgwNzF9.fQocT9eipI8rcnlg2lIa7Maapz5zzbSX0QlKpuu0YG8	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:01:11.534	f	2026-10-23 04:01:11.53	2026-10-16 11:01:11.534
73	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NTYxOTIwLCJleHAiOjE3OTgxNjY3MjB9.MuMDXHgIIJlZZKYImkwMPQimUuUsmNbxPEvolal3e2k	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-18 10:32:58.944	f	2026-12-25 02:45:20.362	2026-12-18 09:45:20.367
78	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3Njc2NTczLCJleHAiOjE3OTgyODEzNzN9.9jqT8zY7GkUdPARGRUBTpcKmaNDFDJtjeXbDCQxoNSc	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-19 18:06:51.756	f	2026-12-26 10:36:13.215	2026-12-19 17:36:13.217
83	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NjkwNzU3LCJleHAiOjE3OTgyOTU1NTd9.KbmHuS94OI4zhEw8D1IYvdHZmrK4IDKBEPwawquyhHY	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-19 21:32:37.627	f	2026-12-26 14:32:37.625	2026-12-19 21:32:37.627
97	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6InNoaXBwZXIiLCJpYXQiOjE3OTgxMTk5NDQsImV4cCI6MTc5ODcyNDc0NH0.ZP8O6b2SisYNz5RlFw_Qd8rSwa2FoCYyiOqts4xkmNk	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0	::1	Edge	Windows	2026-12-24 20:45:44.361	t	2026-12-31 13:45:44.359	2026-12-24 20:45:44.361
93	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk4MTAyNTk3LCJleHAiOjE3OTg3MDczOTd9.nHSwIR9XrW12rxbt_-nqzJ1s6ZYTTGDkItSDUfw7II4	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-24 20:27:28.139	f	2026-12-31 08:56:37.812	2026-12-24 15:56:37.814
8	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTIzODgyLCJleHAiOjE3OTI3Mjg2ODJ9.YO0UKX-gOxys6u0hfBsvS8oSdJCvoRzqn911fe6ayn0	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:11:22.491	f	2026-10-23 04:11:22.49	2026-10-16 11:11:22.491
9	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTIzODk1LCJleHAiOjE3OTI3Mjg2OTV9.dY8tO00ej_PWZ6HB6bGCYDnoFCqIOzOmvolbSC0cd_M	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:11:35.368	f	2026-10-23 04:11:35.366	2026-10-16 11:11:35.368
10	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTIzOTExLCJleHAiOjE3OTI3Mjg3MTF9.LwZgxxFJIXurbpNE4tV8RhLWg0wQMo1UHR1K6J4kvq8	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:11:51.285	f	2026-10-23 04:11:51.283	2026-10-16 11:11:51.285
11	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI0MDYzLCJleHAiOjE3OTI3Mjg4NjN9.mJa7ie-mvBDrU8BPaivYsK4-xvTKurSOPxBPbyQ48ak	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:14:23.153	f	2026-10-23 04:14:23.151	2026-10-16 11:14:23.153
12	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI0MDgxLCJleHAiOjE3OTI3Mjg4ODF9.TtQfFdK-gEgsPY7fEx32iw8nFamrLxRcqBh5TlTNCmw	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:14:41.865	f	2026-10-23 04:14:41.862	2026-10-16 11:14:41.865
13	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI0MTE3LCJleHAiOjE3OTI3Mjg5MTd9.3Pa6JrzpYMeNqc_IKs8_q3iuI0MzyC8hf0XdNt06fa4	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:15:17.676	f	2026-10-23 04:15:17.673	2026-10-16 11:15:17.676
14	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI0MjY2LCJleHAiOjE3OTI3MjkwNjZ9.l2JsxNqzS80Udge34rUzhM6ELOepJWXzSILQzHZjF-Q	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:17:46.382	f	2026-10-23 04:17:46.377	2026-10-16 11:17:46.382
15	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI0NDkwLCJleHAiOjE3OTI3MjkyOTB9.QFqyPurjYt1j0-CBV24z5NVyZjAu9S2ck2ebS8HAhCs	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:21:30.156	f	2026-10-23 04:21:30.154	2026-10-16 11:21:30.156
16	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI0NTgxLCJleHAiOjE3OTI3MjkzODF9.DArHrJR4cIyy9I9GMHxNp_FgaPnwUuGAGWTlqQcUpLk	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:23:01.022	f	2026-10-23 04:23:01.02	2026-10-16 11:23:01.022
18	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI1MTU4LCJleHAiOjE3OTI3Mjk5NTh9.eiv_Wd5oogDpVdHe6cJJyZJkTjj2EX3eY8o0hItGMpI	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:32:38.864	f	2026-10-23 04:32:38.855	2026-10-16 11:32:38.864
19	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI1MTk5LCJleHAiOjE3OTI3Mjk5OTl9.WMOchkrFU4LwEe0RTaLcBhNNv1izWRmGEkQePOWqxlg	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:33:19.884	f	2026-10-23 04:33:19.874	2026-10-16 11:33:19.884
20	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkyMTI2MzAyLCJleHAiOjE3OTI3MzExMDJ9.H0w2_KpxDpIHAPwikZpOfwJeqrbUrNruqy0aEn-U33E	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9444	::1	Unknown	Windows	2026-10-16 11:51:42.527	f	2026-10-23 04:51:42.525	2026-10-16 11:51:42.527
33	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkzMzM3NDQwLCJleHAiOjE3OTM5NDIyNDB9.bVabODLPnXbHMOT5ojTBl7P2LQoWaBgcjhJiRnm5ocA	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-30 12:34:47.772	f	2026-11-06 05:17:20.727	2026-10-30 12:17:20.73
34	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkzMzM5NjE5LCJleHAiOjE3OTM5NDQ0MTl9.ltkpJztd8fSz3zTtaZS2Yn00vntHSW3hGbhbRq_I9Rk	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-30 13:24:17.504	f	2026-11-06 05:53:39.296	2026-10-30 12:53:39.299
36	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkzMzQxNTU4LCJleHAiOjE3OTM5NDYzNTh9.7p8TjL6m8dCyMN0dGdz_jsgJ7cer1VF-ZjnAMykQHmY	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-30 13:25:58.945	f	2026-11-06 06:25:58.945	2026-10-30 13:25:58.945
38	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkzMzQyMzEzLCJleHAiOjE3OTM5NDcxMTN9.ZcheYT7BY9kihwMph_lDiqPIeuwrm4AP6amjdBr7EFw	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-30 13:38:33.051	f	2026-11-06 06:38:33.051	2026-10-30 13:38:33.051
40	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzkzMzQ1NDYzLCJleHAiOjE3OTM5NTAyNjN9.pm_yYKOqHAtwc5JnipBPkHKN3ekbJ_B6k0CnjAUMIio	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-10-30 14:47:01.726	f	2026-11-06 07:31:03.652	2026-10-30 14:31:03.655
42	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk0NDA4NjYxLCJleHAiOjE3OTUwMTM0NjF9.t7ZckBqSvAd8uJYNNncYYutoESgAiQv89VaZ89ENKnE	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-11 21:51:01.723	f	2026-11-18 14:51:01.719	2026-11-11 21:51:01.723
43	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk0NTQ5MzQxLCJleHAiOjE3OTUxNTQxNDF9.gNZslTPEz9s4U54fCZkMGKp4xgR20S7Yufi75kUwK-A	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-13 12:55:41.696	f	2026-11-20 05:55:41.695	2026-11-13 12:55:41.696
44	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk0NTUxMDQyLCJleHAiOjE3OTUxNTU4NDJ9.CBpQJ5AW0G2VDyux4OK4SIhVUBstU_7C7beZ9EG6xd0	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-13 13:39:59.749	f	2026-11-20 06:24:02.648	2026-11-13 13:24:02.651
45	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk0NTUzNzI1LCJleHAiOjE3OTUxNTg1MjV9.bl4KD9pU5XViuDTYmZCx9DISCRQk68LyIUXlNDYxgd4	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-13 14:08:45.054	f	2026-11-20 07:08:45.051	2026-11-13 14:08:45.054
47	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk0NTU2OTIyLCJleHAiOjE3OTUxNjE3MjJ9.Bw1fo60B6et_0DOnopeE2HjkaROImfM468b9WNnLapg	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-13 15:02:02.383	f	2026-11-20 08:02:02.382	2026-11-13 15:02:02.383
48	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk0OTg5NjM1LCJleHAiOjE3OTU1OTQ0MzV9.322ENs3HlDtq52fDN5BhwVy3luFgGya8AAELovWjHhY	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-18 15:13:55.53	f	2026-11-25 08:13:55.516	2026-11-18 15:13:55.53
49	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk1NzM4NTc1LCJleHAiOjE3OTYzNDMzNzV9.S7JI3y--8hmLj20VPfnDSjCYpaHwTZCCBH8bocQ7K4s	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-27 07:16:15.32	f	2026-12-04 00:16:15.318	2026-11-27 07:16:15.32
50	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk1NzU5MzQ2LCJleHAiOjE3OTYzNjQxNDZ9.rERrRK2hLWrwVS8VX5detfsjn1b_1QP8pif91QzMdjE	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-27 13:36:29.556	f	2026-12-04 06:02:26.931	2026-11-27 13:02:26.932
53	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk1NzY2NTk4LCJleHAiOjE3OTYzNzEzOTh9.ke00vronX7eGhSufpdPOHmKOcQfjsnSRnB9kvqmwi9k	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-27 15:03:18.393	f	2026-12-04 08:03:18.388	2026-11-27 15:03:18.393
54	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk2OTAxMTk0LCJleHAiOjE3OTc1MDU5OTR9.AkoHXOn-Jvahz-TnKbrP3gSHVbN7HtBb0MHmBrHCnY0	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-10 18:13:14.113	f	2026-12-17 11:13:14.11	2026-12-10 18:13:14.113
51	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk1NzYxNTAyLCJleHAiOjE3OTYzNjYzMDJ9.vGSzqyLmmKUEf7JcNvKRQ7SxSqkkBW4LoGebZgs2Xh4	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-27 13:38:22.576	f	2026-12-04 06:38:22.576	2026-11-27 13:38:22.576
52	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk1NzYyNTc4LCJleHAiOjE3OTYzNjczNzh9.T9WrtwkNF-b0odmPBdrjvABMDCMFiHgjMAjLkSbDCkE	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-11-27 13:56:18.209	f	2026-12-04 06:56:18.209	2026-11-27 13:56:18.209
56	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk2OTI0OTQ0LCJleHAiOjE3OTc1Mjk3NDR9.sDmDZw8CSShL-lTMQJgsXvQ2MaG7YOtwOuVutPm2qQ8	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-11 00:49:04.591	f	2026-12-17 17:49:04.589	2026-12-11 00:49:04.591
58	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk2OTI2MTAwLCJleHAiOjE3OTc1MzA5MDB9.gEEbxC7CigJAaUxbuJ5co5yufsoOyE3JJGwXsf1vaEA	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-11 01:08:20.231	f	2026-12-17 18:08:20.227	2026-12-11 01:08:20.231
60	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk2OTI5MTUyLCJleHAiOjE3OTc1MzM5NTJ9.Wa3wyCgl-BrXdgQJKdBNy_zaV1ChSiIm-6rk3jaFYCg	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-11 01:59:12.389	f	2026-12-17 18:59:12.386	2026-12-11 01:59:12.389
61	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk2OTY5NzQzLCJleHAiOjE3OTc1NzQ1NDN9.mdqXTMSW5NNdH7PgjvBrN3rnREzHKLzLgBv2uhYCsKI	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-11 13:15:43.383	f	2026-12-18 06:15:43.381	2026-12-11 13:15:43.383
98	4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjQiLCJlbWFpbCI6ImVtYWlsdG9pMjAwM0BnbWFpbC5jb20iLCJyb2xlIjoidXNlciIsImlhdCI6MTc5ODEyMDU5OCwiZXhwIjoxNzk4NzI1Mzk4fQ.S8nALifH-I4-mBHm767lkiPe1_p3bOAwwoFsNAi47Fs	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-24 20:56:38.529	f	2026-12-31 13:56:38.527	2026-12-24 20:56:38.529
79	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3Njc5MDAwLCJleHAiOjE3OTgyODM4MDB9.XJK97w0s3jc-5JhVN3YPtqIU64XdYGZq1O3v13-RKAM	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-19 18:31:48.219	f	2026-12-26 11:16:40.309	2026-12-19 18:16:40.311
84	1	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJlbWFpbCI6Im5nbWluaHRyaTIyMDNAZ21haWwuY29tIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzk3NzQ0MDgzLCJleHAiOjE3OTgzNDg4ODN9.Fs4CwYtxpdvQD_8d0-I98k_MA13sjs1aT0kJU8Ay2KU	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	::1	Chrome	Windows	2026-12-20 12:21:23.786	f	2026-12-27 05:21:23.783	2026-12-20 12:21:23.786
\.


--
-- Data for Name: size; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.size (size_id, value, description, type, deleted_at, deleted_by_id, created_at, updated_at) FROM stdin;
3	M	160 - 167 cm, 48 - 54 kg	Áo	\N	\N	2026-12-24 17:24:28.429	2026-12-24 17:24:28.429
1	L	165 - 172 cm, 54 -62 kg	Áo	\N	\N	2026-10-16 10:46:02.029	2026-12-24 17:24:53.219
2	L	165 - 175 cm, 63 - 72 kg	Quần	\N	\N	2026-12-11 14:16:16.22	2026-12-24 17:26:32.777
4	M	160 - 170 cm, 54 - 62 kg	Quần	\N	\N	2026-12-24 17:26:54.957	2026-12-24 17:27:11.372
\.


--
-- Data for Name: trending_keyword; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.trending_keyword (trending_keyword_id, keyword, search_count, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."user" (user_id, user_code, name, email, password, phone, role, is_verified, is_active, blocked_at, avatar_url, avatar_public_id, created_at, updated_at, notify_new_products) FROM stdin;
5	3	Quản trị viên	admin@fashion.local	$2a$12$wbye4dL9vzIqrlr41wtfF.RPUfEfTHxbVFgtm2hxwRP83MwKk3WeG	\N	admin	t	t	\N	\N	\N	2026-12-11 01:01:34.347	2026-12-11 01:41:08.728	f
4	2	MinhTri	emailtoi2003@gmail.com	$2a$12$hGfQ9sHB1OGru1EmNjgDVOG6KudRDEJvoMna1hPNg6i.h/vPhU.aG	\N	user	t	t	\N	\N	\N	2026-12-11 00:46:51.61	2026-12-24 20:44:49.416	t
1	1	Nguyen Minh Tri	ngminhtri2203@gmail.com	$2a$12$yxFktWAyo5M8RV4KopC0xeBvsWYNQHqIbapPwrCJ/awHM3OVlhZim	\N	shipper	t	t	\N	\N	\N	2026-09-24 08:09:38.326	2026-12-24 20:44:52.363	t
\.


--
-- Data for Name: user_coupon; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_coupon (user_coupon_id, user_id, coupon_id, collected_at, used_at, is_used) FROM stdin;
1	1	2	2026-12-19 17:43:22.217	\N	f
2	5	2	2026-12-19 17:43:31.567	\N	f
3	5	1	2026-12-19 17:49:55.649	\N	f
4	5	3	2026-12-19 17:50:08.372	\N	f
5	1	1	2026-12-24 20:19:44.463	2026-12-24 20:39:52.09	t
7	4	2	2026-12-24 20:40:33.612	2026-12-24 20:41:54.928	t
6	4	1	2026-12-24 20:33:47.716	2026-12-24 21:29:31.515	t
\.


--
-- Data for Name: variant; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.variant (variant_id, product_id, color_id, price, cost_price, percent_discount, is_active, deleted_at, deleted_by_id, created_at, updated_at) FROM stdin;
36	3	1	300000	150000	0	t	2026-11-27 13:20:28.186	1	2026-11-27 13:03:20.291	2026-11-27 13:20:28.186
38	7	1	350000	150000	0	t	\N	\N	2026-12-11 14:17:24.9	2026-12-11 14:17:24.9
39	8	1	590000	280000	10	t	\N	\N	2026-12-11 14:17:24.9	2026-12-11 14:17:24.9
3	5	6	500000	400000	10	t	\N	\N	2026-11-27 07:25:57.542	2026-12-24 17:27:35.742
42	5	5	500000	400000	10	t	\N	\N	2026-12-24 17:16:28.169	2026-12-24 17:29:45.586
37	6	2	449000	350000	0	t	\N	\N	2026-11-27 13:07:39.895	2026-12-24 17:38:51.385
44	6	7	449000	350000	0	t	\N	\N	2026-12-24 17:39:35.806	2026-12-24 17:39:35.806
2	4	6	219000	100000	10	t	\N	\N	2026-11-13 12:58:38.041	2026-12-24 17:57:10.712
45	4	2	219000	100000	10	t	\N	\N	2026-12-24 17:59:24.328	2026-12-24 17:59:24.328
1	3	6	219000	100000	10	t	\N	\N	2026-10-16 11:04:54.579	2026-12-24 18:03:19.876
41	10	5	399000	300000	10	t	\N	\N	2026-12-11 14:59:42.286	2026-12-24 19:07:49.333
46	3	2	219000	100000	0	t	\N	\N	2026-12-24 18:03:43.453	2026-12-24 19:26:36.817
47	11	1	599000	500000	0	t	\N	\N	2026-12-24 19:30:38.294	2026-12-24 19:31:55.37
40	9	2	329000	200000	0	t	\N	\N	2026-12-11 14:59:42.286	2026-12-24 19:34:46.351
48	12	2	379000	250000	0	t	\N	\N	2026-12-24 19:52:00.916	2026-12-24 19:52:30.861
49	13	2	249000	150000	0	t	\N	\N	2026-12-24 19:58:37.294	2026-12-24 19:59:06.583
50	14	2	349000	250000	0	t	\N	\N	2026-12-24 20:04:19.963	2026-12-24 20:04:55.272
\.


--
-- Data for Name: variant_image; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.variant_image (variant_image_id, variant_id, url, public_id, is_main, display_order) FROM stdin;
63	46	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110236/variants/variant-46-distancetrang1-1-b6ed44d2-d7e0-4745-8e07-e73aa0f9bcb3.webp	variants/variant-46-distancetrang1-1-b6ed44d2-d7e0-4745-8e07-e73aa0f9bcb3	t	0
64	46	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110237/variants/variant-46-distancetrang3-2-20ae2107-ef65-4441-92df-24b41d2d8924.webp	variants/variant-46-distancetrang3-2-20ae2107-ef65-4441-92df-24b41d2d8924	f	1
39	36	http://localhost:5005/uploads/variants/variant-36-screenshot-2026-11-11-220049-1.png	variants/variant-36-screenshot-2026-11-11-220049-1.png	t	0
71	40	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115713/variants/variant-40-passion1-1-58fb2785-269d-499c-9a5b-fbef80374fd7.webp	variants/variant-40-passion1-1-58fb2785-269d-499c-9a5b-fbef80374fd7	t	0
72	40	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115714/variants/variant-40-passion2-2-f0647fe4-3e20-47aa-8fc6-06524c68c581.webp	variants/variant-40-passion2-2-f0647fe4-3e20-47aa-8fc6-06524c68c581	f	1
52	37	https://res.cloudinary.com/dugn6zstw/image/upload/v1798108682/variants/variant-37-somiwarpknittrang1-1-69da259e-d472-46f8-92c3-ed4f0c9591ed.webp	variants/variant-37-somiwarpknittrang1-1-69da259e-d472-46f8-92c3-ed4f0c9591ed	t	0
53	37	https://res.cloudinary.com/dugn6zstw/image/upload/v1798108683/variants/variant-37-somiwarpknittrang2-2-62d28e74-6517-4595-aa56-f9ce23d7bda5.webp	variants/variant-37-somiwarpknittrang2-2-62d28e74-6517-4595-aa56-f9ce23d7bda5	f	1
54	37	https://res.cloudinary.com/dugn6zstw/image/upload/v1798108684/variants/variant-37-somiwarpknittrang3-3-81dbf568-5bbc-4123-a151-5d089541ebce.webp	variants/variant-37-somiwarpknittrang3-3-81dbf568-5bbc-4123-a151-5d089541ebce	f	2
47	3	https://res.cloudinary.com/dugn6zstw/image/upload/v1798106839/variants/variant-3-productsomiflannelgridline-1-c9c65e25-d636-4bb3-9c21-d7c04a54a3f4.webp	variants/variant-3-productsomiflannelgridline-1-c9c65e25-d636-4bb3-9c21-d7c04a54a3f4	t	0
48	3	https://res.cloudinary.com/dugn6zstw/image/upload/v1798106840/variants/variant-3-variantflannelnau1-2-74660386-ef45-44fa-b29d-8e12d0cc4558.jpg	variants/variant-3-variantflannelnau1-2-74660386-ef45-44fa-b29d-8e12d0cc4558	f	1
49	3	https://res.cloudinary.com/dugn6zstw/image/upload/v1798106841/variants/variant-3-variantflannelnau2-3-bd6ee7a6-1e93-4191-8f78-3b323cafba83.webp	variants/variant-3-variantflannelnau2-3-bd6ee7a6-1e93-4191-8f78-3b323cafba83	f	2
50	42	https://res.cloudinary.com/dugn6zstw/image/upload/v1798107398/variants/variant-42-variantflannelxanh1-1-49e62d5b-9868-4bad-868b-5ebe8a03d99b.jpg	variants/variant-42-variantflannelxanh1-1-49e62d5b-9868-4bad-868b-5ebe8a03d99b	t	0
51	42	https://res.cloudinary.com/dugn6zstw/image/upload/v1798108131/variants/variant-42-variantflannelxanh2-1-478b5cad-7d19-4467-9269-98f557509f1f.jpg	variants/variant-42-variantflannelxanh2-1-478b5cad-7d19-4467-9269-98f557509f1f	f	1
65	41	https://res.cloudinary.com/dugn6zstw/image/upload/v1798114096/variants/variant-41-quacentnjeanelevyn1-1-9bd1f91f-b87c-44ae-80eb-06eb9d4c60f4.webp	variants/variant-41-quacentnjeanelevyn1-1-9bd1f91f-b87c-44ae-80eb-06eb9d4c60f4	t	0
55	44	https://res.cloudinary.com/dugn6zstw/image/upload/v1798108786/variants/variant-44-somiwarpknitxanh1-1-f9552758-a3f8-47af-afc2-873d94ed23a3.webp	variants/variant-44-somiwarpknitxanh1-1-f9552758-a3f8-47af-afc2-873d94ed23a3	f	0
56	44	https://res.cloudinary.com/dugn6zstw/image/upload/v1798108787/variants/variant-44-somiwarpknitxanh2-2-b48fcfb8-1e03-43c2-86c6-e3d66d7a7e9a.webp	variants/variant-44-somiwarpknitxanh2-2-b48fcfb8-1e03-43c2-86c6-e3d66d7a7e9a	t	1
66	41	https://res.cloudinary.com/dugn6zstw/image/upload/v1798114097/variants/variant-41-quacentnjeanelevyn2-2-93b30392-2b22-4003-a535-81838d10ca2b.webp	variants/variant-41-quacentnjeanelevyn2-2-93b30392-2b22-4003-a535-81838d10ca2b	f	1
57	2	https://res.cloudinary.com/dugn6zstw/image/upload/v1798109844/variants/variant-2-distancenau1-1-a8c6ec63-bcad-4a82-98a9-89286cc0cd7b.webp	variants/variant-2-distancenau1-1-a8c6ec63-bcad-4a82-98a9-89286cc0cd7b	t	0
58	2	https://res.cloudinary.com/dugn6zstw/image/upload/v1798109845/variants/variant-2-distancenau3-2-b1884268-29e1-4791-b1bc-37f52885f4ea.webp	variants/variant-2-distancenau3-2-b1884268-29e1-4791-b1bc-37f52885f4ea	f	1
59	45	https://res.cloudinary.com/dugn6zstw/image/upload/v1798109998/variants/variant-45-distancetrang1-1-2a75cd55-35bf-42bf-8dfc-292fab1fb916.webp	variants/variant-45-distancetrang1-1-2a75cd55-35bf-42bf-8dfc-292fab1fb916	t	0
60	45	https://res.cloudinary.com/dugn6zstw/image/upload/v1798109999/variants/variant-45-distancetrang3-2-5341e403-9f70-41bc-b312-965a60f7e27d.webp	variants/variant-45-distancetrang3-2-5341e403-9f70-41bc-b312-965a60f7e27d	f	1
67	41	https://res.cloudinary.com/dugn6zstw/image/upload/v1798114098/variants/variant-41-quacentnjeanelevyn3-3-8b480730-a297-4658-ac5b-f1ab46bd3569.webp	variants/variant-41-quacentnjeanelevyn3-3-8b480730-a297-4658-ac5b-f1ab46bd3569	f	2
68	47	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115450/variants/variant-47-resolute1-1-d73e6bd3-e2d5-4121-bfb7-46db82a4de9e.webp	variants/variant-47-resolute1-1-d73e6bd3-e2d5-4121-bfb7-46db82a4de9e	t	0
61	1	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110155/variants/variant-1-distancenau1-1-2ff6d0b6-d236-4b0e-9094-027daf187c68.webp	variants/variant-1-distancenau1-1-2ff6d0b6-d236-4b0e-9094-027daf187c68	t	0
62	1	https://res.cloudinary.com/dugn6zstw/image/upload/v1798110156/variants/variant-1-distancenau4-2-619c3334-eb33-42d7-ba69-9b4570a4054d.webp	variants/variant-1-distancenau4-2-619c3334-eb33-42d7-ba69-9b4570a4054d	f	1
69	47	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115451/variants/variant-47-resolute2-2-7f3263f1-f0df-4795-8734-4f12104e4016.webp	variants/variant-47-resolute2-2-7f3263f1-f0df-4795-8734-4f12104e4016	f	1
70	47	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115452/variants/variant-47-resolute3-3-55e15907-9db6-4e24-aafa-ac6c9443adf6.webp	variants/variant-47-resolute3-3-55e15907-9db6-4e24-aafa-ac6c9443adf6	f	2
73	40	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115715/variants/variant-40-passion3-3-b137466b-32d7-4fab-a029-abecff6a2daa.webp	variants/variant-40-passion3-3-b137466b-32d7-4fab-a029-abecff6a2daa	f	2
74	40	https://res.cloudinary.com/dugn6zstw/image/upload/v1798115716/variants/variant-40-passion4-4-e99e23da-5b2c-4770-9ea3-fbbb47b23481.webp	variants/variant-40-passion4-4-e99e23da-5b2c-4770-9ea3-fbbb47b23481	f	3
75	48	https://res.cloudinary.com/dugn6zstw/image/upload/v1798116731/variants/variant-48-heather1-1-7fb866b5-0de4-4bd8-b346-a5c1847b7efd.webp	variants/variant-48-heather1-1-7fb866b5-0de4-4bd8-b346-a5c1847b7efd	t	0
76	48	https://res.cloudinary.com/dugn6zstw/image/upload/v1798116732/variants/variant-48-heather2-2-4ed8536c-e0b1-4229-9074-f82bece47f14.webp	variants/variant-48-heather2-2-4ed8536c-e0b1-4229-9074-f82bece47f14	f	1
77	48	https://res.cloudinary.com/dugn6zstw/image/upload/v1798116733/variants/variant-48-heather3-3-ae6e18aa-2776-4bb5-9c41-51e1d9affa81.webp	variants/variant-48-heather3-3-ae6e18aa-2776-4bb5-9c41-51e1d9affa81	f	2
78	49	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117133/variants/variant-49-softmark1-1-97d7c288-15d5-4fa6-8c31-86965c851ec5.webp	variants/variant-49-softmark1-1-97d7c288-15d5-4fa6-8c31-86965c851ec5	t	0
79	49	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117134/variants/variant-49-softmark2-2-f29efb74-9f6d-4506-be6d-71706d6ab666.webp	variants/variant-49-softmark2-2-f29efb74-9f6d-4506-be6d-71706d6ab666	f	1
80	49	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117135/variants/variant-49-softmark3-3-23724cd6-ae87-4d36-ba9f-6888fdddbc9f.webp	variants/variant-49-softmark3-3-23724cd6-ae87-4d36-ba9f-6888fdddbc9f	f	2
81	50	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117474/variants/variant-50-impulse1-1-c9e5ea5e-5648-4d51-bbb2-931c32fbeda9.webp	variants/variant-50-impulse1-1-c9e5ea5e-5648-4d51-bbb2-931c32fbeda9	t	0
82	50	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117475/variants/variant-50-impulse2-2-6d565324-ea6f-48c7-96d1-0d46429ce58d.webp	variants/variant-50-impulse2-2-6d565324-ea6f-48c7-96d1-0d46429ce58d	f	1
83	50	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117476/variants/variant-50-impulse3-3-e0ce2000-f725-4c40-b479-019a2f634187.webp	variants/variant-50-impulse3-3-e0ce2000-f725-4c40-b479-019a2f634187	f	2
84	50	https://res.cloudinary.com/dugn6zstw/image/upload/v1798117477/variants/variant-50-impulse4-4-ed9bdf70-2e1f-4e31-8d74-b9d0f2283d32.webp	variants/variant-50-impulse4-4-ed9bdf70-2e1f-4e31-8d74-b9d0f2283d32	f	3
\.


--
-- Data for Name: variant_size; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.variant_size (variant_size_id, variant_id, size_id, quantity, sku, is_size_available) FROM stdin;
36	36	1	15	\N	t
38	38	1	20	AT-1001-DEN-38	t
39	39	2	8	QJ-1002-NAVY-38	t
44	3	1	15	\N	t
45	3	3	15	\N	t
48	42	1	15	\N	t
49	42	3	14	\N	t
50	37	1	5	\N	t
51	37	3	12	\N	t
54	44	1	15	\N	t
55	44	3	12	\N	t
56	2	2	8	\N	t
57	2	4	10	\N	t
58	45	2	10	\N	t
59	45	4	10	\N	t
61	1	1	5	\N	t
62	1	3	10	\N	t
65	41	2	7	\N	t
66	41	4	11	\N	t
69	46	1	10	\N	t
70	46	3	10	\N	t
73	40	3	5	\N	t
74	48	2	10	\N	t
75	48	4	10	\N	t
77	49	4	10	\N	t
79	50	3	10	\N	t
72	40	1	18	\N	t
78	50	1	9	\N	t
71	47	2	10	\N	t
76	49	2	9	\N	t
\.


--
-- Data for Name: weekly_product_digest; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.weekly_product_digest (week_key, period_start, period_end, product_count, recipient_count, sent_at) FROM stdin;
2026-12-11	2026-12-04 15:02:00	2026-12-11 15:02:00	5	1	2026-12-11 15:02:00.386
\.


--
-- Data for Name: wishlist; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.wishlist (wishlist_id, user_id, product_id, variant_id, added_at) FROM stdin;
1	1	10	41	2026-12-18 09:50:32.02
\.


--
-- Name: address_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.address_id_seq', 2, true);


--
-- Name: ai_content_gen_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.ai_content_gen_id_seq', 3, true);


--
-- Name: blog_article_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.blog_article_id_seq', 2, true);


--
-- Name: blog_category_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.blog_category_id_seq', 1, false);


--
-- Name: blog_product_ref_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.blog_product_ref_id_seq', 16, true);


--
-- Name: blog_seo_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.blog_seo_id_seq', 4, true);


--
-- Name: blog_tag_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.blog_tag_id_seq', 1, false);


--
-- Name: brand_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.brand_id_seq', 2, true);


--
-- Name: cancel_request_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.cancel_request_id_seq', 1, true);


--
-- Name: cart_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.cart_id_seq', 4, true);


--
-- Name: cart_item_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.cart_item_id_seq', 26, true);


--
-- Name: category_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.category_id_seq', 4, true);


--
-- Name: chat_message_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chat_message_id_seq', 9, true);


--
-- Name: chat_session_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chat_session_id_seq', 8, true);


--
-- Name: color_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.color_id_seq', 7, true);


--
-- Name: coupon_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.coupon_id_seq', 5, true);


--
-- Name: featured_article_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.featured_article_id_seq', 1, false);


--
-- Name: order_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.order_id_seq', 19, true);


--
-- Name: order_item_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.order_item_id_seq', 19, true);


--
-- Name: order_payment_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.order_payment_history_id_seq', 11, true);


--
-- Name: order_status_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.order_status_history_id_seq', 72, true);


--
-- Name: otp_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.otp_id_seq', 10, true);


--
-- Name: product_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.product_id_seq', 14, true);


--
-- Name: product_image_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.product_image_id_seq', 61, true);


--
-- Name: product_question_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.product_question_id_seq', 2, true);


--
-- Name: product_set_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.product_set_id_seq', 2, true);


--
-- Name: product_set_image_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.product_set_image_id_seq', 25, true);


--
-- Name: product_set_item_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.product_set_item_id_seq', 20, true);


--
-- Name: product_view_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.product_view_id_seq', 112, true);


--
-- Name: review_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.review_id_seq', 6, true);


--
-- Name: review_image_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.review_image_id_seq', 1, true);


--
-- Name: review_like_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.review_like_id_seq', 2, true);


--
-- Name: session_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.session_id_seq', 99, true);


--
-- Name: size_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.size_id_seq', 4, true);


--
-- Name: trending_keyword_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.trending_keyword_id_seq', 1, false);


--
-- Name: user_coupon_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.user_coupon_id_seq', 7, true);


--
-- Name: user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.user_id_seq', 5, true);


--
-- Name: variant_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.variant_id_seq', 50, true);


--
-- Name: variant_image_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.variant_image_id_seq', 84, true);


--
-- Name: variant_size_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.variant_size_id_seq', 79, true);


--
-- Name: wishlist_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.wishlist_id_seq', 1, true);


--
-- Name: address address_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.address
    ADD CONSTRAINT address_pkey PRIMARY KEY (address_id);


--
-- Name: ai_content_generation_history ai_content_generation_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_content_generation_history
    ADD CONSTRAINT ai_content_generation_history_pkey PRIMARY KEY (ai_content_gen_id);


--
-- Name: blog_article blog_article_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_article
    ADD CONSTRAINT blog_article_pkey PRIMARY KEY (blog_article_id);


--
-- Name: blog_article_tag blog_article_tag_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_article_tag
    ADD CONSTRAINT blog_article_tag_pkey PRIMARY KEY (blog_article_id, blog_tag_id);


--
-- Name: blog_category blog_category_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_category
    ADD CONSTRAINT blog_category_pkey PRIMARY KEY (blog_category_id);


--
-- Name: blog_product_reference blog_product_reference_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_product_reference
    ADD CONSTRAINT blog_product_reference_pkey PRIMARY KEY (blog_product_ref_id);


--
-- Name: blog_seo blog_seo_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_seo
    ADD CONSTRAINT blog_seo_pkey PRIMARY KEY (blog_seo_id);


--
-- Name: blog_tag blog_tag_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_tag
    ADD CONSTRAINT blog_tag_pkey PRIMARY KEY (blog_tag_id);


--
-- Name: brand brand_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.brand
    ADD CONSTRAINT brand_pkey PRIMARY KEY (brand_id);


--
-- Name: cancel_request cancel_request_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cancel_request
    ADD CONSTRAINT cancel_request_pkey PRIMARY KEY (cancel_request_id);


--
-- Name: cart_item cart_item_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cart_item
    ADD CONSTRAINT cart_item_pkey PRIMARY KEY (cart_item_id);


--
-- Name: cart cart_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cart
    ADD CONSTRAINT cart_pkey PRIMARY KEY (cart_id);


--
-- Name: category category_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.category
    ADD CONSTRAINT category_pkey PRIMARY KEY (category_id);


--
-- Name: chat_message chat_message_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_message
    ADD CONSTRAINT chat_message_pkey PRIMARY KEY (chat_message_id);


--
-- Name: chat_session chat_session_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_session
    ADD CONSTRAINT chat_session_pkey PRIMARY KEY (chat_session_id);


--
-- Name: color color_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.color
    ADD CONSTRAINT color_pkey PRIMARY KEY (color_id);


--
-- Name: coupon coupon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coupon
    ADD CONSTRAINT coupon_pkey PRIMARY KEY (coupon_id);


--
-- Name: featured_article featured_article_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.featured_article
    ADD CONSTRAINT featured_article_pkey PRIMARY KEY (featured_article_id);


--
-- Name: homepage_setting homepage_setting_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.homepage_setting
    ADD CONSTRAINT homepage_setting_pkey PRIMARY KEY (homepage_setting_id);


--
-- Name: order_item order_item_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT order_item_pkey PRIMARY KEY (order_item_id);


--
-- Name: order_payment_history order_payment_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_payment_history
    ADD CONSTRAINT order_payment_history_pkey PRIMARY KEY (order_payment_history_id);


--
-- Name: order order_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."order"
    ADD CONSTRAINT order_pkey PRIMARY KEY (order_id);


--
-- Name: order_status_history order_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_status_history
    ADD CONSTRAINT order_status_history_pkey PRIMARY KEY (order_status_history_id);


--
-- Name: otp otp_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.otp
    ADD CONSTRAINT otp_pkey PRIMARY KEY (otp_id);


--
-- Name: payment_transaction payment_transaction_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_transaction
    ADD CONSTRAINT payment_transaction_pkey PRIMARY KEY (payment_transaction_id);


--
-- Name: product_image product_image_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_image
    ADD CONSTRAINT product_image_pkey PRIMARY KEY (product_image_id);


--
-- Name: product product_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product
    ADD CONSTRAINT product_pkey PRIMARY KEY (product_id);


--
-- Name: product_question product_question_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_question
    ADD CONSTRAINT product_question_pkey PRIMARY KEY (product_question_id);


--
-- Name: product_set_image product_set_image_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_set_image
    ADD CONSTRAINT product_set_image_pkey PRIMARY KEY (product_set_image_id);


--
-- Name: product_set_item product_set_item_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_set_item
    ADD CONSTRAINT product_set_item_pkey PRIMARY KEY (product_set_item_id);


--
-- Name: product_set product_set_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_set
    ADD CONSTRAINT product_set_pkey PRIMARY KEY (product_set_id);


--
-- Name: product_view product_view_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_view
    ADD CONSTRAINT product_view_pkey PRIMARY KEY (product_view_id);


--
-- Name: review_image review_image_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.review_image
    ADD CONSTRAINT review_image_pkey PRIMARY KEY (review_image_id);


--
-- Name: review_like review_like_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.review_like
    ADD CONSTRAINT review_like_pkey PRIMARY KEY (review_like_id);


--
-- Name: review review_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT review_pkey PRIMARY KEY (review_id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (id);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (session_id);


--
-- Name: size size_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.size
    ADD CONSTRAINT size_pkey PRIMARY KEY (size_id);


--
-- Name: trending_keyword trending_keyword_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.trending_keyword
    ADD CONSTRAINT trending_keyword_pkey PRIMARY KEY (trending_keyword_id);


--
-- Name: user_coupon user_coupon_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_coupon
    ADD CONSTRAINT user_coupon_pkey PRIMARY KEY (user_coupon_id);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (user_id);


--
-- Name: variant_image variant_image_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.variant_image
    ADD CONSTRAINT variant_image_pkey PRIMARY KEY (variant_image_id);


--
-- Name: variant variant_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.variant
    ADD CONSTRAINT variant_pkey PRIMARY KEY (variant_id);


--
-- Name: variant_size variant_size_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.variant_size
    ADD CONSTRAINT variant_size_pkey PRIMARY KEY (variant_size_id);


--
-- Name: weekly_product_digest weekly_product_digest_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.weekly_product_digest
    ADD CONSTRAINT weekly_product_digest_pkey PRIMARY KEY (week_key);


--
-- Name: wishlist wishlist_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wishlist
    ADD CONSTRAINT wishlist_pkey PRIMARY KEY (wishlist_id);


--
-- Name: address_user_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX address_user_id_idx ON public.address USING btree (user_id);


--
-- Name: ai_content_generation_history_admin_user_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ai_content_generation_history_admin_user_id_idx ON public.ai_content_generation_history USING btree (admin_user_id);


--
-- Name: ai_content_generation_history_blog_article_id_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ai_content_generation_history_blog_article_id_created_at_idx ON public.ai_content_generation_history USING btree (blog_article_id, created_at);


--
-- Name: blog_article_blog_category_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX blog_article_blog_category_id_idx ON public.blog_article USING btree (blog_category_id);


--
-- Name: blog_article_generated_by_ai_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX blog_article_generated_by_ai_idx ON public.blog_article USING btree (generated_by_ai);


--
-- Name: blog_article_slug_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX blog_article_slug_key ON public.blog_article USING btree (slug);


--
-- Name: blog_article_status_published_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX blog_article_status_published_at_idx ON public.blog_article USING btree (status, published_at);


--
-- Name: blog_category_is_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX blog_category_is_active_idx ON public.blog_category USING btree (is_active);


--
-- Name: blog_category_slug_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX blog_category_slug_key ON public.blog_category USING btree (slug);


--
-- Name: blog_product_reference_blog_article_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX blog_product_reference_blog_article_id_idx ON public.blog_product_reference USING btree (blog_article_id);


--
-- Name: blog_product_reference_blog_article_id_product_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX blog_product_reference_blog_article_id_product_id_key ON public.blog_product_reference USING btree (blog_article_id, product_id);


--
-- Name: blog_product_reference_product_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX blog_product_reference_product_id_idx ON public.blog_product_reference USING btree (product_id);


--
-- Name: blog_seo_blog_article_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX blog_seo_blog_article_id_key ON public.blog_seo USING btree (blog_article_id);


--
-- Name: blog_tag_slug_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX blog_tag_slug_key ON public.blog_tag USING btree (slug);


--
-- Name: brand_deleted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX brand_deleted_at_idx ON public.brand USING btree (deleted_at);


--
-- Name: brand_is_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX brand_is_active_idx ON public.brand USING btree (is_active);


--
-- Name: brand_slug_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX brand_slug_key ON public.brand USING btree (slug);


--
-- Name: cancel_request_order_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX cancel_request_order_id_key ON public.cancel_request USING btree (order_id);


--
-- Name: cancel_request_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX cancel_request_status_idx ON public.cancel_request USING btree (status);


--
-- Name: cancel_request_user_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX cancel_request_user_id_idx ON public.cancel_request USING btree (user_id);


--
-- Name: cart_item_cart_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX cart_item_cart_id_idx ON public.cart_item USING btree (cart_id);


--
-- Name: cart_item_cart_id_variant_id_size_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX cart_item_cart_id_variant_id_size_id_key ON public.cart_item USING btree (cart_id, variant_id, size_id);


--
-- Name: cart_user_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX cart_user_id_key ON public.cart USING btree (user_id);


--
-- Name: category_deleted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX category_deleted_at_idx ON public.category USING btree (deleted_at);


--
-- Name: category_is_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX category_is_active_idx ON public.category USING btree (is_active);


--
-- Name: category_slug_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX category_slug_key ON public.category USING btree (slug);


--
-- Name: category_type_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX category_type_idx ON public.category USING btree (type);


--
-- Name: chat_message_chat_session_id_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX chat_message_chat_session_id_created_at_idx ON public.chat_message USING btree (chat_session_id, created_at);


--
-- Name: chat_session_guest_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX chat_session_guest_id_idx ON public.chat_session USING btree (guest_id);


--
-- Name: chat_session_user_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX chat_session_user_id_idx ON public.chat_session USING btree (user_id);


--
-- Name: color_deleted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX color_deleted_at_idx ON public.color USING btree (deleted_at);


--
-- Name: coupon_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX coupon_code_key ON public.coupon USING btree (code);


--
-- Name: coupon_is_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX coupon_is_public_idx ON public.coupon USING btree (is_public);


--
-- Name: coupon_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX coupon_status_idx ON public.coupon USING btree (status);


--
-- Name: featured_article_blog_article_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX featured_article_blog_article_id_key ON public.featured_article USING btree (blog_article_id);


--
-- Name: featured_article_sort_order_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX featured_article_sort_order_idx ON public.featured_article USING btree (sort_order);


--
-- Name: order_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX order_code_key ON public."order" USING btree (code);


--
-- Name: order_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX order_created_at_idx ON public."order" USING btree (created_at);


--
-- Name: order_item_order_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX order_item_order_id_idx ON public.order_item USING btree (order_id);


--
-- Name: order_item_variant_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX order_item_variant_id_idx ON public.order_item USING btree (variant_id);


--
-- Name: order_payment_history_order_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX order_payment_history_order_id_idx ON public.order_payment_history USING btree (order_id);


--
-- Name: order_payment_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX order_payment_status_idx ON public."order" USING btree (payment_status);


--
-- Name: order_shipper_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX order_shipper_id_idx ON public."order" USING btree (shipper_id);


--
-- Name: order_shipping_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX order_shipping_status_idx ON public."order" USING btree (shipping_status);


--
-- Name: order_status_history_order_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX order_status_history_order_id_idx ON public.order_status_history USING btree (order_id);


--
-- Name: order_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX order_status_idx ON public."order" USING btree (status);


--
-- Name: order_user_id_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX order_user_id_created_at_idx ON public."order" USING btree (user_id, created_at);


--
-- Name: otp_email_type_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX otp_email_type_idx ON public.otp USING btree (email, type);


--
-- Name: payment_transaction_gateway_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX payment_transaction_gateway_status_idx ON public.payment_transaction USING btree (gateway, status);


--
-- Name: payment_transaction_gateway_txn_ref_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX payment_transaction_gateway_txn_ref_key ON public.payment_transaction USING btree (gateway_txn_ref);


--
-- Name: payment_transaction_order_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX payment_transaction_order_id_idx ON public.payment_transaction USING btree (order_id);


--
-- Name: product_brand_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_brand_id_idx ON public.product USING btree (brand_id);


--
-- Name: product_category_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_category_id_idx ON public.product USING btree (category_id);


--
-- Name: product_deleted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_deleted_at_idx ON public.product USING btree (deleted_at);


--
-- Name: product_fts_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_fts_idx ON public.product USING gin (to_tsvector('simple'::regconfig, ((COALESCE(name, ''::text) || ' '::text) || COALESCE(description, ''::text)))) WHERE ((deleted_at IS NULL) AND (is_active = true));


--
-- Name: product_image_product_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_image_product_id_idx ON public.product_image USING btree (product_id);


--
-- Name: product_is_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_is_active_idx ON public.product USING btree (is_active);


--
-- Name: product_product_code_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_product_code_idx ON public.product USING btree (product_code);


--
-- Name: product_product_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX product_product_code_key ON public.product USING btree (product_code);


--
-- Name: product_question_product_id_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_question_product_id_status_idx ON public.product_question USING btree (product_id, status);


--
-- Name: product_question_status_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_question_status_created_at_idx ON public.product_question USING btree (status, created_at DESC);


--
-- Name: product_question_user_product_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_question_user_product_idx ON public.product_question USING btree (user_id, product_id);


--
-- Name: product_rating_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_rating_idx ON public.product USING btree (rating);


--
-- Name: product_set_deleted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_set_deleted_at_idx ON public.product_set USING btree (deleted_at);


--
-- Name: product_set_display_order_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_set_display_order_idx ON public.product_set USING btree (display_order);


--
-- Name: product_set_image_product_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_set_image_product_id_idx ON public.product_set_image USING btree (product_id);


--
-- Name: product_set_image_product_ref_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX product_set_image_product_ref_key ON public.product_set_image USING btree (product_set_id, product_image_id) WHERE (product_image_id IS NOT NULL);


--
-- Name: product_set_image_set_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_set_image_set_id_idx ON public.product_set_image USING btree (product_set_id);


--
-- Name: product_set_image_upload_public_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX product_set_image_upload_public_id_key ON public.product_set_image USING btree (public_id) WHERE ((source_type = 'upload'::text) AND (public_id IS NOT NULL));


--
-- Name: product_set_image_variant_ref_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX product_set_image_variant_ref_key ON public.product_set_image USING btree (product_set_id, variant_image_id) WHERE (variant_image_id IS NOT NULL);


--
-- Name: product_set_image_visible_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_set_image_visible_idx ON public.product_set_image USING btree (product_set_id, is_visible);


--
-- Name: product_set_is_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_set_is_active_idx ON public.product_set USING btree (is_active);


--
-- Name: product_set_item_product_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_set_item_product_id_idx ON public.product_set_item USING btree (product_id);


--
-- Name: product_set_item_product_set_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_set_item_product_set_id_idx ON public.product_set_item USING btree (product_set_id);


--
-- Name: product_set_item_set_product_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX product_set_item_set_product_key ON public.product_set_item USING btree (product_set_id, product_id);


--
-- Name: product_set_sale_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_set_sale_status_idx ON public.product_set USING btree (sale_status);


--
-- Name: product_set_slug_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX product_set_slug_key ON public.product_set USING btree (slug);


--
-- Name: product_slug_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX product_slug_key ON public.product USING btree (slug);


--
-- Name: product_view_user_id_product_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX product_view_user_id_product_id_key ON public.product_view USING btree (user_id, product_id);


--
-- Name: product_view_user_id_viewed_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_view_user_id_viewed_at_idx ON public.product_view USING btree (user_id, viewed_at DESC);


--
-- Name: review_image_review_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX review_image_review_id_idx ON public.review_image USING btree (review_id);


--
-- Name: review_like_review_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX review_like_review_id_idx ON public.review_like USING btree (review_id);


--
-- Name: review_like_review_id_user_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX review_like_review_id_user_id_key ON public.review_like USING btree (review_id, user_id);


--
-- Name: review_like_user_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX review_like_user_id_idx ON public.review_like USING btree (user_id);


--
-- Name: review_order_item_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX review_order_item_id_key ON public.review USING btree (order_item_id);


--
-- Name: review_product_id_deleted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX review_product_id_deleted_at_idx ON public.review USING btree (product_id, deleted_at);


--
-- Name: review_rating_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX review_rating_idx ON public.review USING btree (rating);


--
-- Name: review_user_id_deleted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX review_user_id_deleted_at_idx ON public.review USING btree (user_id, deleted_at);


--
-- Name: session_refresh_token_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX session_refresh_token_key ON public.session USING btree (refresh_token);


--
-- Name: session_user_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX session_user_id_idx ON public.session USING btree (user_id);


--
-- Name: size_deleted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX size_deleted_at_idx ON public.size USING btree (deleted_at);


--
-- Name: size_type_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX size_type_idx ON public.size USING btree (type);


--
-- Name: size_type_value_active_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX size_type_value_active_key ON public.size USING btree (type, lower(value)) WHERE (deleted_at IS NULL);


--
-- Name: trending_keyword_is_active_search_count_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX trending_keyword_is_active_search_count_idx ON public.trending_keyword USING btree (is_active, search_count);


--
-- Name: trending_keyword_keyword_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX trending_keyword_keyword_key ON public.trending_keyword USING btree (keyword);


--
-- Name: user_coupon_user_id_coupon_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX user_coupon_user_id_coupon_id_key ON public.user_coupon USING btree (user_id, coupon_id);


--
-- Name: user_coupon_user_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX user_coupon_user_id_idx ON public.user_coupon USING btree (user_id);


--
-- Name: user_email_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX user_email_key ON public."user" USING btree (email);


--
-- Name: user_is_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX user_is_active_idx ON public."user" USING btree (is_active);


--
-- Name: user_notify_new_products_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX user_notify_new_products_idx ON public."user" USING btree (user_id) WHERE ((notify_new_products = true) AND (is_active = true) AND (is_verified = true));


--
-- Name: user_role_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX user_role_idx ON public."user" USING btree (role);


--
-- Name: user_user_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX user_user_code_key ON public."user" USING btree (user_code);


--
-- Name: variant_color_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX variant_color_id_idx ON public.variant USING btree (color_id);


--
-- Name: variant_deleted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX variant_deleted_at_idx ON public.variant USING btree (deleted_at);


--
-- Name: variant_image_variant_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX variant_image_variant_id_idx ON public.variant_image USING btree (variant_id);


--
-- Name: variant_is_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX variant_is_active_idx ON public.variant USING btree (is_active);


--
-- Name: variant_product_id_deleted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX variant_product_id_deleted_at_idx ON public.variant USING btree (product_id, deleted_at);


--
-- Name: variant_size_size_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX variant_size_size_id_idx ON public.variant_size USING btree (size_id);


--
-- Name: variant_size_variant_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX variant_size_variant_id_idx ON public.variant_size USING btree (variant_id);


--
-- Name: variant_size_variant_id_size_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX variant_size_variant_id_size_id_key ON public.variant_size USING btree (variant_id, size_id);


--
-- Name: wishlist_user_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX wishlist_user_id_idx ON public.wishlist USING btree (user_id);


--
-- Name: wishlist_user_id_product_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX wishlist_user_id_product_id_key ON public.wishlist USING btree (user_id, product_id);


--
-- Name: address address_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.address
    ADD CONSTRAINT address_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ai_content_generation_history ai_content_generation_history_blog_article_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_content_generation_history
    ADD CONSTRAINT ai_content_generation_history_blog_article_id_fkey FOREIGN KEY (blog_article_id) REFERENCES public.blog_article(blog_article_id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: blog_article blog_article_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_article
    ADD CONSTRAINT blog_article_author_id_fkey FOREIGN KEY (author_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: blog_article blog_article_blog_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_article
    ADD CONSTRAINT blog_article_blog_category_id_fkey FOREIGN KEY (blog_category_id) REFERENCES public.blog_category(blog_category_id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: blog_article_tag blog_article_tag_blog_article_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_article_tag
    ADD CONSTRAINT blog_article_tag_blog_article_id_fkey FOREIGN KEY (blog_article_id) REFERENCES public.blog_article(blog_article_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: blog_article_tag blog_article_tag_blog_tag_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_article_tag
    ADD CONSTRAINT blog_article_tag_blog_tag_id_fkey FOREIGN KEY (blog_tag_id) REFERENCES public.blog_tag(blog_tag_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: blog_product_reference blog_product_reference_blog_article_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_product_reference
    ADD CONSTRAINT blog_product_reference_blog_article_id_fkey FOREIGN KEY (blog_article_id) REFERENCES public.blog_article(blog_article_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: blog_product_reference blog_product_reference_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_product_reference
    ADD CONSTRAINT blog_product_reference_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.product(product_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: blog_seo blog_seo_blog_article_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blog_seo
    ADD CONSTRAINT blog_seo_blog_article_id_fkey FOREIGN KEY (blog_article_id) REFERENCES public.blog_article(blog_article_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: cancel_request cancel_request_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cancel_request
    ADD CONSTRAINT cancel_request_order_id_fkey FOREIGN KEY (order_id) REFERENCES public."order"(order_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: cancel_request cancel_request_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cancel_request
    ADD CONSTRAINT cancel_request_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: cart_item cart_item_cart_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cart_item
    ADD CONSTRAINT cart_item_cart_id_fkey FOREIGN KEY (cart_id) REFERENCES public.cart(cart_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: cart_item cart_item_size_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cart_item
    ADD CONSTRAINT cart_item_size_id_fkey FOREIGN KEY (size_id) REFERENCES public.size(size_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: cart_item cart_item_variant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cart_item
    ADD CONSTRAINT cart_item_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES public.variant(variant_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: cart cart_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cart
    ADD CONSTRAINT cart_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chat_message chat_message_chat_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_message
    ADD CONSTRAINT chat_message_chat_session_id_fkey FOREIGN KEY (chat_session_id) REFERENCES public.chat_session(chat_session_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chat_session chat_session_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_session
    ADD CONSTRAINT chat_session_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: featured_article featured_article_blog_article_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.featured_article
    ADD CONSTRAINT featured_article_blog_article_id_fkey FOREIGN KEY (blog_article_id) REFERENCES public.blog_article(blog_article_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: order_item order_item_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT order_item_order_id_fkey FOREIGN KEY (order_id) REFERENCES public."order"(order_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: order_item order_item_size_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT order_item_size_id_fkey FOREIGN KEY (size_id) REFERENCES public.size(size_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: order_item order_item_variant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT order_item_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES public.variant(variant_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: order_payment_history order_payment_history_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_payment_history
    ADD CONSTRAINT order_payment_history_order_id_fkey FOREIGN KEY (order_id) REFERENCES public."order"(order_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: order order_shipper_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."order"
    ADD CONSTRAINT order_shipper_id_fkey FOREIGN KEY (shipper_id) REFERENCES public."user"(user_id) ON DELETE SET NULL;


--
-- Name: order_status_history order_status_history_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_status_history
    ADD CONSTRAINT order_status_history_order_id_fkey FOREIGN KEY (order_id) REFERENCES public."order"(order_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: order order_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."order"
    ADD CONSTRAINT order_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: payment_transaction payment_transaction_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_transaction
    ADD CONSTRAINT payment_transaction_order_id_fkey FOREIGN KEY (order_id) REFERENCES public."order"(order_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product product_brand_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product
    ADD CONSTRAINT product_brand_id_fkey FOREIGN KEY (brand_id) REFERENCES public.brand(brand_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: product product_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product
    ADD CONSTRAINT product_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.category(category_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: product_image product_image_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_image
    ADD CONSTRAINT product_image_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.product(product_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_question product_question_answered_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_question
    ADD CONSTRAINT product_question_answered_by_fkey FOREIGN KEY (answered_by) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: product_question product_question_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_question
    ADD CONSTRAINT product_question_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.product(product_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_question product_question_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_question
    ADD CONSTRAINT product_question_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_set_image product_set_image_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_set_image
    ADD CONSTRAINT product_set_image_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.product(product_id) ON DELETE CASCADE;


--
-- Name: product_set_image product_set_image_product_image_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_set_image
    ADD CONSTRAINT product_set_image_product_image_id_fkey FOREIGN KEY (product_image_id) REFERENCES public.product_image(product_image_id) ON DELETE CASCADE;


--
-- Name: product_set_image product_set_image_product_set_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_set_image
    ADD CONSTRAINT product_set_image_product_set_id_fkey FOREIGN KEY (product_set_id) REFERENCES public.product_set(product_set_id) ON DELETE CASCADE;


--
-- Name: product_set_image product_set_image_variant_image_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_set_image
    ADD CONSTRAINT product_set_image_variant_image_id_fkey FOREIGN KEY (variant_image_id) REFERENCES public.variant_image(variant_image_id) ON DELETE CASCADE;


--
-- Name: product_set_item product_set_item_default_variant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_set_item
    ADD CONSTRAINT product_set_item_default_variant_id_fkey FOREIGN KEY (default_variant_id) REFERENCES public.variant(variant_id) ON DELETE SET NULL;


--
-- Name: product_set_item product_set_item_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_set_item
    ADD CONSTRAINT product_set_item_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.product(product_id) ON DELETE CASCADE;


--
-- Name: product_set_item product_set_item_product_set_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_set_item
    ADD CONSTRAINT product_set_item_product_set_id_fkey FOREIGN KEY (product_set_id) REFERENCES public.product_set(product_set_id) ON DELETE CASCADE;


--
-- Name: product_view product_view_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_view
    ADD CONSTRAINT product_view_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.product(product_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_view product_view_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_view
    ADD CONSTRAINT product_view_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: review_image review_image_review_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.review_image
    ADD CONSTRAINT review_image_review_id_fkey FOREIGN KEY (review_id) REFERENCES public.review(review_id) ON DELETE CASCADE;


--
-- Name: review_like review_like_review_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.review_like
    ADD CONSTRAINT review_like_review_id_fkey FOREIGN KEY (review_id) REFERENCES public.review(review_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: review_like review_like_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.review_like
    ADD CONSTRAINT review_like_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: review review_order_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT review_order_item_id_fkey FOREIGN KEY (order_item_id) REFERENCES public.order_item(order_item_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: review review_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT review_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.product(product_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: review review_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT review_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: session session_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_coupon user_coupon_coupon_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_coupon
    ADD CONSTRAINT user_coupon_coupon_id_fkey FOREIGN KEY (coupon_id) REFERENCES public.coupon(coupon_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: user_coupon user_coupon_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_coupon
    ADD CONSTRAINT user_coupon_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: variant variant_color_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.variant
    ADD CONSTRAINT variant_color_id_fkey FOREIGN KEY (color_id) REFERENCES public.color(color_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: variant_image variant_image_variant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.variant_image
    ADD CONSTRAINT variant_image_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES public.variant(variant_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: variant variant_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.variant
    ADD CONSTRAINT variant_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.product(product_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: variant_size variant_size_size_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.variant_size
    ADD CONSTRAINT variant_size_size_id_fkey FOREIGN KEY (size_id) REFERENCES public.size(size_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: variant_size variant_size_variant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.variant_size
    ADD CONSTRAINT variant_size_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES public.variant(variant_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: wishlist wishlist_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wishlist
    ADD CONSTRAINT wishlist_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.product(product_id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: wishlist wishlist_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wishlist
    ADD CONSTRAINT wishlist_user_id_fkey FOREIGN KEY (user_id) REFERENCES public."user"(user_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: wishlist wishlist_variant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wishlist
    ADD CONSTRAINT wishlist_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES public.variant(variant_id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict QYPwlgWEbY2fsE6aLmi1WEn546mMPpSLnDxDsRETflhTMly8teIBkpoi9SgfvbH

