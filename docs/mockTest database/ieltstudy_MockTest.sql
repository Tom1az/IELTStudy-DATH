--
-- PostgreSQL database dump
--

\restrict bz5Nz5P76zNeDRrrdgofDexK1LYzMXzxtapbxjytK2XXUwAHLjdU1QqvmvJQsAd

-- Dumped from database version 17.12 (Debian 17.12-0+deb13u1)
-- Dumped by pg_dump version 17.12 (Debian 17.12-0+deb13u1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: prisma_contract; Type: SCHEMA; Schema: -; Owner: minhtam
--

CREATE SCHEMA prisma_contract;


ALTER SCHEMA prisma_contract OWNER TO minhtam;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: contract; Type: TABLE; Schema: prisma_contract; Owner: minhtam
--

CREATE TABLE prisma_contract.contract (
    core_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    contract_json jsonb NOT NULL
);


ALTER TABLE prisma_contract.contract OWNER TO minhtam;

--
-- Name: ledger; Type: TABLE; Schema: prisma_contract; Owner: minhtam
--

CREATE TABLE prisma_contract.ledger (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    space text NOT NULL,
    migration_name text NOT NULL,
    migration_hash text NOT NULL,
    origin_core_hash text,
    origin_profile_hash text,
    destination_core_hash text NOT NULL,
    destination_profile_hash text,
    operations jsonb NOT NULL
);


ALTER TABLE prisma_contract.ledger OWNER TO minhtam;

--
-- Name: ledger_id_seq; Type: SEQUENCE; Schema: prisma_contract; Owner: minhtam
--

CREATE SEQUENCE prisma_contract.ledger_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE prisma_contract.ledger_id_seq OWNER TO minhtam;

--
-- Name: ledger_id_seq; Type: SEQUENCE OWNED BY; Schema: prisma_contract; Owner: minhtam
--

ALTER SEQUENCE prisma_contract.ledger_id_seq OWNED BY prisma_contract.ledger.id;


--
-- Name: marker; Type: TABLE; Schema: prisma_contract; Owner: minhtam
--

CREATE TABLE prisma_contract.marker (
    space text DEFAULT 'app'::text NOT NULL,
    core_hash text NOT NULL,
    profile_hash text NOT NULL,
    contract_json jsonb,
    canonical_version integer,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    app_tag text,
    meta jsonb DEFAULT '{}'::jsonb NOT NULL,
    invariants text[] DEFAULT '{}'::text[] NOT NULL
);


ALTER TABLE prisma_contract.marker OWNER TO minhtam;

--
-- Name: courses; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.courses (
    course_id integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    description text,
    instructor_id integer NOT NULL,
    review_feedback text,
    reviewed_at timestamp with time zone,
    reviewed_by_id integer,
    status text DEFAULT 'draft'::text NOT NULL,
    submitted_at timestamp with time zone,
    target_level text NOT NULL,
    title character varying(255) NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT courses_rejection_has_feedback_2718b32d CHECK (((status <> 'rejected'::text) OR (review_feedback IS NOT NULL))),
    CONSTRAINT courses_status_check_f2707368 CHECK ((status = ANY (ARRAY['draft'::text, 'pending_review'::text, 'approved'::text, 'rejected'::text, 'archived'::text]))),
    CONSTRAINT courses_target_level_check_0bfcbf74 CHECK ((target_level = ANY (ARRAY['beginner'::text, 'intermediate'::text, 'advanced'::text])))
);


ALTER TABLE public.courses OWNER TO minhtam;

--
-- Name: courses_course_id_seq; Type: SEQUENCE; Schema: public; Owner: minhtam
--

CREATE SEQUENCE public.courses_course_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.courses_course_id_seq OWNER TO minhtam;

--
-- Name: courses_course_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: minhtam
--

ALTER SEQUENCE public.courses_course_id_seq OWNED BY public.courses.course_id;


--
-- Name: enrollments; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.enrollments (
    completed_at timestamp with time zone,
    course_id integer NOT NULL,
    enrolled_at timestamp with time zone NOT NULL,
    user_id integer NOT NULL
);


ALTER TABLE public.enrollments OWNER TO minhtam;

--
-- Name: lesson_progress; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.lesson_progress (
    completed_at timestamp with time zone,
    lesson_id integer NOT NULL,
    started_at timestamp with time zone NOT NULL,
    status text DEFAULT 'in_progress'::text NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    user_id integer NOT NULL,
    CONSTRAINT lesson_progress_completed_at_f8d33380 CHECK (((status = 'completed'::text) = (completed_at IS NOT NULL))),
    CONSTRAINT lesson_progress_status_check_d625c9f0 CHECK ((status = ANY (ARRAY['in_progress'::text, 'completed'::text])))
);


ALTER TABLE public.lesson_progress OWNER TO minhtam;

--
-- Name: lesson_skills; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.lesson_skills (
    lesson_id integer NOT NULL,
    skill_id integer NOT NULL,
    weight double precision DEFAULT 1 NOT NULL,
    CONSTRAINT lesson_skills_weight_range_3ac91c16 CHECK (((weight > (0)::double precision) AND (weight <= (1)::double precision)))
);


ALTER TABLE public.lesson_skills OWNER TO minhtam;

--
-- Name: lessons; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.lessons (
    content text,
    course_id integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    kind text DEFAULT 'core'::text NOT NULL,
    lesson_id integer NOT NULL,
    order_index integer NOT NULL,
    title character varying(255) NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT lessons_kind_check_d093d521 CHECK ((kind = ANY (ARRAY['core'::text, 'remedial'::text]))),
    CONSTRAINT lessons_order_index_nonnegative_a6202c44 CHECK ((order_index >= 0))
);


ALTER TABLE public.lessons OWNER TO minhtam;

--
-- Name: lessons_lesson_id_seq; Type: SEQUENCE; Schema: public; Owner: minhtam
--

CREATE SEQUENCE public.lessons_lesson_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lessons_lesson_id_seq OWNER TO minhtam;

--
-- Name: lessons_lesson_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: minhtam
--

ALTER SEQUENCE public.lessons_lesson_id_seq OWNED BY public.lessons.lesson_id;


--
-- Name: passages_media; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.passages_media (
    content text,
    created_at timestamp with time zone NOT NULL,
    created_by_id integer NOT NULL,
    lesson_id integer,
    media_path character varying(1024),
    order_index integer DEFAULT 0 NOT NULL,
    passage_id integer NOT NULL,
    title character varying(255),
    type text NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT passages_media_has_payload_6cee5a49 CHECK ((((type = 'reading_text'::text) AND (content IS NOT NULL)) OR ((type <> 'reading_text'::text) AND (media_path IS NOT NULL)))),
    CONSTRAINT passages_media_type_check_7edc1389 CHECK ((type = ANY (ARRAY['reading_text'::text, 'listening_audio'::text, 'video'::text])))
);


ALTER TABLE public.passages_media OWNER TO minhtam;

--
-- Name: passages_media_passage_id_seq; Type: SEQUENCE; Schema: public; Owner: minhtam
--

CREATE SEQUENCE public.passages_media_passage_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.passages_media_passage_id_seq OWNER TO minhtam;

--
-- Name: passages_media_passage_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: minhtam
--

ALTER SEQUENCE public.passages_media_passage_id_seq OWNED BY public.passages_media.passage_id;


--
-- Name: question_responses; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.question_responses (
    answered_at timestamp with time zone NOT NULL,
    attempt_id integer NOT NULL,
    attempt_order integer NOT NULL,
    is_correct boolean NOT NULL,
    question_id integer NOT NULL,
    response_id integer NOT NULL,
    response_time_seconds double precision,
    user_answer jsonb NOT NULL,
    CONSTRAINT question_responses_order_positive_0c60fab0 CHECK ((attempt_order >= 1)),
    CONSTRAINT question_responses_time_nonnegative_fbecd90a CHECK (((response_time_seconds IS NULL) OR (response_time_seconds >= (0)::double precision)))
);


ALTER TABLE public.question_responses OWNER TO minhtam;

--
-- Name: question_responses_response_id_seq; Type: SEQUENCE; Schema: public; Owner: minhtam
--

CREATE SEQUENCE public.question_responses_response_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.question_responses_response_id_seq OWNER TO minhtam;

--
-- Name: question_responses_response_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: minhtam
--

ALTER SEQUENCE public.question_responses_response_id_seq OWNED BY public.question_responses.response_id;


--
-- Name: question_skills; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.question_skills (
    question_id integer NOT NULL,
    skill_id integer NOT NULL,
    weight double precision NOT NULL,
    CONSTRAINT question_skills_weight_range_3ac91c16 CHECK (((weight > (0)::double precision) AND (weight <= (1)::double precision)))
);


ALTER TABLE public.question_skills OWNER TO minhtam;

--
-- Name: questions; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.questions (
    answer_key jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL,
    created_by_id integer NOT NULL,
    difficulty smallint DEFAULT 3 NOT NULL,
    explanation text,
    options jsonb,
    passage_id integer,
    question_id integer NOT NULL,
    question_text text NOT NULL,
    question_type text NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT questions_difficulty_range_6ed448a4 CHECK (((difficulty >= 1) AND (difficulty <= 5))),
    CONSTRAINT questions_question_type_check_9265baa9 CHECK ((question_type = ANY (ARRAY['multiple_choice'::text, 'true_false_not_given'::text, 'gap_fill'::text, 'matching'::text, 'error_identification'::text])))
);


ALTER TABLE public.questions OWNER TO minhtam;

--
-- Name: questions_question_id_seq; Type: SEQUENCE; Schema: public; Owner: minhtam
--

CREATE SEQUENCE public.questions_question_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.questions_question_id_seq OWNER TO minhtam;

--
-- Name: questions_question_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: minhtam
--

ALTER SEQUENCE public.questions_question_id_seq OWNED BY public.questions.question_id;


--
-- Name: quiz_attempts; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.quiz_attempts (
    attempt_id integer NOT NULL,
    completed_at timestamp with time zone,
    mastery_changes jsonb,
    max_score integer NOT NULL,
    quiz_id integer NOT NULL,
    started_at timestamp with time zone NOT NULL,
    total_score integer,
    user_id integer NOT NULL,
    CONSTRAINT quiz_attempts_score_on_complete_422c0529 CHECK (((completed_at IS NULL) = (total_score IS NULL))),
    CONSTRAINT quiz_attempts_score_range_d229c75f CHECK (((total_score IS NULL) OR ((total_score >= 0) AND (total_score <= max_score)))),
    CONSTRAINT quiz_attempts_time_order_307f78e9 CHECK (((completed_at IS NULL) OR (completed_at >= started_at)))
);


ALTER TABLE public.quiz_attempts OWNER TO minhtam;

--
-- Name: quiz_attempts_attempt_id_seq; Type: SEQUENCE; Schema: public; Owner: minhtam
--

CREATE SEQUENCE public.quiz_attempts_attempt_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quiz_attempts_attempt_id_seq OWNER TO minhtam;

--
-- Name: quiz_attempts_attempt_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: minhtam
--

ALTER SEQUENCE public.quiz_attempts_attempt_id_seq OWNED BY public.quiz_attempts.attempt_id;


--
-- Name: quiz_questions; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.quiz_questions (
    order_index integer NOT NULL,
    question_id integer NOT NULL,
    quiz_id integer NOT NULL
);


ALTER TABLE public.quiz_questions OWNER TO minhtam;

--
-- Name: quizzes; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.quizzes (
    created_at timestamp with time zone NOT NULL,
    created_by_id integer NOT NULL,
    description text,
    kind text NOT NULL,
    lesson_id integer,
    quiz_id integer NOT NULL,
    time_limit_seconds integer,
    title character varying(255) NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT quizzes_kind_check_007bfe91 CHECK ((kind = ANY (ARRAY['diagnostic'::text, 'lesson'::text, 'practice'::text]))),
    CONSTRAINT quizzes_kind_lesson_link_94be95bb CHECK ((((kind <> 'lesson'::text) OR (lesson_id IS NOT NULL)) AND ((kind <> 'diagnostic'::text) OR (lesson_id IS NULL)))),
    CONSTRAINT quizzes_time_limit_positive_f7eae20a CHECK (((time_limit_seconds IS NULL) OR (time_limit_seconds > 0)))
);


ALTER TABLE public.quizzes OWNER TO minhtam;

--
-- Name: quizzes_quiz_id_seq; Type: SEQUENCE; Schema: public; Owner: minhtam
--

CREATE SEQUENCE public.quizzes_quiz_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quizzes_quiz_id_seq OWNER TO minhtam;

--
-- Name: quizzes_quiz_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: minhtam
--

ALTER SEQUENCE public.quizzes_quiz_id_seq OWNED BY public.quizzes.quiz_id;


--
-- Name: recommendations; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.recommendations (
    clicked_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL,
    lesson_id integer,
    mastery_prob double precision NOT NULL,
    quiz_id integer,
    rank smallint NOT NULL,
    rationale text NOT NULL,
    recommendation_id integer NOT NULL,
    score double precision NOT NULL,
    skill_id integer NOT NULL,
    source_attempt_id integer,
    user_id integer NOT NULL,
    CONSTRAINT recommendations_mastery_range_03ef29df CHECK (((mastery_prob >= (0)::double precision) AND (mastery_prob <= (1)::double precision))),
    CONSTRAINT recommendations_one_target_95601bd0 CHECK ((num_nonnulls(lesson_id, quiz_id) = 1)),
    CONSTRAINT recommendations_rank_positive_44134b3b CHECK ((rank >= 1))
);


ALTER TABLE public.recommendations OWNER TO minhtam;

--
-- Name: recommendations_recommendation_id_seq; Type: SEQUENCE; Schema: public; Owner: minhtam
--

CREATE SEQUENCE public.recommendations_recommendation_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.recommendations_recommendation_id_seq OWNER TO minhtam;

--
-- Name: recommendations_recommendation_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: minhtam
--

ALTER SEQUENCE public.recommendations_recommendation_id_seq OWNED BY public.recommendations.recommendation_id;


--
-- Name: skills; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.skills (
    category text NOT NULL,
    created_at timestamp with time zone NOT NULL,
    description text,
    name character varying(255) NOT NULL,
    skill_code character varying(64) NOT NULL,
    skill_id integer NOT NULL,
    CONSTRAINT skills_category_check_4a3c23aa CHECK ((category = ANY (ARRAY['listening'::text, 'reading'::text, 'writing'::text, 'speaking'::text]))),
    CONSTRAINT skills_code_format_41111c46 CHECK (((skill_code)::text ~ '^[A-Z][A-Z0-9_]*$'::text))
);


ALTER TABLE public.skills OWNER TO minhtam;

--
-- Name: skills_skill_id_seq; Type: SEQUENCE; Schema: public; Owner: minhtam
--

CREATE SEQUENCE public.skills_skill_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.skills_skill_id_seq OWNER TO minhtam;

--
-- Name: skills_skill_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: minhtam
--

ALTER SEQUENCE public.skills_skill_id_seq OWNED BY public.skills.skill_id;


--
-- Name: user_skill_mastery; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.user_skill_mastery (
    mastery_prob double precision NOT NULL,
    observations integer DEFAULT 0 NOT NULL,
    skill_id integer NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    user_id integer NOT NULL,
    CONSTRAINT user_skill_mastery_prob_range_03ef29df CHECK (((mastery_prob >= (0)::double precision) AND (mastery_prob <= (1)::double precision)))
);


ALTER TABLE public.user_skill_mastery OWNER TO minhtam;

--
-- Name: users; Type: TABLE; Schema: public; Owner: minhtam
--

CREATE TABLE public.users (
    created_at timestamp with time zone NOT NULL,
    email character varying(255) NOT NULL,
    full_name character varying(255) NOT NULL,
    hashed_pass character varying(255) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    role text DEFAULT 'learner'::text NOT NULL,
    target_band double precision,
    updated_at timestamp with time zone NOT NULL,
    user_id integer NOT NULL,
    CONSTRAINT users_role_check_f28eb4e5 CHECK ((role = ANY (ARRAY['learner'::text, 'instructor'::text, 'admin'::text]))),
    CONSTRAINT users_target_band_half_steps_cbff5ae5 CHECK (((target_band IS NULL) OR (((target_band >= (0)::double precision) AND (target_band <= (9)::double precision)) AND ((target_band * (2)::double precision) = trunc((target_band * (2)::double precision))))))
);


ALTER TABLE public.users OWNER TO minhtam;

--
-- Name: users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: minhtam
--

CREATE SEQUENCE public.users_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_user_id_seq OWNER TO minhtam;

--
-- Name: users_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: minhtam
--

ALTER SEQUENCE public.users_user_id_seq OWNED BY public.users.user_id;


--
-- Name: ledger id; Type: DEFAULT; Schema: prisma_contract; Owner: minhtam
--

ALTER TABLE ONLY prisma_contract.ledger ALTER COLUMN id SET DEFAULT nextval('prisma_contract.ledger_id_seq'::regclass);


--
-- Name: courses course_id; Type: DEFAULT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.courses ALTER COLUMN course_id SET DEFAULT nextval('public.courses_course_id_seq'::regclass);


--
-- Name: lessons lesson_id; Type: DEFAULT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.lessons ALTER COLUMN lesson_id SET DEFAULT nextval('public.lessons_lesson_id_seq'::regclass);


--
-- Name: passages_media passage_id; Type: DEFAULT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.passages_media ALTER COLUMN passage_id SET DEFAULT nextval('public.passages_media_passage_id_seq'::regclass);


--
-- Name: question_responses response_id; Type: DEFAULT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.question_responses ALTER COLUMN response_id SET DEFAULT nextval('public.question_responses_response_id_seq'::regclass);


--
-- Name: questions question_id; Type: DEFAULT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.questions ALTER COLUMN question_id SET DEFAULT nextval('public.questions_question_id_seq'::regclass);


--
-- Name: quiz_attempts attempt_id; Type: DEFAULT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quiz_attempts ALTER COLUMN attempt_id SET DEFAULT nextval('public.quiz_attempts_attempt_id_seq'::regclass);


--
-- Name: quizzes quiz_id; Type: DEFAULT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quizzes ALTER COLUMN quiz_id SET DEFAULT nextval('public.quizzes_quiz_id_seq'::regclass);


--
-- Name: recommendations recommendation_id; Type: DEFAULT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.recommendations ALTER COLUMN recommendation_id SET DEFAULT nextval('public.recommendations_recommendation_id_seq'::regclass);


--
-- Name: skills skill_id; Type: DEFAULT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.skills ALTER COLUMN skill_id SET DEFAULT nextval('public.skills_skill_id_seq'::regclass);


--
-- Name: users user_id; Type: DEFAULT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.users ALTER COLUMN user_id SET DEFAULT nextval('public.users_user_id_seq'::regclass);


--
-- Data for Name: contract; Type: TABLE DATA; Schema: prisma_contract; Owner: minhtam
--

COPY prisma_contract.contract (core_hash, created_at, contract_json) FROM stdin;
4557b4ac18820c6c20ff4814c45b59bc5cf1d731857137911f00db5b4c4c83b1	2026-11-26 16:54:45.486841+07	{"meta": {}, "roots": {"users": {"model": "Users", "namespace": "public"}, "skills": {"model": "Skills", "namespace": "public"}, "courses": {"model": "Courses", "namespace": "public"}, "lessons": {"model": "Lessons", "namespace": "public"}, "quizzes": {"model": "Quizzes", "namespace": "public"}, "questions": {"model": "Questions", "namespace": "public"}, "enrollments": {"model": "Enrollments", "namespace": "public"}, "lesson_skills": {"model": "LessonSkills", "namespace": "public"}, "quiz_attempts": {"model": "QuizAttempts", "namespace": "public"}, "passages_media": {"model": "PassagesMedia", "namespace": "public"}, "quiz_questions": {"model": "QuizQuestions", "namespace": "public"}, "lesson_progress": {"model": "LessonProgress", "namespace": "public"}, "question_skills": {"model": "QuestionSkills", "namespace": "public"}, "recommendations": {"model": "Recommendations", "namespace": "public"}, "question_responses": {"model": "QuestionResponses", "namespace": "public"}, "user_skill_mastery": {"model": "UserSkillMastery", "namespace": "public"}}, "domain": {"namespaces": {"public": {"enum": {"QuizKind": {"codecId": "pg/text@1", "members": [{"name": "diagnostic", "value": "diagnostic"}, {"name": "lesson", "value": "lesson"}, {"name": "practice", "value": "practice"}]}, "UserRole": {"codecId": "pg/text@1", "members": [{"name": "learner", "value": "learner"}, {"name": "instructor", "value": "instructor"}, {"name": "admin", "value": "admin"}]}, "MediaType": {"codecId": "pg/text@1", "members": [{"name": "reading_text", "value": "reading_text"}, {"name": "listening_audio", "value": "listening_audio"}, {"name": "video", "value": "video"}]}, "LessonKind": {"codecId": "pg/text@1", "members": [{"name": "core", "value": "core"}, {"name": "remedial", "value": "remedial"}]}, "CourseLevel": {"codecId": "pg/text@1", "members": [{"name": "beginner", "value": "beginner"}, {"name": "intermediate", "value": "intermediate"}, {"name": "advanced", "value": "advanced"}]}, "CourseStatus": {"codecId": "pg/text@1", "members": [{"name": "draft", "value": "draft"}, {"name": "pending_review", "value": "pending_review"}, {"name": "approved", "value": "approved"}, {"name": "rejected", "value": "rejected"}, {"name": "archived", "value": "archived"}]}, "QuestionType": {"codecId": "pg/text@1", "members": [{"name": "multiple_choice", "value": "multiple_choice"}, {"name": "true_false_not_given", "value": "true_false_not_given"}, {"name": "gap_fill", "value": "gap_fill"}, {"name": "matching", "value": "matching"}, {"name": "error_identification", "value": "error_identification"}]}, "SkillCategory": {"codecId": "pg/text@1", "members": [{"name": "listening", "value": "listening"}, {"name": "reading", "value": "reading"}, {"name": "writing", "value": "writing"}, {"name": "speaking", "value": "speaking"}]}, "ProgressStatus": {"codecId": "pg/text@1", "members": [{"name": "in_progress", "value": "in_progress"}, {"name": "completed", "value": "completed"}]}}, "models": {"Users": {"fields": {"role": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false, "valueSet": {"plane": "domain", "entityKind": "enum", "entityName": "UserRole", "namespaceId": "public"}}, "email": {"type": {"kind": "scalar", "codecId": "sql/varchar@1", "typeParams": {"length": 255}}, "nullable": false}, "userId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "fullName": {"type": {"kind": "scalar", "codecId": "sql/varchar@1", "typeParams": {"length": 255}}, "nullable": false}, "isActive": {"type": {"kind": "scalar", "codecId": "pg/bool@1"}, "nullable": false}, "createdAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "updatedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "hashedPass": {"type": {"kind": "scalar", "codecId": "sql/varchar@1", "typeParams": {"length": 255}}, "nullable": false}, "targetBand": {"type": {"kind": "scalar", "codecId": "pg/float8@1"}, "nullable": true}}, "storage": {"table": "users", "fields": {"role": {"column": "role"}, "email": {"column": "email"}, "userId": {"column": "user_id"}, "fullName": {"column": "full_name"}, "isActive": {"column": "is_active"}, "createdAt": {"column": "created_at"}, "updatedAt": {"column": "updated_at"}, "hashedPass": {"column": "hashed_pass"}, "targetBand": {"column": "target_band"}}, "namespaceId": "public"}, "relations": {}}, "Skills": {"fields": {"name": {"type": {"kind": "scalar", "codecId": "sql/varchar@1", "typeParams": {"length": 255}}, "nullable": false}, "skillId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "category": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false, "valueSet": {"plane": "domain", "entityKind": "enum", "entityName": "SkillCategory", "namespaceId": "public"}}, "createdAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "skillCode": {"type": {"kind": "scalar", "codecId": "sql/varchar@1", "typeParams": {"length": 64}}, "nullable": false}, "description": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": true}}, "storage": {"table": "skills", "fields": {"name": {"column": "name"}, "skillId": {"column": "skill_id"}, "category": {"column": "category"}, "createdAt": {"column": "created_at"}, "skillCode": {"column": "skill_code"}, "description": {"column": "description"}}, "namespaceId": "public"}, "relations": {}}, "Courses": {"fields": {"title": {"type": {"kind": "scalar", "codecId": "sql/varchar@1", "typeParams": {"length": 255}}, "nullable": false}, "status": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false, "valueSet": {"plane": "domain", "entityKind": "enum", "entityName": "CourseStatus", "namespaceId": "public"}}, "courseId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "createdAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "updatedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "reviewedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": true}, "description": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": true}, "submittedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": true}, "targetLevel": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false, "valueSet": {"plane": "domain", "entityKind": "enum", "entityName": "CourseLevel", "namespaceId": "public"}}, "instructorId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "reviewedById": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": true}, "reviewFeedback": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": true}}, "storage": {"table": "courses", "fields": {"title": {"column": "title"}, "status": {"column": "status"}, "courseId": {"column": "course_id"}, "createdAt": {"column": "created_at"}, "updatedAt": {"column": "updated_at"}, "reviewedAt": {"column": "reviewed_at"}, "description": {"column": "description"}, "submittedAt": {"column": "submitted_at"}, "targetLevel": {"column": "target_level"}, "instructorId": {"column": "instructor_id"}, "reviewedById": {"column": "reviewed_by_id"}, "reviewFeedback": {"column": "review_feedback"}}, "namespaceId": "public"}, "relations": {"instructor": {"on": {"localFields": ["instructorId"], "targetFields": ["userId"]}, "to": {"model": "Users", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "reviewedBy": {"on": {"localFields": ["reviewedById"], "targetFields": ["userId"]}, "to": {"model": "Users", "namespace": "public"}, "nullable": true, "cardinality": "N:1"}}}, "Lessons": {"fields": {"kind": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false, "valueSet": {"plane": "domain", "entityKind": "enum", "entityName": "LessonKind", "namespaceId": "public"}}, "title": {"type": {"kind": "scalar", "codecId": "sql/varchar@1", "typeParams": {"length": 255}}, "nullable": false}, "content": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": true}, "courseId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "lessonId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "createdAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "updatedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "orderIndex": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}}, "storage": {"table": "lessons", "fields": {"kind": {"column": "kind"}, "title": {"column": "title"}, "content": {"column": "content"}, "courseId": {"column": "course_id"}, "lessonId": {"column": "lesson_id"}, "createdAt": {"column": "created_at"}, "updatedAt": {"column": "updated_at"}, "orderIndex": {"column": "order_index"}}, "namespaceId": "public"}, "relations": {"course": {"on": {"localFields": ["courseId"], "targetFields": ["courseId"]}, "to": {"model": "Courses", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "Quizzes": {"fields": {"kind": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false, "valueSet": {"plane": "domain", "entityKind": "enum", "entityName": "QuizKind", "namespaceId": "public"}}, "title": {"type": {"kind": "scalar", "codecId": "sql/varchar@1", "typeParams": {"length": 255}}, "nullable": false}, "quizId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "lessonId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": true}, "createdAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "updatedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "createdById": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "description": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": true}, "timeLimitSeconds": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": true}}, "storage": {"table": "quizzes", "fields": {"kind": {"column": "kind"}, "title": {"column": "title"}, "quizId": {"column": "quiz_id"}, "lessonId": {"column": "lesson_id"}, "createdAt": {"column": "created_at"}, "updatedAt": {"column": "updated_at"}, "createdById": {"column": "created_by_id"}, "description": {"column": "description"}, "timeLimitSeconds": {"column": "time_limit_seconds"}}, "namespaceId": "public"}, "relations": {"lesson": {"on": {"localFields": ["lessonId"], "targetFields": ["lessonId"]}, "to": {"model": "Lessons", "namespace": "public"}, "nullable": true, "cardinality": "N:1"}, "createdBy": {"on": {"localFields": ["createdById"], "targetFields": ["userId"]}, "to": {"model": "Users", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "Questions": {"fields": {"options": {"type": {"kind": "scalar", "codecId": "pg/jsonb@1"}, "nullable": true}, "answerKey": {"type": {"kind": "scalar", "codecId": "pg/jsonb@1"}, "nullable": false}, "createdAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "passageId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": true}, "updatedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "difficulty": {"type": {"kind": "scalar", "codecId": "pg/int2@1"}, "nullable": false}, "questionId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "createdById": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "explanation": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": true}, "questionText": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false}, "questionType": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false, "valueSet": {"plane": "domain", "entityKind": "enum", "entityName": "QuestionType", "namespaceId": "public"}}}, "storage": {"table": "questions", "fields": {"options": {"column": "options"}, "answerKey": {"column": "answer_key"}, "createdAt": {"column": "created_at"}, "passageId": {"column": "passage_id"}, "updatedAt": {"column": "updated_at"}, "difficulty": {"column": "difficulty"}, "questionId": {"column": "question_id"}, "createdById": {"column": "created_by_id"}, "explanation": {"column": "explanation"}, "questionText": {"column": "question_text"}, "questionType": {"column": "question_type"}}, "namespaceId": "public"}, "relations": {"passage": {"on": {"localFields": ["passageId"], "targetFields": ["passageId"]}, "to": {"model": "PassagesMedia", "namespace": "public"}, "nullable": true, "cardinality": "N:1"}, "createdBy": {"on": {"localFields": ["createdById"], "targetFields": ["userId"]}, "to": {"model": "Users", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "Enrollments": {"fields": {"userId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "courseId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "enrolledAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "completedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": true}}, "storage": {"table": "enrollments", "fields": {"userId": {"column": "user_id"}, "courseId": {"column": "course_id"}, "enrolledAt": {"column": "enrolled_at"}, "completedAt": {"column": "completed_at"}}, "namespaceId": "public"}, "relations": {"user": {"on": {"localFields": ["userId"], "targetFields": ["userId"]}, "to": {"model": "Users", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "course": {"on": {"localFields": ["courseId"], "targetFields": ["courseId"]}, "to": {"model": "Courses", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "LessonSkills": {"fields": {"weight": {"type": {"kind": "scalar", "codecId": "pg/float8@1"}, "nullable": false}, "skillId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "lessonId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}}, "storage": {"table": "lesson_skills", "fields": {"weight": {"column": "weight"}, "skillId": {"column": "skill_id"}, "lessonId": {"column": "lesson_id"}}, "namespaceId": "public"}, "relations": {"skill": {"on": {"localFields": ["skillId"], "targetFields": ["skillId"]}, "to": {"model": "Skills", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "lesson": {"on": {"localFields": ["lessonId"], "targetFields": ["lessonId"]}, "to": {"model": "Lessons", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "QuizAttempts": {"fields": {"quizId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "userId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "maxScore": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "attemptId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "startedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "totalScore": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": true}, "completedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": true}, "masteryChanges": {"type": {"kind": "scalar", "codecId": "pg/jsonb@1"}, "nullable": true}}, "storage": {"table": "quiz_attempts", "fields": {"quizId": {"column": "quiz_id"}, "userId": {"column": "user_id"}, "maxScore": {"column": "max_score"}, "attemptId": {"column": "attempt_id"}, "startedAt": {"column": "started_at"}, "totalScore": {"column": "total_score"}, "completedAt": {"column": "completed_at"}, "masteryChanges": {"column": "mastery_changes"}}, "namespaceId": "public"}, "relations": {"quiz": {"on": {"localFields": ["quizId"], "targetFields": ["quizId"]}, "to": {"model": "Quizzes", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "user": {"on": {"localFields": ["userId"], "targetFields": ["userId"]}, "to": {"model": "Users", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "PassagesMedia": {"fields": {"type": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false, "valueSet": {"plane": "domain", "entityKind": "enum", "entityName": "MediaType", "namespaceId": "public"}}, "title": {"type": {"kind": "scalar", "codecId": "sql/varchar@1", "typeParams": {"length": 255}}, "nullable": true}, "content": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": true}, "lessonId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": true}, "createdAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "mediaPath": {"type": {"kind": "scalar", "codecId": "sql/varchar@1", "typeParams": {"length": 1024}}, "nullable": true}, "passageId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "updatedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "orderIndex": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "createdById": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}}, "storage": {"table": "passages_media", "fields": {"type": {"column": "type"}, "title": {"column": "title"}, "content": {"column": "content"}, "lessonId": {"column": "lesson_id"}, "createdAt": {"column": "created_at"}, "mediaPath": {"column": "media_path"}, "passageId": {"column": "passage_id"}, "updatedAt": {"column": "updated_at"}, "orderIndex": {"column": "order_index"}, "createdById": {"column": "created_by_id"}}, "namespaceId": "public"}, "relations": {"lesson": {"on": {"localFields": ["lessonId"], "targetFields": ["lessonId"]}, "to": {"model": "Lessons", "namespace": "public"}, "nullable": true, "cardinality": "N:1"}, "createdBy": {"on": {"localFields": ["createdById"], "targetFields": ["userId"]}, "to": {"model": "Users", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "QuizQuestions": {"fields": {"quizId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "orderIndex": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "questionId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}}, "storage": {"table": "quiz_questions", "fields": {"quizId": {"column": "quiz_id"}, "orderIndex": {"column": "order_index"}, "questionId": {"column": "question_id"}}, "namespaceId": "public"}, "relations": {"quiz": {"on": {"localFields": ["quizId"], "targetFields": ["quizId"]}, "to": {"model": "Quizzes", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "question": {"on": {"localFields": ["questionId"], "targetFields": ["questionId"]}, "to": {"model": "Questions", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "LessonProgress": {"fields": {"status": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false, "valueSet": {"plane": "domain", "entityKind": "enum", "entityName": "ProgressStatus", "namespaceId": "public"}}, "userId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "lessonId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "startedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "updatedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "completedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": true}}, "storage": {"table": "lesson_progress", "fields": {"status": {"column": "status"}, "userId": {"column": "user_id"}, "lessonId": {"column": "lesson_id"}, "startedAt": {"column": "started_at"}, "updatedAt": {"column": "updated_at"}, "completedAt": {"column": "completed_at"}}, "namespaceId": "public"}, "relations": {"user": {"on": {"localFields": ["userId"], "targetFields": ["userId"]}, "to": {"model": "Users", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "lesson": {"on": {"localFields": ["lessonId"], "targetFields": ["lessonId"]}, "to": {"model": "Lessons", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "QuestionSkills": {"fields": {"weight": {"type": {"kind": "scalar", "codecId": "pg/float8@1"}, "nullable": false}, "skillId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "questionId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}}, "storage": {"table": "question_skills", "fields": {"weight": {"column": "weight"}, "skillId": {"column": "skill_id"}, "questionId": {"column": "question_id"}}, "namespaceId": "public"}, "relations": {"skill": {"on": {"localFields": ["skillId"], "targetFields": ["skillId"]}, "to": {"model": "Skills", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "question": {"on": {"localFields": ["questionId"], "targetFields": ["questionId"]}, "to": {"model": "Questions", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "Recommendations": {"fields": {"rank": {"type": {"kind": "scalar", "codecId": "pg/int2@1"}, "nullable": false}, "score": {"type": {"kind": "scalar", "codecId": "pg/float8@1"}, "nullable": false}, "quizId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": true}, "userId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "skillId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "lessonId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": true}, "clickedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": true}, "createdAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "rationale": {"type": {"kind": "scalar", "codecId": "pg/text@1"}, "nullable": false}, "masteryProb": {"type": {"kind": "scalar", "codecId": "pg/float8@1"}, "nullable": false}, "sourceAttemptId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": true}, "recommendationId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}}, "storage": {"table": "recommendations", "fields": {"rank": {"column": "rank"}, "score": {"column": "score"}, "quizId": {"column": "quiz_id"}, "userId": {"column": "user_id"}, "skillId": {"column": "skill_id"}, "lessonId": {"column": "lesson_id"}, "clickedAt": {"column": "clicked_at"}, "createdAt": {"column": "created_at"}, "rationale": {"column": "rationale"}, "masteryProb": {"column": "mastery_prob"}, "sourceAttemptId": {"column": "source_attempt_id"}, "recommendationId": {"column": "recommendation_id"}}, "namespaceId": "public"}, "relations": {"quiz": {"on": {"localFields": ["quizId"], "targetFields": ["quizId"]}, "to": {"model": "Quizzes", "namespace": "public"}, "nullable": true, "cardinality": "N:1"}, "user": {"on": {"localFields": ["userId"], "targetFields": ["userId"]}, "to": {"model": "Users", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "skill": {"on": {"localFields": ["skillId"], "targetFields": ["skillId"]}, "to": {"model": "Skills", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "lesson": {"on": {"localFields": ["lessonId"], "targetFields": ["lessonId"]}, "to": {"model": "Lessons", "namespace": "public"}, "nullable": true, "cardinality": "N:1"}, "sourceAttempt": {"on": {"localFields": ["sourceAttemptId"], "targetFields": ["attemptId"]}, "to": {"model": "QuizAttempts", "namespace": "public"}, "nullable": true, "cardinality": "N:1"}}}, "UserSkillMastery": {"fields": {"userId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "skillId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "updatedAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "masteryProb": {"type": {"kind": "scalar", "codecId": "pg/float8@1"}, "nullable": false}, "observations": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}}, "storage": {"table": "user_skill_mastery", "fields": {"userId": {"column": "user_id"}, "skillId": {"column": "skill_id"}, "updatedAt": {"column": "updated_at"}, "masteryProb": {"column": "mastery_prob"}, "observations": {"column": "observations"}}, "namespaceId": "public"}, "relations": {"user": {"on": {"localFields": ["userId"], "targetFields": ["userId"]}, "to": {"model": "Users", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "skill": {"on": {"localFields": ["skillId"], "targetFields": ["skillId"]}, "to": {"model": "Skills", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}, "QuestionResponses": {"fields": {"attemptId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "isCorrect": {"type": {"kind": "scalar", "codecId": "pg/bool@1"}, "nullable": false}, "answeredAt": {"type": {"kind": "scalar", "codecId": "pg/timestamptz-temporal@1"}, "nullable": false}, "questionId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "responseId": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "userAnswer": {"type": {"kind": "scalar", "codecId": "pg/jsonb@1"}, "nullable": false}, "attemptOrder": {"type": {"kind": "scalar", "codecId": "pg/int4@1"}, "nullable": false}, "responseTimeSeconds": {"type": {"kind": "scalar", "codecId": "pg/float8@1"}, "nullable": true}}, "storage": {"table": "question_responses", "fields": {"attemptId": {"column": "attempt_id"}, "isCorrect": {"column": "is_correct"}, "answeredAt": {"column": "answered_at"}, "questionId": {"column": "question_id"}, "responseId": {"column": "response_id"}, "userAnswer": {"column": "user_answer"}, "attemptOrder": {"column": "attempt_order"}, "responseTimeSeconds": {"column": "response_time_seconds"}}, "namespaceId": "public"}, "relations": {"attempt": {"on": {"localFields": ["attemptId"], "targetFields": ["attemptId"]}, "to": {"model": "QuizAttempts", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}, "question": {"on": {"localFields": ["questionId"], "targetFields": ["questionId"]}, "to": {"model": "Questions", "namespace": "public"}, "nullable": false, "cardinality": "N:1"}}}}}}}, "target": "postgres", "storage": {"namespaces": {"public": {"id": "public", "kind": "postgres-schema", "entries": {"table": {"users": {"checks": [{"name": "users_role_check_f28eb4e5", "prefix": "users_role_check", "expression": "\\"role\\" IN ('learner', 'instructor', 'admin')"}, {"name": "users_target_band_half_steps_cbff5ae5", "prefix": "users_target_band_half_steps", "expression": "target_band IS NULL OR (target_band BETWEEN 0 AND 9 AND target_band * 2 = trunc(target_band * 2))"}], "columns": {"role": {"codecId": "pg/text@1", "default": {"kind": "literal", "value": "learner"}, "dataType": "pg/text", "nullable": false, "valueSet": {"plane": "storage", "entityKind": "valueSet", "entityName": "UserRole", "namespaceId": "public"}}, "email": {"codecId": "sql/varchar@1", "dataType": "pg/varchar", "nullable": false, "typeParams": {"length": 255}}, "user_id": {"codecId": "pg/int4@1", "default": {"kind": "function", "expression": "autoincrement()"}, "dataType": "pg/int4", "nullable": false}, "full_name": {"codecId": "sql/varchar@1", "dataType": "pg/varchar", "nullable": false, "typeParams": {"length": 255}}, "is_active": {"codecId": "pg/bool@1", "default": {"kind": "literal", "value": true}, "dataType": "pg/bool", "nullable": false}, "created_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "updated_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "hashed_pass": {"codecId": "sql/varchar@1", "dataType": "pg/varchar", "nullable": false, "typeParams": {"length": 255}}, "target_band": {"codecId": "pg/float8@1", "dataType": "pg/float8", "nullable": true}}, "indexes": [], "uniques": [{"columns": ["email"]}], "primaryKey": {"columns": ["user_id"]}, "foreignKeys": []}, "skills": {"checks": [{"name": "skills_category_check_4a3c23aa", "prefix": "skills_category_check", "expression": "\\"category\\" IN ('listening', 'reading', 'writing', 'speaking')"}, {"name": "skills_code_format_41111c46", "prefix": "skills_code_format", "expression": "skill_code ~ '^[A-Z][A-Z0-9_]*$'"}], "columns": {"name": {"codecId": "sql/varchar@1", "dataType": "pg/varchar", "nullable": false, "typeParams": {"length": 255}}, "category": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": false, "valueSet": {"plane": "storage", "entityKind": "valueSet", "entityName": "SkillCategory", "namespaceId": "public"}}, "skill_id": {"codecId": "pg/int4@1", "default": {"kind": "function", "expression": "autoincrement()"}, "dataType": "pg/int4", "nullable": false}, "created_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "skill_code": {"codecId": "sql/varchar@1", "dataType": "pg/varchar", "nullable": false, "typeParams": {"length": 64}}, "description": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": true}}, "indexes": [], "uniques": [{"columns": ["skill_code"]}], "primaryKey": {"columns": ["skill_id"]}, "foreignKeys": []}, "courses": {"checks": [{"name": "courses_rejection_has_feedback_2718b32d", "prefix": "courses_rejection_has_feedback", "expression": "status <> 'rejected' OR review_feedback IS NOT NULL"}, {"name": "courses_status_check_f2707368", "prefix": "courses_status_check", "expression": "\\"status\\" IN ('draft', 'pending_review', 'approved', 'rejected', 'archived')"}, {"name": "courses_target_level_check_0bfcbf74", "prefix": "courses_target_level_check", "expression": "\\"target_level\\" IN ('beginner', 'intermediate', 'advanced')"}], "columns": {"title": {"codecId": "sql/varchar@1", "dataType": "pg/varchar", "nullable": false, "typeParams": {"length": 255}}, "status": {"codecId": "pg/text@1", "default": {"kind": "literal", "value": "draft"}, "dataType": "pg/text", "nullable": false, "valueSet": {"plane": "storage", "entityKind": "valueSet", "entityName": "CourseStatus", "namespaceId": "public"}}, "course_id": {"codecId": "pg/int4@1", "default": {"kind": "function", "expression": "autoincrement()"}, "dataType": "pg/int4", "nullable": false}, "created_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "updated_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "description": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": true}, "reviewed_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": true}, "submitted_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": true}, "target_level": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": false, "valueSet": {"plane": "storage", "entityKind": "valueSet", "entityName": "CourseLevel", "namespaceId": "public"}}, "instructor_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "reviewed_by_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": true}, "review_feedback": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": true}}, "indexes": [{"name": "courses_instructor_id_idx_50db9bd8", "prefix": "courses_instructor_id_idx", "unique": false, "columns": ["instructor_id"]}, {"name": "courses_reviewed_by_id_idx_660e1779", "prefix": "courses_reviewed_by_id_idx", "unique": false, "columns": ["reviewed_by_id"]}, {"name": "courses_status_idx_e98638ab", "prefix": "courses_status_idx", "unique": false, "columns": ["status"]}], "uniques": [], "primaryKey": {"columns": ["course_id"]}, "foreignKeys": [{"index": {"name": "courses_instructor_id_idx_50db9bd8"}, "source": {"columns": ["instructor_id"], "tableName": "courses", "namespaceId": "public"}, "target": {"columns": ["user_id"], "tableName": "users", "namespaceId": "public"}}, {"index": {"name": "courses_reviewed_by_id_idx_660e1779"}, "source": {"columns": ["reviewed_by_id"], "tableName": "courses", "namespaceId": "public"}, "target": {"columns": ["user_id"], "tableName": "users", "namespaceId": "public"}, "onDelete": "setNull"}]}, "lessons": {"checks": [{"name": "lessons_kind_check_d093d521", "prefix": "lessons_kind_check", "expression": "\\"kind\\" IN ('core', 'remedial')"}, {"name": "lessons_order_index_nonnegative_a6202c44", "prefix": "lessons_order_index_nonnegative", "expression": "order_index >= 0"}], "columns": {"kind": {"codecId": "pg/text@1", "default": {"kind": "literal", "value": "core"}, "dataType": "pg/text", "nullable": false, "valueSet": {"plane": "storage", "entityKind": "valueSet", "entityName": "LessonKind", "namespaceId": "public"}}, "title": {"codecId": "sql/varchar@1", "dataType": "pg/varchar", "nullable": false, "typeParams": {"length": 255}}, "content": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": true}, "course_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "lesson_id": {"codecId": "pg/int4@1", "default": {"kind": "function", "expression": "autoincrement()"}, "dataType": "pg/int4", "nullable": false}, "created_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "updated_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "order_index": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}}, "indexes": [{"name": "lessons_course_id_order_index_idx_5402b12d", "prefix": "lessons_course_id_order_index_idx", "unique": false, "columns": ["course_id", "order_index"]}], "uniques": [], "primaryKey": {"columns": ["lesson_id"]}, "foreignKeys": [{"source": {"columns": ["course_id"], "tableName": "lessons", "namespaceId": "public"}, "target": {"columns": ["course_id"], "tableName": "courses", "namespaceId": "public"}, "onDelete": "cascade"}]}, "quizzes": {"checks": [{"name": "quizzes_kind_check_007bfe91", "prefix": "quizzes_kind_check", "expression": "\\"kind\\" IN ('diagnostic', 'lesson', 'practice')"}, {"name": "quizzes_kind_lesson_link_94be95bb", "prefix": "quizzes_kind_lesson_link", "expression": "(kind <> 'lesson' OR lesson_id IS NOT NULL) AND (kind <> 'diagnostic' OR lesson_id IS NULL)"}, {"name": "quizzes_time_limit_positive_f7eae20a", "prefix": "quizzes_time_limit_positive", "expression": "time_limit_seconds IS NULL OR time_limit_seconds > 0"}], "columns": {"kind": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": false, "valueSet": {"plane": "storage", "entityKind": "valueSet", "entityName": "QuizKind", "namespaceId": "public"}}, "title": {"codecId": "sql/varchar@1", "dataType": "pg/varchar", "nullable": false, "typeParams": {"length": 255}}, "quiz_id": {"codecId": "pg/int4@1", "default": {"kind": "function", "expression": "autoincrement()"}, "dataType": "pg/int4", "nullable": false}, "lesson_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": true}, "created_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "updated_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "description": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": true}, "created_by_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "time_limit_seconds": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": true}}, "indexes": [{"name": "quizzes_created_by_id_idx_2b1d9a03", "prefix": "quizzes_created_by_id_idx", "unique": false, "columns": ["created_by_id"]}, {"name": "quizzes_lesson_id_idx_0ab04b1c", "prefix": "quizzes_lesson_id_idx", "unique": false, "columns": ["lesson_id"]}, {"name": "quizzes_single_diagnostic_a8c7f9b1", "where": "kind = 'diagnostic'", "prefix": "quizzes_single_diagnostic", "unique": true, "columns": ["kind"]}], "uniques": [], "primaryKey": {"columns": ["quiz_id"]}, "foreignKeys": [{"index": {"name": "quizzes_lesson_id_idx_0ab04b1c"}, "source": {"columns": ["lesson_id"], "tableName": "quizzes", "namespaceId": "public"}, "target": {"columns": ["lesson_id"], "tableName": "lessons", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "quizzes_created_by_id_idx_2b1d9a03"}, "source": {"columns": ["created_by_id"], "tableName": "quizzes", "namespaceId": "public"}, "target": {"columns": ["user_id"], "tableName": "users", "namespaceId": "public"}}]}, "questions": {"checks": [{"name": "questions_difficulty_range_6ed448a4", "prefix": "questions_difficulty_range", "expression": "difficulty BETWEEN 1 AND 5"}, {"name": "questions_question_type_check_9265baa9", "prefix": "questions_question_type_check", "expression": "\\"question_type\\" IN ('multiple_choice', 'true_false_not_given', 'gap_fill', 'matching', 'error_identification')"}], "columns": {"options": {"codecId": "pg/jsonb@1", "dataType": "pg/jsonb", "nullable": true}, "answer_key": {"codecId": "pg/jsonb@1", "dataType": "pg/jsonb", "nullable": false}, "created_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "difficulty": {"codecId": "pg/int2@1", "default": {"kind": "literal", "value": 3}, "dataType": "pg/int2", "nullable": false}, "passage_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": true}, "updated_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "explanation": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": true}, "question_id": {"codecId": "pg/int4@1", "default": {"kind": "function", "expression": "autoincrement()"}, "dataType": "pg/int4", "nullable": false}, "created_by_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "question_text": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": false}, "question_type": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": false, "valueSet": {"plane": "storage", "entityKind": "valueSet", "entityName": "QuestionType", "namespaceId": "public"}}}, "indexes": [{"name": "questions_created_by_id_idx_2b1d9a03", "prefix": "questions_created_by_id_idx", "unique": false, "columns": ["created_by_id"]}, {"name": "questions_passage_id_idx_732b1381", "prefix": "questions_passage_id_idx", "unique": false, "columns": ["passage_id"]}], "uniques": [], "primaryKey": {"columns": ["question_id"]}, "foreignKeys": [{"index": {"name": "questions_passage_id_idx_732b1381"}, "source": {"columns": ["passage_id"], "tableName": "questions", "namespaceId": "public"}, "target": {"columns": ["passage_id"], "tableName": "passages_media", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "questions_created_by_id_idx_2b1d9a03"}, "source": {"columns": ["created_by_id"], "tableName": "questions", "namespaceId": "public"}, "target": {"columns": ["user_id"], "tableName": "users", "namespaceId": "public"}}]}, "enrollments": {"columns": {"user_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "course_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "enrolled_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "completed_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": true}}, "indexes": [{"name": "enrollments_course_id_idx_297aaf4e", "prefix": "enrollments_course_id_idx", "unique": false, "columns": ["course_id"]}], "uniques": [], "primaryKey": {"columns": ["user_id", "course_id"]}, "foreignKeys": [{"source": {"columns": ["user_id"], "tableName": "enrollments", "namespaceId": "public"}, "target": {"columns": ["user_id"], "tableName": "users", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "enrollments_course_id_idx_297aaf4e"}, "source": {"columns": ["course_id"], "tableName": "enrollments", "namespaceId": "public"}, "target": {"columns": ["course_id"], "tableName": "courses", "namespaceId": "public"}, "onDelete": "cascade"}]}, "lesson_skills": {"checks": [{"name": "lesson_skills_weight_range_3ac91c16", "prefix": "lesson_skills_weight_range", "expression": "weight > 0 AND weight <= 1"}], "columns": {"weight": {"codecId": "pg/float8@1", "default": {"kind": "literal", "value": 1}, "dataType": "pg/float8", "nullable": false}, "skill_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "lesson_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}}, "indexes": [{"name": "lesson_skills_skill_id_idx_676c8389", "prefix": "lesson_skills_skill_id_idx", "unique": false, "columns": ["skill_id"]}], "uniques": [], "primaryKey": {"columns": ["lesson_id", "skill_id"]}, "foreignKeys": [{"source": {"columns": ["lesson_id"], "tableName": "lesson_skills", "namespaceId": "public"}, "target": {"columns": ["lesson_id"], "tableName": "lessons", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "lesson_skills_skill_id_idx_676c8389"}, "source": {"columns": ["skill_id"], "tableName": "lesson_skills", "namespaceId": "public"}, "target": {"columns": ["skill_id"], "tableName": "skills", "namespaceId": "public"}}]}, "quiz_attempts": {"checks": [{"name": "quiz_attempts_score_on_complete_422c0529", "prefix": "quiz_attempts_score_on_complete", "expression": "(completed_at IS NULL) = (total_score IS NULL)"}, {"name": "quiz_attempts_score_range_d229c75f", "prefix": "quiz_attempts_score_range", "expression": "total_score IS NULL OR total_score BETWEEN 0 AND max_score"}, {"name": "quiz_attempts_time_order_307f78e9", "prefix": "quiz_attempts_time_order", "expression": "completed_at IS NULL OR completed_at >= started_at"}], "columns": {"quiz_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "user_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "max_score": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "attempt_id": {"codecId": "pg/int4@1", "default": {"kind": "function", "expression": "autoincrement()"}, "dataType": "pg/int4", "nullable": false}, "started_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "total_score": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": true}, "completed_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": true}, "mastery_changes": {"codecId": "pg/jsonb@1", "dataType": "pg/jsonb", "nullable": true}}, "indexes": [{"name": "quiz_attempts_one_open_e8405198", "where": "completed_at IS NULL", "prefix": "quiz_attempts_one_open", "unique": true, "columns": ["user_id", "quiz_id"]}, {"name": "quiz_attempts_quiz_id_idx_0bcad934", "prefix": "quiz_attempts_quiz_id_idx", "unique": false, "columns": ["quiz_id"]}, {"name": "quiz_attempts_user_id_quiz_id_idx_0b8f4336", "prefix": "quiz_attempts_user_id_quiz_id_idx", "unique": false, "columns": ["user_id", "quiz_id"]}], "uniques": [], "primaryKey": {"columns": ["attempt_id"]}, "foreignKeys": [{"source": {"columns": ["user_id"], "tableName": "quiz_attempts", "namespaceId": "public"}, "target": {"columns": ["user_id"], "tableName": "users", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "quiz_attempts_quiz_id_idx_0bcad934"}, "source": {"columns": ["quiz_id"], "tableName": "quiz_attempts", "namespaceId": "public"}, "target": {"columns": ["quiz_id"], "tableName": "quizzes", "namespaceId": "public"}}]}, "passages_media": {"checks": [{"name": "passages_media_has_payload_6cee5a49", "prefix": "passages_media_has_payload", "expression": "(type = 'reading_text' AND content IS NOT NULL) OR (type <> 'reading_text' AND media_path IS NOT NULL)"}, {"name": "passages_media_type_check_7edc1389", "prefix": "passages_media_type_check", "expression": "\\"type\\" IN ('reading_text', 'listening_audio', 'video')"}], "columns": {"type": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": false, "valueSet": {"plane": "storage", "entityKind": "valueSet", "entityName": "MediaType", "namespaceId": "public"}}, "title": {"codecId": "sql/varchar@1", "dataType": "pg/varchar", "nullable": true, "typeParams": {"length": 255}}, "content": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": true}, "lesson_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": true}, "created_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "media_path": {"codecId": "sql/varchar@1", "dataType": "pg/varchar", "nullable": true, "typeParams": {"length": 1024}}, "passage_id": {"codecId": "pg/int4@1", "default": {"kind": "function", "expression": "autoincrement()"}, "dataType": "pg/int4", "nullable": false}, "updated_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "order_index": {"codecId": "pg/int4@1", "default": {"kind": "literal", "value": 0}, "dataType": "pg/int4", "nullable": false}, "created_by_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}}, "indexes": [{"name": "passages_media_created_by_id_idx_2b1d9a03", "prefix": "passages_media_created_by_id_idx", "unique": false, "columns": ["created_by_id"]}, {"name": "passages_media_lesson_id_order_index_idx_f5ec59dc", "prefix": "passages_media_lesson_id_order_index_idx", "unique": false, "columns": ["lesson_id", "order_index"]}], "uniques": [], "primaryKey": {"columns": ["passage_id"]}, "foreignKeys": [{"source": {"columns": ["lesson_id"], "tableName": "passages_media", "namespaceId": "public"}, "target": {"columns": ["lesson_id"], "tableName": "lessons", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "passages_media_created_by_id_idx_2b1d9a03"}, "source": {"columns": ["created_by_id"], "tableName": "passages_media", "namespaceId": "public"}, "target": {"columns": ["user_id"], "tableName": "users", "namespaceId": "public"}}]}, "quiz_questions": {"columns": {"quiz_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "order_index": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "question_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}}, "indexes": [{"name": "quiz_questions_question_id_idx_fcfb223c", "prefix": "quiz_questions_question_id_idx", "unique": false, "columns": ["question_id"]}], "uniques": [], "primaryKey": {"columns": ["quiz_id", "question_id"]}, "foreignKeys": [{"source": {"columns": ["quiz_id"], "tableName": "quiz_questions", "namespaceId": "public"}, "target": {"columns": ["quiz_id"], "tableName": "quizzes", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "quiz_questions_question_id_idx_fcfb223c"}, "source": {"columns": ["question_id"], "tableName": "quiz_questions", "namespaceId": "public"}, "target": {"columns": ["question_id"], "tableName": "questions", "namespaceId": "public"}, "onDelete": "cascade"}]}, "lesson_progress": {"checks": [{"name": "lesson_progress_completed_at_f8d33380", "prefix": "lesson_progress_completed_at", "expression": "(status = 'completed') = (completed_at IS NOT NULL)"}, {"name": "lesson_progress_status_check_d625c9f0", "prefix": "lesson_progress_status_check", "expression": "\\"status\\" IN ('in_progress', 'completed')"}], "columns": {"status": {"codecId": "pg/text@1", "default": {"kind": "literal", "value": "in_progress"}, "dataType": "pg/text", "nullable": false, "valueSet": {"plane": "storage", "entityKind": "valueSet", "entityName": "ProgressStatus", "namespaceId": "public"}}, "user_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "lesson_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "started_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "updated_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "completed_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": true}}, "indexes": [{"name": "lesson_progress_lesson_id_idx_0ab04b1c", "prefix": "lesson_progress_lesson_id_idx", "unique": false, "columns": ["lesson_id"]}], "uniques": [], "primaryKey": {"columns": ["user_id", "lesson_id"]}, "foreignKeys": [{"source": {"columns": ["user_id"], "tableName": "lesson_progress", "namespaceId": "public"}, "target": {"columns": ["user_id"], "tableName": "users", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "lesson_progress_lesson_id_idx_0ab04b1c"}, "source": {"columns": ["lesson_id"], "tableName": "lesson_progress", "namespaceId": "public"}, "target": {"columns": ["lesson_id"], "tableName": "lessons", "namespaceId": "public"}, "onDelete": "cascade"}]}, "question_skills": {"checks": [{"name": "question_skills_weight_range_3ac91c16", "prefix": "question_skills_weight_range", "expression": "weight > 0 AND weight <= 1"}], "columns": {"weight": {"codecId": "pg/float8@1", "dataType": "pg/float8", "nullable": false}, "skill_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "question_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}}, "indexes": [{"name": "question_skills_skill_id_idx_676c8389", "prefix": "question_skills_skill_id_idx", "unique": false, "columns": ["skill_id"]}], "uniques": [], "primaryKey": {"columns": ["question_id", "skill_id"]}, "foreignKeys": [{"source": {"columns": ["question_id"], "tableName": "question_skills", "namespaceId": "public"}, "target": {"columns": ["question_id"], "tableName": "questions", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "question_skills_skill_id_idx_676c8389"}, "source": {"columns": ["skill_id"], "tableName": "question_skills", "namespaceId": "public"}, "target": {"columns": ["skill_id"], "tableName": "skills", "namespaceId": "public"}}]}, "recommendations": {"checks": [{"name": "recommendations_mastery_range_03ef29df", "prefix": "recommendations_mastery_range", "expression": "mastery_prob BETWEEN 0 AND 1"}, {"name": "recommendations_one_target_95601bd0", "prefix": "recommendations_one_target", "expression": "num_nonnulls(lesson_id, quiz_id) = 1"}, {"name": "recommendations_rank_positive_44134b3b", "prefix": "recommendations_rank_positive", "expression": "rank >= 1"}], "columns": {"rank": {"codecId": "pg/int2@1", "dataType": "pg/int2", "nullable": false}, "score": {"codecId": "pg/float8@1", "dataType": "pg/float8", "nullable": false}, "quiz_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": true}, "user_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "skill_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "lesson_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": true}, "rationale": {"codecId": "pg/text@1", "dataType": "pg/text", "nullable": false}, "clicked_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": true}, "created_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "mastery_prob": {"codecId": "pg/float8@1", "dataType": "pg/float8", "nullable": false}, "recommendation_id": {"codecId": "pg/int4@1", "default": {"kind": "function", "expression": "autoincrement()"}, "dataType": "pg/int4", "nullable": false}, "source_attempt_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": true}}, "indexes": [{"name": "recommendations_lesson_id_idx_0ab04b1c", "prefix": "recommendations_lesson_id_idx", "unique": false, "columns": ["lesson_id"]}, {"name": "recommendations_quiz_id_idx_0bcad934", "prefix": "recommendations_quiz_id_idx", "unique": false, "columns": ["quiz_id"]}, {"name": "recommendations_skill_id_idx_676c8389", "prefix": "recommendations_skill_id_idx", "unique": false, "columns": ["skill_id"]}, {"name": "recommendations_source_attempt_id_idx_c1e7bc0d", "prefix": "recommendations_source_attempt_id_idx", "unique": false, "columns": ["source_attempt_id"]}, {"name": "recommendations_user_id_created_at_idx_b562028f", "prefix": "recommendations_user_id_created_at_idx", "unique": false, "columns": ["user_id", "created_at"]}], "uniques": [], "primaryKey": {"columns": ["recommendation_id"]}, "foreignKeys": [{"source": {"columns": ["user_id"], "tableName": "recommendations", "namespaceId": "public"}, "target": {"columns": ["user_id"], "tableName": "users", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "recommendations_skill_id_idx_676c8389"}, "source": {"columns": ["skill_id"], "tableName": "recommendations", "namespaceId": "public"}, "target": {"columns": ["skill_id"], "tableName": "skills", "namespaceId": "public"}}, {"index": {"name": "recommendations_lesson_id_idx_0ab04b1c"}, "source": {"columns": ["lesson_id"], "tableName": "recommendations", "namespaceId": "public"}, "target": {"columns": ["lesson_id"], "tableName": "lessons", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "recommendations_quiz_id_idx_0bcad934"}, "source": {"columns": ["quiz_id"], "tableName": "recommendations", "namespaceId": "public"}, "target": {"columns": ["quiz_id"], "tableName": "quizzes", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "recommendations_source_attempt_id_idx_c1e7bc0d"}, "source": {"columns": ["source_attempt_id"], "tableName": "recommendations", "namespaceId": "public"}, "target": {"columns": ["attempt_id"], "tableName": "quiz_attempts", "namespaceId": "public"}, "onDelete": "setNull"}]}, "question_responses": {"checks": [{"name": "question_responses_order_positive_0c60fab0", "prefix": "question_responses_order_positive", "expression": "attempt_order >= 1"}, {"name": "question_responses_time_nonnegative_fbecd90a", "prefix": "question_responses_time_nonnegative", "expression": "response_time_seconds IS NULL OR response_time_seconds >= 0"}], "columns": {"attempt_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "is_correct": {"codecId": "pg/bool@1", "dataType": "pg/bool", "nullable": false}, "answered_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "question_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "response_id": {"codecId": "pg/int4@1", "default": {"kind": "function", "expression": "autoincrement()"}, "dataType": "pg/int4", "nullable": false}, "user_answer": {"codecId": "pg/jsonb@1", "dataType": "pg/jsonb", "nullable": false}, "attempt_order": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "response_time_seconds": {"codecId": "pg/float8@1", "dataType": "pg/float8", "nullable": true}}, "indexes": [{"name": "question_responses_question_id_idx_fcfb223c", "prefix": "question_responses_question_id_idx", "unique": false, "columns": ["question_id"]}, {"name": "question_responses_user_answer_gin_367f4d44", "type": "gin", "prefix": "question_responses_user_answer_gin", "unique": false, "columns": ["user_answer"]}], "uniques": [{"columns": ["attempt_id", "question_id"]}, {"columns": ["attempt_id", "attempt_order"]}], "primaryKey": {"columns": ["response_id"]}, "foreignKeys": [{"source": {"columns": ["attempt_id"], "tableName": "question_responses", "namespaceId": "public"}, "target": {"columns": ["attempt_id"], "tableName": "quiz_attempts", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "question_responses_question_id_idx_fcfb223c"}, "source": {"columns": ["question_id"], "tableName": "question_responses", "namespaceId": "public"}, "target": {"columns": ["question_id"], "tableName": "questions", "namespaceId": "public"}}]}, "user_skill_mastery": {"checks": [{"name": "user_skill_mastery_prob_range_03ef29df", "prefix": "user_skill_mastery_prob_range", "expression": "mastery_prob BETWEEN 0 AND 1"}], "columns": {"user_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "skill_id": {"codecId": "pg/int4@1", "dataType": "pg/int4", "nullable": false}, "updated_at": {"codecId": "pg/timestamptz-temporal@1", "dataType": "pg/timestamptz", "nullable": false}, "mastery_prob": {"codecId": "pg/float8@1", "dataType": "pg/float8", "nullable": false}, "observations": {"codecId": "pg/int4@1", "default": {"kind": "literal", "value": 0}, "dataType": "pg/int4", "nullable": false}}, "indexes": [{"name": "user_skill_mastery_skill_id_idx_676c8389", "prefix": "user_skill_mastery_skill_id_idx", "unique": false, "columns": ["skill_id"]}], "uniques": [], "primaryKey": {"columns": ["user_id", "skill_id"]}, "foreignKeys": [{"source": {"columns": ["user_id"], "tableName": "user_skill_mastery", "namespaceId": "public"}, "target": {"columns": ["user_id"], "tableName": "users", "namespaceId": "public"}, "onDelete": "cascade"}, {"index": {"name": "user_skill_mastery_skill_id_idx_676c8389"}, "source": {"columns": ["skill_id"], "tableName": "user_skill_mastery", "namespaceId": "public"}, "target": {"columns": ["skill_id"], "tableName": "skills", "namespaceId": "public"}}]}}, "valueSet": {"QuizKind": {"kind": "valueSet", "values": ["diagnostic", "lesson", "practice"]}, "UserRole": {"kind": "valueSet", "values": ["learner", "instructor", "admin"]}, "MediaType": {"kind": "valueSet", "values": ["reading_text", "listening_audio", "video"]}, "LessonKind": {"kind": "valueSet", "values": ["core", "remedial"]}, "CourseLevel": {"kind": "valueSet", "values": ["beginner", "intermediate", "advanced"]}, "CourseStatus": {"kind": "valueSet", "values": ["draft", "pending_review", "approved", "rejected", "archived"]}, "QuestionType": {"kind": "valueSet", "values": ["multiple_choice", "true_false_not_given", "gap_fill", "matching", "error_identification"]}, "SkillCategory": {"kind": "valueSet", "values": ["listening", "reading", "writing", "speaking"]}, "ProgressStatus": {"kind": "valueSet", "values": ["in_progress", "completed"]}}}}}, "storageHash": "4557b4ac18820c6c20ff4814c45b59bc5cf1d731857137911f00db5b4c4c83b1"}, "execution": {"mutations": {"defaults": [{"ref": {"entry": "courses", "field": "created_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "courses", "field": "updated_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}, "onUpdate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "enrollments", "field": "enrolled_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "lesson_progress", "field": "started_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "lesson_progress", "field": "updated_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}, "onUpdate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "lessons", "field": "created_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "lessons", "field": "updated_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}, "onUpdate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "passages_media", "field": "created_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "passages_media", "field": "updated_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}, "onUpdate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "question_responses", "field": "answered_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "questions", "field": "created_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "questions", "field": "updated_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}, "onUpdate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "quiz_attempts", "field": "started_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "quizzes", "field": "created_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "quizzes", "field": "updated_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}, "onUpdate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "recommendations", "field": "created_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "skills", "field": "created_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "user_skill_mastery", "field": "updated_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}, "onUpdate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "users", "field": "created_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}}, {"ref": {"entry": "users", "field": "updated_at", "namespace": "public"}, "onCreate": {"id": "instantNow", "kind": "generator"}, "onUpdate": {"id": "instantNow", "kind": "generator"}}]}, "executionHash": "493de273e0dfb1ab9f2e3e654a78634e1c3e71f2f79f4f456a31043784a7a270"}, "_generated": {"message": "This file is automatically generated by \\"prisma contract emit\\".", "warning": "⚠️  GENERATED FILE - DO NOT EDIT", "regenerate": "To regenerate, run: prisma contract emit"}, "extensions": {}, "profileHash": "3916f444a8a17ad749191acf9e08dad97d1a327b88c2f1d45d12f240296aa8b2", "capabilities": {"sql": {"enums": true, "lockOf": true, "lateral": true, "forShare": true, "forUpdate": true, "returning": true, "lockNowait": true, "scalarList": true, "lockSkipLocked": true, "checkConstraint": true, "defaultInInsert": true, "insertOnConflictSkip": true, "insertOnConflictWithoutTarget": true}, "postgres": {"limit": true, "jsonAgg": true, "lateral": true, "orderBy": true, "returning": true, "distinctOn": true, "forKeyShare": true, "forNoKeyUpdate": true}}, "targetFamily": "sql", "schemaVersion": "1"}
\.


--
-- Data for Name: ledger; Type: TABLE DATA; Schema: prisma_contract; Owner: minhtam
--

COPY prisma_contract.ledger (id, created_at, space, migration_name, migration_hash, origin_core_hash, origin_profile_hash, destination_core_hash, destination_profile_hash, operations) FROM stdin;
1	2026-11-26 16:54:45.486841+07	app	20261023T1815_init	75335b2705cbede4df4f394636094647f10d5550bb7f596ada5e29894edf103d	empty	\N	4557b4ac18820c6c20ff4814c45b59bc5cf1d731857137911f00db5b4c4c83b1	\N	[{"id": "schema.public", "label": "Create schema \\"public\\"", "target": {"id": "postgres"}, "execute": [{"sql": "CREATE SCHEMA IF NOT EXISTS \\"public\\"", "params": [], "description": "Create schema \\"public\\""}], "precheck": [], "postcheck": [], "operationClass": "additive"}, {"id": "table.courses", "label": "Create table \\"courses\\"", "target": {"id": "postgres", "details": {"name": "courses", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"courses\\" (\\n  \\"course_id\\" SERIAL NOT NULL,\\n  \\"created_at\\" timestamptz NOT NULL,\\n  \\"description\\" text,\\n  \\"instructor_id\\" int4 NOT NULL,\\n  \\"review_feedback\\" text,\\n  \\"reviewed_at\\" timestamptz,\\n  \\"reviewed_by_id\\" int4,\\n  \\"status\\" text DEFAULT 'draft' NOT NULL,\\n  \\"submitted_at\\" timestamptz,\\n  \\"target_level\\" text NOT NULL,\\n  \\"title\\" character varying(255) NOT NULL,\\n  \\"updated_at\\" timestamptz NOT NULL,\\n  PRIMARY KEY (\\"course_id\\"),\\n  CONSTRAINT \\"courses_rejection_has_feedback_2718b32d\\" CHECK (status <> 'rejected' OR review_feedback IS NOT NULL),\\n  CONSTRAINT \\"courses_status_check_f2707368\\" CHECK (\\"status\\" IN ('draft', 'pending_review', 'approved', 'rejected', 'archived')),\\n  CONSTRAINT \\"courses_target_level_check_0bfcbf74\\" CHECK (\\"target_level\\" IN ('beginner', 'intermediate', 'advanced'))\\n)", "params": [], "description": "create table \\"courses\\""}], "summary": "Creates table \\"courses\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"courses\\""], "description": "ensure table \\"courses\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"courses\\""], "description": "verify table \\"courses\\" exists"}], "operationClass": "additive"}, {"id": "table.enrollments", "label": "Create table \\"enrollments\\"", "target": {"id": "postgres", "details": {"name": "enrollments", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"enrollments\\" (\\n  \\"completed_at\\" timestamptz,\\n  \\"course_id\\" int4 NOT NULL,\\n  \\"enrolled_at\\" timestamptz NOT NULL,\\n  \\"user_id\\" int4 NOT NULL,\\n  PRIMARY KEY (\\"user_id\\", \\"course_id\\")\\n)", "params": [], "description": "create table \\"enrollments\\""}], "summary": "Creates table \\"enrollments\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"enrollments\\""], "description": "ensure table \\"enrollments\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"enrollments\\""], "description": "verify table \\"enrollments\\" exists"}], "operationClass": "additive"}, {"id": "table.lesson_progress", "label": "Create table \\"lesson_progress\\"", "target": {"id": "postgres", "details": {"name": "lesson_progress", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"lesson_progress\\" (\\n  \\"completed_at\\" timestamptz,\\n  \\"lesson_id\\" int4 NOT NULL,\\n  \\"started_at\\" timestamptz NOT NULL,\\n  \\"status\\" text DEFAULT 'in_progress' NOT NULL,\\n  \\"updated_at\\" timestamptz NOT NULL,\\n  \\"user_id\\" int4 NOT NULL,\\n  PRIMARY KEY (\\"user_id\\", \\"lesson_id\\"),\\n  CONSTRAINT \\"lesson_progress_completed_at_f8d33380\\" CHECK ((status = 'completed') = (completed_at IS NOT NULL)),\\n  CONSTRAINT \\"lesson_progress_status_check_d625c9f0\\" CHECK (\\"status\\" IN ('in_progress', 'completed'))\\n)", "params": [], "description": "create table \\"lesson_progress\\""}], "summary": "Creates table \\"lesson_progress\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"lesson_progress\\""], "description": "ensure table \\"lesson_progress\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"lesson_progress\\""], "description": "verify table \\"lesson_progress\\" exists"}], "operationClass": "additive"}, {"id": "table.lesson_skills", "label": "Create table \\"lesson_skills\\"", "target": {"id": "postgres", "details": {"name": "lesson_skills", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"lesson_skills\\" (\\n  \\"lesson_id\\" int4 NOT NULL,\\n  \\"skill_id\\" int4 NOT NULL,\\n  \\"weight\\" float8 DEFAULT 1 NOT NULL,\\n  PRIMARY KEY (\\"lesson_id\\", \\"skill_id\\"),\\n  CONSTRAINT \\"lesson_skills_weight_range_3ac91c16\\" CHECK (weight > 0 AND weight <= 1)\\n)", "params": [], "description": "create table \\"lesson_skills\\""}], "summary": "Creates table \\"lesson_skills\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"lesson_skills\\""], "description": "ensure table \\"lesson_skills\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"lesson_skills\\""], "description": "verify table \\"lesson_skills\\" exists"}], "operationClass": "additive"}, {"id": "table.lessons", "label": "Create table \\"lessons\\"", "target": {"id": "postgres", "details": {"name": "lessons", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"lessons\\" (\\n  \\"content\\" text,\\n  \\"course_id\\" int4 NOT NULL,\\n  \\"created_at\\" timestamptz NOT NULL,\\n  \\"kind\\" text DEFAULT 'core' NOT NULL,\\n  \\"lesson_id\\" SERIAL NOT NULL,\\n  \\"order_index\\" int4 NOT NULL,\\n  \\"title\\" character varying(255) NOT NULL,\\n  \\"updated_at\\" timestamptz NOT NULL,\\n  PRIMARY KEY (\\"lesson_id\\"),\\n  CONSTRAINT \\"lessons_kind_check_d093d521\\" CHECK (\\"kind\\" IN ('core', 'remedial')),\\n  CONSTRAINT \\"lessons_order_index_nonnegative_a6202c44\\" CHECK (order_index >= 0)\\n)", "params": [], "description": "create table \\"lessons\\""}], "summary": "Creates table \\"lessons\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"lessons\\""], "description": "ensure table \\"lessons\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"lessons\\""], "description": "verify table \\"lessons\\" exists"}], "operationClass": "additive"}, {"id": "table.passages_media", "label": "Create table \\"passages_media\\"", "target": {"id": "postgres", "details": {"name": "passages_media", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"passages_media\\" (\\n  \\"content\\" text,\\n  \\"created_at\\" timestamptz NOT NULL,\\n  \\"created_by_id\\" int4 NOT NULL,\\n  \\"lesson_id\\" int4,\\n  \\"media_path\\" character varying(1024),\\n  \\"order_index\\" int4 DEFAULT 0 NOT NULL,\\n  \\"passage_id\\" SERIAL NOT NULL,\\n  \\"title\\" character varying(255),\\n  \\"type\\" text NOT NULL,\\n  \\"updated_at\\" timestamptz NOT NULL,\\n  PRIMARY KEY (\\"passage_id\\"),\\n  CONSTRAINT \\"passages_media_has_payload_6cee5a49\\" CHECK ((type = 'reading_text' AND content IS NOT NULL) OR (type <> 'reading_text' AND media_path IS NOT NULL)),\\n  CONSTRAINT \\"passages_media_type_check_7edc1389\\" CHECK (\\"type\\" IN ('reading_text', 'listening_audio', 'video'))\\n)", "params": [], "description": "create table \\"passages_media\\""}], "summary": "Creates table \\"passages_media\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"passages_media\\""], "description": "ensure table \\"passages_media\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"passages_media\\""], "description": "verify table \\"passages_media\\" exists"}], "operationClass": "additive"}, {"id": "table.question_responses", "label": "Create table \\"question_responses\\"", "target": {"id": "postgres", "details": {"name": "question_responses", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"question_responses\\" (\\n  \\"answered_at\\" timestamptz NOT NULL,\\n  \\"attempt_id\\" int4 NOT NULL,\\n  \\"attempt_order\\" int4 NOT NULL,\\n  \\"is_correct\\" bool NOT NULL,\\n  \\"question_id\\" int4 NOT NULL,\\n  \\"response_id\\" SERIAL NOT NULL,\\n  \\"response_time_seconds\\" float8,\\n  \\"user_answer\\" jsonb NOT NULL,\\n  PRIMARY KEY (\\"response_id\\"),\\n  CONSTRAINT \\"question_responses_order_positive_0c60fab0\\" CHECK (attempt_order >= 1),\\n  CONSTRAINT \\"question_responses_time_nonnegative_fbecd90a\\" CHECK (response_time_seconds IS NULL OR response_time_seconds >= 0)\\n)", "params": [], "description": "create table \\"question_responses\\""}], "summary": "Creates table \\"question_responses\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"question_responses\\""], "description": "ensure table \\"question_responses\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"question_responses\\""], "description": "verify table \\"question_responses\\" exists"}], "operationClass": "additive"}, {"id": "table.question_skills", "label": "Create table \\"question_skills\\"", "target": {"id": "postgres", "details": {"name": "question_skills", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"question_skills\\" (\\n  \\"question_id\\" int4 NOT NULL,\\n  \\"skill_id\\" int4 NOT NULL,\\n  \\"weight\\" float8 NOT NULL,\\n  PRIMARY KEY (\\"question_id\\", \\"skill_id\\"),\\n  CONSTRAINT \\"question_skills_weight_range_3ac91c16\\" CHECK (weight > 0 AND weight <= 1)\\n)", "params": [], "description": "create table \\"question_skills\\""}], "summary": "Creates table \\"question_skills\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"question_skills\\""], "description": "ensure table \\"question_skills\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"question_skills\\""], "description": "verify table \\"question_skills\\" exists"}], "operationClass": "additive"}, {"id": "table.questions", "label": "Create table \\"questions\\"", "target": {"id": "postgres", "details": {"name": "questions", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"questions\\" (\\n  \\"answer_key\\" jsonb NOT NULL,\\n  \\"created_at\\" timestamptz NOT NULL,\\n  \\"created_by_id\\" int4 NOT NULL,\\n  \\"difficulty\\" int2 DEFAULT 3 NOT NULL,\\n  \\"explanation\\" text,\\n  \\"options\\" jsonb,\\n  \\"passage_id\\" int4,\\n  \\"question_id\\" SERIAL NOT NULL,\\n  \\"question_text\\" text NOT NULL,\\n  \\"question_type\\" text NOT NULL,\\n  \\"updated_at\\" timestamptz NOT NULL,\\n  PRIMARY KEY (\\"question_id\\"),\\n  CONSTRAINT \\"questions_difficulty_range_6ed448a4\\" CHECK (difficulty BETWEEN 1 AND 5),\\n  CONSTRAINT \\"questions_question_type_check_9265baa9\\" CHECK (\\"question_type\\" IN ('multiple_choice', 'true_false_not_given', 'gap_fill', 'matching', 'error_identification'))\\n)", "params": [], "description": "create table \\"questions\\""}], "summary": "Creates table \\"questions\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"questions\\""], "description": "ensure table \\"questions\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"questions\\""], "description": "verify table \\"questions\\" exists"}], "operationClass": "additive"}, {"id": "table.quiz_attempts", "label": "Create table \\"quiz_attempts\\"", "target": {"id": "postgres", "details": {"name": "quiz_attempts", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"quiz_attempts\\" (\\n  \\"attempt_id\\" SERIAL NOT NULL,\\n  \\"completed_at\\" timestamptz,\\n  \\"mastery_changes\\" jsonb,\\n  \\"max_score\\" int4 NOT NULL,\\n  \\"quiz_id\\" int4 NOT NULL,\\n  \\"started_at\\" timestamptz NOT NULL,\\n  \\"total_score\\" int4,\\n  \\"user_id\\" int4 NOT NULL,\\n  PRIMARY KEY (\\"attempt_id\\"),\\n  CONSTRAINT \\"quiz_attempts_score_on_complete_422c0529\\" CHECK ((completed_at IS NULL) = (total_score IS NULL)),\\n  CONSTRAINT \\"quiz_attempts_score_range_d229c75f\\" CHECK (total_score IS NULL OR total_score BETWEEN 0 AND max_score),\\n  CONSTRAINT \\"quiz_attempts_time_order_307f78e9\\" CHECK (completed_at IS NULL OR completed_at >= started_at)\\n)", "params": [], "description": "create table \\"quiz_attempts\\""}], "summary": "Creates table \\"quiz_attempts\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_attempts\\""], "description": "ensure table \\"quiz_attempts\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_attempts\\""], "description": "verify table \\"quiz_attempts\\" exists"}], "operationClass": "additive"}, {"id": "table.quiz_questions", "label": "Create table \\"quiz_questions\\"", "target": {"id": "postgres", "details": {"name": "quiz_questions", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"quiz_questions\\" (\\n  \\"order_index\\" int4 NOT NULL,\\n  \\"question_id\\" int4 NOT NULL,\\n  \\"quiz_id\\" int4 NOT NULL,\\n  PRIMARY KEY (\\"quiz_id\\", \\"question_id\\")\\n)", "params": [], "description": "create table \\"quiz_questions\\""}], "summary": "Creates table \\"quiz_questions\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_questions\\""], "description": "ensure table \\"quiz_questions\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_questions\\""], "description": "verify table \\"quiz_questions\\" exists"}], "operationClass": "additive"}, {"id": "table.quizzes", "label": "Create table \\"quizzes\\"", "target": {"id": "postgres", "details": {"name": "quizzes", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"quizzes\\" (\\n  \\"created_at\\" timestamptz NOT NULL,\\n  \\"created_by_id\\" int4 NOT NULL,\\n  \\"description\\" text,\\n  \\"kind\\" text NOT NULL,\\n  \\"lesson_id\\" int4,\\n  \\"quiz_id\\" SERIAL NOT NULL,\\n  \\"time_limit_seconds\\" int4,\\n  \\"title\\" character varying(255) NOT NULL,\\n  \\"updated_at\\" timestamptz NOT NULL,\\n  PRIMARY KEY (\\"quiz_id\\"),\\n  CONSTRAINT \\"quizzes_kind_check_007bfe91\\" CHECK (\\"kind\\" IN ('diagnostic', 'lesson', 'practice')),\\n  CONSTRAINT \\"quizzes_kind_lesson_link_94be95bb\\" CHECK ((kind <> 'lesson' OR lesson_id IS NOT NULL) AND (kind <> 'diagnostic' OR lesson_id IS NULL)),\\n  CONSTRAINT \\"quizzes_time_limit_positive_f7eae20a\\" CHECK (time_limit_seconds IS NULL OR time_limit_seconds > 0)\\n)", "params": [], "description": "create table \\"quizzes\\""}], "summary": "Creates table \\"quizzes\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"quizzes\\""], "description": "ensure table \\"quizzes\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"quizzes\\""], "description": "verify table \\"quizzes\\" exists"}], "operationClass": "additive"}, {"id": "table.recommendations", "label": "Create table \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"recommendations\\" (\\n  \\"clicked_at\\" timestamptz,\\n  \\"created_at\\" timestamptz NOT NULL,\\n  \\"lesson_id\\" int4,\\n  \\"mastery_prob\\" float8 NOT NULL,\\n  \\"quiz_id\\" int4,\\n  \\"rank\\" int2 NOT NULL,\\n  \\"rationale\\" text NOT NULL,\\n  \\"recommendation_id\\" SERIAL NOT NULL,\\n  \\"score\\" float8 NOT NULL,\\n  \\"skill_id\\" int4 NOT NULL,\\n  \\"source_attempt_id\\" int4,\\n  \\"user_id\\" int4 NOT NULL,\\n  PRIMARY KEY (\\"recommendation_id\\"),\\n  CONSTRAINT \\"recommendations_mastery_range_03ef29df\\" CHECK (mastery_prob BETWEEN 0 AND 1),\\n  CONSTRAINT \\"recommendations_one_target_95601bd0\\" CHECK (num_nonnulls(lesson_id, quiz_id) = 1),\\n  CONSTRAINT \\"recommendations_rank_positive_44134b3b\\" CHECK (rank >= 1)\\n)", "params": [], "description": "create table \\"recommendations\\""}], "summary": "Creates table \\"recommendations\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations\\""], "description": "ensure table \\"recommendations\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations\\""], "description": "verify table \\"recommendations\\" exists"}], "operationClass": "additive"}, {"id": "table.skills", "label": "Create table \\"skills\\"", "target": {"id": "postgres", "details": {"name": "skills", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"skills\\" (\\n  \\"category\\" text NOT NULL,\\n  \\"created_at\\" timestamptz NOT NULL,\\n  \\"description\\" text,\\n  \\"name\\" character varying(255) NOT NULL,\\n  \\"skill_code\\" character varying(64) NOT NULL,\\n  \\"skill_id\\" SERIAL NOT NULL,\\n  PRIMARY KEY (\\"skill_id\\"),\\n  CONSTRAINT \\"skills_category_check_4a3c23aa\\" CHECK (\\"category\\" IN ('listening', 'reading', 'writing', 'speaking')),\\n  CONSTRAINT \\"skills_code_format_41111c46\\" CHECK (skill_code ~ '^[A-Z][A-Z0-9_]*$')\\n)", "params": [], "description": "create table \\"skills\\""}], "summary": "Creates table \\"skills\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"skills\\""], "description": "ensure table \\"skills\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"skills\\""], "description": "verify table \\"skills\\" exists"}], "operationClass": "additive"}, {"id": "table.user_skill_mastery", "label": "Create table \\"user_skill_mastery\\"", "target": {"id": "postgres", "details": {"name": "user_skill_mastery", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"user_skill_mastery\\" (\\n  \\"mastery_prob\\" float8 NOT NULL,\\n  \\"observations\\" int4 DEFAULT 0 NOT NULL,\\n  \\"skill_id\\" int4 NOT NULL,\\n  \\"updated_at\\" timestamptz NOT NULL,\\n  \\"user_id\\" int4 NOT NULL,\\n  PRIMARY KEY (\\"user_id\\", \\"skill_id\\"),\\n  CONSTRAINT \\"user_skill_mastery_prob_range_03ef29df\\" CHECK (mastery_prob BETWEEN 0 AND 1)\\n)", "params": [], "description": "create table \\"user_skill_mastery\\""}], "summary": "Creates table \\"user_skill_mastery\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"user_skill_mastery\\""], "description": "ensure table \\"user_skill_mastery\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"user_skill_mastery\\""], "description": "verify table \\"user_skill_mastery\\" exists"}], "operationClass": "additive"}, {"id": "table.users", "label": "Create table \\"users\\"", "target": {"id": "postgres", "details": {"name": "users", "schema": "public", "objectType": "table"}}, "execute": [{"sql": "CREATE TABLE \\"public\\".\\"users\\" (\\n  \\"created_at\\" timestamptz NOT NULL,\\n  \\"email\\" character varying(255) NOT NULL,\\n  \\"full_name\\" character varying(255) NOT NULL,\\n  \\"hashed_pass\\" character varying(255) NOT NULL,\\n  \\"is_active\\" bool DEFAULT true NOT NULL,\\n  \\"role\\" text DEFAULT 'learner' NOT NULL,\\n  \\"target_band\\" float8,\\n  \\"updated_at\\" timestamptz NOT NULL,\\n  \\"user_id\\" SERIAL NOT NULL,\\n  PRIMARY KEY (\\"user_id\\"),\\n  CONSTRAINT \\"users_role_check_f28eb4e5\\" CHECK (\\"role\\" IN ('learner', 'instructor', 'admin')),\\n  CONSTRAINT \\"users_target_band_half_steps_cbff5ae5\\" CHECK (target_band IS NULL OR (target_band BETWEEN 0 AND 9 AND target_band * 2 = trunc(target_band * 2)))\\n)", "params": [], "description": "create table \\"users\\""}], "summary": "Creates table \\"users\\"", "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"users\\""], "description": "ensure table \\"users\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"users\\""], "description": "verify table \\"users\\" exists"}], "operationClass": "additive"}, {"id": "unique.question_responses.question_responses_attempt_id_question_id_key", "label": "Add unique constraint on \\"question_responses\\" (attempt_id, question_id)", "target": {"id": "postgres", "details": {"name": "question_responses_attempt_id_question_id_key", "table": "question_responses", "schema": "public", "objectType": "unique"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"question_responses\\" ADD CONSTRAINT \\"question_responses_attempt_id_question_id_key\\" UNIQUE (\\"attempt_id\\", \\"question_id\\")", "description": "add unique constraint \\"question_responses_attempt_id_question_id_key\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_responses_attempt_id_question_id_key", "public", "\\"public\\".\\"question_responses\\""], "description": "ensure constraint \\"question_responses_attempt_id_question_id_key\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_responses_attempt_id_question_id_key", "public", "\\"public\\".\\"question_responses\\""], "description": "verify constraint \\"question_responses_attempt_id_question_id_key\\" exists"}], "operationClass": "additive"}, {"id": "unique.question_responses.question_responses_attempt_id_attempt_order_key", "label": "Add unique constraint on \\"question_responses\\" (attempt_id, attempt_order)", "target": {"id": "postgres", "details": {"name": "question_responses_attempt_id_attempt_order_key", "table": "question_responses", "schema": "public", "objectType": "unique"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"question_responses\\" ADD CONSTRAINT \\"question_responses_attempt_id_attempt_order_key\\" UNIQUE (\\"attempt_id\\", \\"attempt_order\\")", "description": "add unique constraint \\"question_responses_attempt_id_attempt_order_key\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_responses_attempt_id_attempt_order_key", "public", "\\"public\\".\\"question_responses\\""], "description": "ensure constraint \\"question_responses_attempt_id_attempt_order_key\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_responses_attempt_id_attempt_order_key", "public", "\\"public\\".\\"question_responses\\""], "description": "verify constraint \\"question_responses_attempt_id_attempt_order_key\\" exists"}], "operationClass": "additive"}, {"id": "unique.skills.skills_skill_code_key", "label": "Add unique constraint on \\"skills\\" (skill_code)", "target": {"id": "postgres", "details": {"name": "skills_skill_code_key", "table": "skills", "schema": "public", "objectType": "unique"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"skills\\" ADD CONSTRAINT \\"skills_skill_code_key\\" UNIQUE (\\"skill_code\\")", "description": "add unique constraint \\"skills_skill_code_key\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["skills_skill_code_key", "public", "\\"public\\".\\"skills\\""], "description": "ensure constraint \\"skills_skill_code_key\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["skills_skill_code_key", "public", "\\"public\\".\\"skills\\""], "description": "verify constraint \\"skills_skill_code_key\\" exists"}], "operationClass": "additive"}, {"id": "unique.users.users_email_key", "label": "Add unique constraint on \\"users\\" (email)", "target": {"id": "postgres", "details": {"name": "users_email_key", "table": "users", "schema": "public", "objectType": "unique"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"users\\" ADD CONSTRAINT \\"users_email_key\\" UNIQUE (\\"email\\")", "description": "add unique constraint \\"users_email_key\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["users_email_key", "public", "\\"public\\".\\"users\\""], "description": "ensure constraint \\"users_email_key\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["users_email_key", "public", "\\"public\\".\\"users\\""], "description": "verify constraint \\"users_email_key\\" exists"}], "operationClass": "additive"}, {"id": "index.courses.courses_instructor_id_idx_50db9bd8", "label": "Create index \\"courses_instructor_id_idx_50db9bd8\\" on \\"courses\\"", "target": {"id": "postgres", "details": {"name": "courses_instructor_id_idx_50db9bd8", "table": "courses", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"courses_instructor_id_idx_50db9bd8\\" ON \\"public\\".\\"courses\\" (\\"instructor_id\\")", "params": [], "description": "create index \\"courses_instructor_id_idx_50db9bd8\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"courses_instructor_id_idx_50db9bd8\\""], "description": "ensure index \\"courses_instructor_id_idx_50db9bd8\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"courses_instructor_id_idx_50db9bd8\\""], "description": "verify index \\"courses_instructor_id_idx_50db9bd8\\" exists"}], "operationClass": "additive"}, {"id": "index.courses.courses_reviewed_by_id_idx_660e1779", "label": "Create index \\"courses_reviewed_by_id_idx_660e1779\\" on \\"courses\\"", "target": {"id": "postgres", "details": {"name": "courses_reviewed_by_id_idx_660e1779", "table": "courses", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"courses_reviewed_by_id_idx_660e1779\\" ON \\"public\\".\\"courses\\" (\\"reviewed_by_id\\")", "params": [], "description": "create index \\"courses_reviewed_by_id_idx_660e1779\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"courses_reviewed_by_id_idx_660e1779\\""], "description": "ensure index \\"courses_reviewed_by_id_idx_660e1779\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"courses_reviewed_by_id_idx_660e1779\\""], "description": "verify index \\"courses_reviewed_by_id_idx_660e1779\\" exists"}], "operationClass": "additive"}, {"id": "index.courses.courses_status_idx_e98638ab", "label": "Create index \\"courses_status_idx_e98638ab\\" on \\"courses\\"", "target": {"id": "postgres", "details": {"name": "courses_status_idx_e98638ab", "table": "courses", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"courses_status_idx_e98638ab\\" ON \\"public\\".\\"courses\\" (\\"status\\")", "params": [], "description": "create index \\"courses_status_idx_e98638ab\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"courses_status_idx_e98638ab\\""], "description": "ensure index \\"courses_status_idx_e98638ab\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"courses_status_idx_e98638ab\\""], "description": "verify index \\"courses_status_idx_e98638ab\\" exists"}], "operationClass": "additive"}, {"id": "index.enrollments.enrollments_course_id_idx_297aaf4e", "label": "Create index \\"enrollments_course_id_idx_297aaf4e\\" on \\"enrollments\\"", "target": {"id": "postgres", "details": {"name": "enrollments_course_id_idx_297aaf4e", "table": "enrollments", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"enrollments_course_id_idx_297aaf4e\\" ON \\"public\\".\\"enrollments\\" (\\"course_id\\")", "params": [], "description": "create index \\"enrollments_course_id_idx_297aaf4e\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"enrollments_course_id_idx_297aaf4e\\""], "description": "ensure index \\"enrollments_course_id_idx_297aaf4e\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"enrollments_course_id_idx_297aaf4e\\""], "description": "verify index \\"enrollments_course_id_idx_297aaf4e\\" exists"}], "operationClass": "additive"}, {"id": "index.lesson_progress.lesson_progress_lesson_id_idx_0ab04b1c", "label": "Create index \\"lesson_progress_lesson_id_idx_0ab04b1c\\" on \\"lesson_progress\\"", "target": {"id": "postgres", "details": {"name": "lesson_progress_lesson_id_idx_0ab04b1c", "table": "lesson_progress", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"lesson_progress_lesson_id_idx_0ab04b1c\\" ON \\"public\\".\\"lesson_progress\\" (\\"lesson_id\\")", "params": [], "description": "create index \\"lesson_progress_lesson_id_idx_0ab04b1c\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"lesson_progress_lesson_id_idx_0ab04b1c\\""], "description": "ensure index \\"lesson_progress_lesson_id_idx_0ab04b1c\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"lesson_progress_lesson_id_idx_0ab04b1c\\""], "description": "verify index \\"lesson_progress_lesson_id_idx_0ab04b1c\\" exists"}], "operationClass": "additive"}, {"id": "index.lesson_skills.lesson_skills_skill_id_idx_676c8389", "label": "Create index \\"lesson_skills_skill_id_idx_676c8389\\" on \\"lesson_skills\\"", "target": {"id": "postgres", "details": {"name": "lesson_skills_skill_id_idx_676c8389", "table": "lesson_skills", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"lesson_skills_skill_id_idx_676c8389\\" ON \\"public\\".\\"lesson_skills\\" (\\"skill_id\\")", "params": [], "description": "create index \\"lesson_skills_skill_id_idx_676c8389\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"lesson_skills_skill_id_idx_676c8389\\""], "description": "ensure index \\"lesson_skills_skill_id_idx_676c8389\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"lesson_skills_skill_id_idx_676c8389\\""], "description": "verify index \\"lesson_skills_skill_id_idx_676c8389\\" exists"}], "operationClass": "additive"}, {"id": "index.lessons.lessons_course_id_order_index_idx_5402b12d", "label": "Create index \\"lessons_course_id_order_index_idx_5402b12d\\" on \\"lessons\\"", "target": {"id": "postgres", "details": {"name": "lessons_course_id_order_index_idx_5402b12d", "table": "lessons", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"lessons_course_id_order_index_idx_5402b12d\\" ON \\"public\\".\\"lessons\\" (\\"course_id\\", \\"order_index\\")", "params": [], "description": "create index \\"lessons_course_id_order_index_idx_5402b12d\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"lessons_course_id_order_index_idx_5402b12d\\""], "description": "ensure index \\"lessons_course_id_order_index_idx_5402b12d\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"lessons_course_id_order_index_idx_5402b12d\\""], "description": "verify index \\"lessons_course_id_order_index_idx_5402b12d\\" exists"}], "operationClass": "additive"}, {"id": "index.passages_media.passages_media_created_by_id_idx_2b1d9a03", "label": "Create index \\"passages_media_created_by_id_idx_2b1d9a03\\" on \\"passages_media\\"", "target": {"id": "postgres", "details": {"name": "passages_media_created_by_id_idx_2b1d9a03", "table": "passages_media", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"passages_media_created_by_id_idx_2b1d9a03\\" ON \\"public\\".\\"passages_media\\" (\\"created_by_id\\")", "params": [], "description": "create index \\"passages_media_created_by_id_idx_2b1d9a03\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"passages_media_created_by_id_idx_2b1d9a03\\""], "description": "ensure index \\"passages_media_created_by_id_idx_2b1d9a03\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"passages_media_created_by_id_idx_2b1d9a03\\""], "description": "verify index \\"passages_media_created_by_id_idx_2b1d9a03\\" exists"}], "operationClass": "additive"}, {"id": "index.passages_media.passages_media_lesson_id_order_index_idx_f5ec59dc", "label": "Create index \\"passages_media_lesson_id_order_index_idx_f5ec59dc\\" on \\"passages_media\\"", "target": {"id": "postgres", "details": {"name": "passages_media_lesson_id_order_index_idx_f5ec59dc", "table": "passages_media", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"passages_media_lesson_id_order_index_idx_f5ec59dc\\" ON \\"public\\".\\"passages_media\\" (\\"lesson_id\\", \\"order_index\\")", "params": [], "description": "create index \\"passages_media_lesson_id_order_index_idx_f5ec59dc\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"passages_media_lesson_id_order_index_idx_f5ec59dc\\""], "description": "ensure index \\"passages_media_lesson_id_order_index_idx_f5ec59dc\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"passages_media_lesson_id_order_index_idx_f5ec59dc\\""], "description": "verify index \\"passages_media_lesson_id_order_index_idx_f5ec59dc\\" exists"}], "operationClass": "additive"}, {"id": "index.question_responses.question_responses_question_id_idx_fcfb223c", "label": "Create index \\"question_responses_question_id_idx_fcfb223c\\" on \\"question_responses\\"", "target": {"id": "postgres", "details": {"name": "question_responses_question_id_idx_fcfb223c", "table": "question_responses", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"question_responses_question_id_idx_fcfb223c\\" ON \\"public\\".\\"question_responses\\" (\\"question_id\\")", "params": [], "description": "create index \\"question_responses_question_id_idx_fcfb223c\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"question_responses_question_id_idx_fcfb223c\\""], "description": "ensure index \\"question_responses_question_id_idx_fcfb223c\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"question_responses_question_id_idx_fcfb223c\\""], "description": "verify index \\"question_responses_question_id_idx_fcfb223c\\" exists"}], "operationClass": "additive"}, {"id": "index.question_responses.question_responses_user_answer_gin_367f4d44", "label": "Create index \\"question_responses_user_answer_gin_367f4d44\\" on \\"question_responses\\"", "target": {"id": "postgres", "details": {"name": "question_responses_user_answer_gin_367f4d44", "table": "question_responses", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"question_responses_user_answer_gin_367f4d44\\" ON \\"public\\".\\"question_responses\\" USING \\"gin\\" (\\"user_answer\\")", "params": [], "description": "create index \\"question_responses_user_answer_gin_367f4d44\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"question_responses_user_answer_gin_367f4d44\\""], "description": "ensure index \\"question_responses_user_answer_gin_367f4d44\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"question_responses_user_answer_gin_367f4d44\\""], "description": "verify index \\"question_responses_user_answer_gin_367f4d44\\" exists"}], "operationClass": "additive"}, {"id": "index.question_skills.question_skills_skill_id_idx_676c8389", "label": "Create index \\"question_skills_skill_id_idx_676c8389\\" on \\"question_skills\\"", "target": {"id": "postgres", "details": {"name": "question_skills_skill_id_idx_676c8389", "table": "question_skills", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"question_skills_skill_id_idx_676c8389\\" ON \\"public\\".\\"question_skills\\" (\\"skill_id\\")", "params": [], "description": "create index \\"question_skills_skill_id_idx_676c8389\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"question_skills_skill_id_idx_676c8389\\""], "description": "ensure index \\"question_skills_skill_id_idx_676c8389\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"question_skills_skill_id_idx_676c8389\\""], "description": "verify index \\"question_skills_skill_id_idx_676c8389\\" exists"}], "operationClass": "additive"}, {"id": "index.questions.questions_created_by_id_idx_2b1d9a03", "label": "Create index \\"questions_created_by_id_idx_2b1d9a03\\" on \\"questions\\"", "target": {"id": "postgres", "details": {"name": "questions_created_by_id_idx_2b1d9a03", "table": "questions", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"questions_created_by_id_idx_2b1d9a03\\" ON \\"public\\".\\"questions\\" (\\"created_by_id\\")", "params": [], "description": "create index \\"questions_created_by_id_idx_2b1d9a03\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"questions_created_by_id_idx_2b1d9a03\\""], "description": "ensure index \\"questions_created_by_id_idx_2b1d9a03\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"questions_created_by_id_idx_2b1d9a03\\""], "description": "verify index \\"questions_created_by_id_idx_2b1d9a03\\" exists"}], "operationClass": "additive"}, {"id": "index.questions.questions_passage_id_idx_732b1381", "label": "Create index \\"questions_passage_id_idx_732b1381\\" on \\"questions\\"", "target": {"id": "postgres", "details": {"name": "questions_passage_id_idx_732b1381", "table": "questions", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"questions_passage_id_idx_732b1381\\" ON \\"public\\".\\"questions\\" (\\"passage_id\\")", "params": [], "description": "create index \\"questions_passage_id_idx_732b1381\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"questions_passage_id_idx_732b1381\\""], "description": "ensure index \\"questions_passage_id_idx_732b1381\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"questions_passage_id_idx_732b1381\\""], "description": "verify index \\"questions_passage_id_idx_732b1381\\" exists"}], "operationClass": "additive"}, {"id": "index.quiz_attempts.quiz_attempts_one_open_e8405198", "label": "Create index \\"quiz_attempts_one_open_e8405198\\" on \\"quiz_attempts\\"", "target": {"id": "postgres", "details": {"name": "quiz_attempts_one_open_e8405198", "table": "quiz_attempts", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE UNIQUE INDEX \\"quiz_attempts_one_open_e8405198\\" ON \\"public\\".\\"quiz_attempts\\" (\\"user_id\\", \\"quiz_id\\") WHERE (completed_at IS NULL)", "params": [], "description": "create index \\"quiz_attempts_one_open_e8405198\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_attempts_one_open_e8405198\\""], "description": "ensure index \\"quiz_attempts_one_open_e8405198\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_attempts_one_open_e8405198\\""], "description": "verify index \\"quiz_attempts_one_open_e8405198\\" exists"}], "operationClass": "additive"}, {"id": "index.quiz_attempts.quiz_attempts_quiz_id_idx_0bcad934", "label": "Create index \\"quiz_attempts_quiz_id_idx_0bcad934\\" on \\"quiz_attempts\\"", "target": {"id": "postgres", "details": {"name": "quiz_attempts_quiz_id_idx_0bcad934", "table": "quiz_attempts", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"quiz_attempts_quiz_id_idx_0bcad934\\" ON \\"public\\".\\"quiz_attempts\\" (\\"quiz_id\\")", "params": [], "description": "create index \\"quiz_attempts_quiz_id_idx_0bcad934\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_attempts_quiz_id_idx_0bcad934\\""], "description": "ensure index \\"quiz_attempts_quiz_id_idx_0bcad934\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_attempts_quiz_id_idx_0bcad934\\""], "description": "verify index \\"quiz_attempts_quiz_id_idx_0bcad934\\" exists"}], "operationClass": "additive"}, {"id": "index.quiz_attempts.quiz_attempts_user_id_quiz_id_idx_0b8f4336", "label": "Create index \\"quiz_attempts_user_id_quiz_id_idx_0b8f4336\\" on \\"quiz_attempts\\"", "target": {"id": "postgres", "details": {"name": "quiz_attempts_user_id_quiz_id_idx_0b8f4336", "table": "quiz_attempts", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"quiz_attempts_user_id_quiz_id_idx_0b8f4336\\" ON \\"public\\".\\"quiz_attempts\\" (\\"user_id\\", \\"quiz_id\\")", "params": [], "description": "create index \\"quiz_attempts_user_id_quiz_id_idx_0b8f4336\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_attempts_user_id_quiz_id_idx_0b8f4336\\""], "description": "ensure index \\"quiz_attempts_user_id_quiz_id_idx_0b8f4336\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_attempts_user_id_quiz_id_idx_0b8f4336\\""], "description": "verify index \\"quiz_attempts_user_id_quiz_id_idx_0b8f4336\\" exists"}], "operationClass": "additive"}, {"id": "index.quiz_questions.quiz_questions_question_id_idx_fcfb223c", "label": "Create index \\"quiz_questions_question_id_idx_fcfb223c\\" on \\"quiz_questions\\"", "target": {"id": "postgres", "details": {"name": "quiz_questions_question_id_idx_fcfb223c", "table": "quiz_questions", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"quiz_questions_question_id_idx_fcfb223c\\" ON \\"public\\".\\"quiz_questions\\" (\\"question_id\\")", "params": [], "description": "create index \\"quiz_questions_question_id_idx_fcfb223c\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_questions_question_id_idx_fcfb223c\\""], "description": "ensure index \\"quiz_questions_question_id_idx_fcfb223c\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"quiz_questions_question_id_idx_fcfb223c\\""], "description": "verify index \\"quiz_questions_question_id_idx_fcfb223c\\" exists"}], "operationClass": "additive"}, {"id": "index.quizzes.quizzes_created_by_id_idx_2b1d9a03", "label": "Create index \\"quizzes_created_by_id_idx_2b1d9a03\\" on \\"quizzes\\"", "target": {"id": "postgres", "details": {"name": "quizzes_created_by_id_idx_2b1d9a03", "table": "quizzes", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"quizzes_created_by_id_idx_2b1d9a03\\" ON \\"public\\".\\"quizzes\\" (\\"created_by_id\\")", "params": [], "description": "create index \\"quizzes_created_by_id_idx_2b1d9a03\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"quizzes_created_by_id_idx_2b1d9a03\\""], "description": "ensure index \\"quizzes_created_by_id_idx_2b1d9a03\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"quizzes_created_by_id_idx_2b1d9a03\\""], "description": "verify index \\"quizzes_created_by_id_idx_2b1d9a03\\" exists"}], "operationClass": "additive"}, {"id": "index.quizzes.quizzes_lesson_id_idx_0ab04b1c", "label": "Create index \\"quizzes_lesson_id_idx_0ab04b1c\\" on \\"quizzes\\"", "target": {"id": "postgres", "details": {"name": "quizzes_lesson_id_idx_0ab04b1c", "table": "quizzes", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"quizzes_lesson_id_idx_0ab04b1c\\" ON \\"public\\".\\"quizzes\\" (\\"lesson_id\\")", "params": [], "description": "create index \\"quizzes_lesson_id_idx_0ab04b1c\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"quizzes_lesson_id_idx_0ab04b1c\\""], "description": "ensure index \\"quizzes_lesson_id_idx_0ab04b1c\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"quizzes_lesson_id_idx_0ab04b1c\\""], "description": "verify index \\"quizzes_lesson_id_idx_0ab04b1c\\" exists"}], "operationClass": "additive"}, {"id": "index.quizzes.quizzes_single_diagnostic_a8c7f9b1", "label": "Create index \\"quizzes_single_diagnostic_a8c7f9b1\\" on \\"quizzes\\"", "target": {"id": "postgres", "details": {"name": "quizzes_single_diagnostic_a8c7f9b1", "table": "quizzes", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE UNIQUE INDEX \\"quizzes_single_diagnostic_a8c7f9b1\\" ON \\"public\\".\\"quizzes\\" (\\"kind\\") WHERE (kind = 'diagnostic')", "params": [], "description": "create index \\"quizzes_single_diagnostic_a8c7f9b1\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"quizzes_single_diagnostic_a8c7f9b1\\""], "description": "ensure index \\"quizzes_single_diagnostic_a8c7f9b1\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"quizzes_single_diagnostic_a8c7f9b1\\""], "description": "verify index \\"quizzes_single_diagnostic_a8c7f9b1\\" exists"}], "operationClass": "additive"}, {"id": "index.recommendations.recommendations_lesson_id_idx_0ab04b1c", "label": "Create index \\"recommendations_lesson_id_idx_0ab04b1c\\" on \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations_lesson_id_idx_0ab04b1c", "table": "recommendations", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"recommendations_lesson_id_idx_0ab04b1c\\" ON \\"public\\".\\"recommendations\\" (\\"lesson_id\\")", "params": [], "description": "create index \\"recommendations_lesson_id_idx_0ab04b1c\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations_lesson_id_idx_0ab04b1c\\""], "description": "ensure index \\"recommendations_lesson_id_idx_0ab04b1c\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations_lesson_id_idx_0ab04b1c\\""], "description": "verify index \\"recommendations_lesson_id_idx_0ab04b1c\\" exists"}], "operationClass": "additive"}, {"id": "index.recommendations.recommendations_quiz_id_idx_0bcad934", "label": "Create index \\"recommendations_quiz_id_idx_0bcad934\\" on \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations_quiz_id_idx_0bcad934", "table": "recommendations", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"recommendations_quiz_id_idx_0bcad934\\" ON \\"public\\".\\"recommendations\\" (\\"quiz_id\\")", "params": [], "description": "create index \\"recommendations_quiz_id_idx_0bcad934\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations_quiz_id_idx_0bcad934\\""], "description": "ensure index \\"recommendations_quiz_id_idx_0bcad934\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations_quiz_id_idx_0bcad934\\""], "description": "verify index \\"recommendations_quiz_id_idx_0bcad934\\" exists"}], "operationClass": "additive"}, {"id": "index.recommendations.recommendations_skill_id_idx_676c8389", "label": "Create index \\"recommendations_skill_id_idx_676c8389\\" on \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations_skill_id_idx_676c8389", "table": "recommendations", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"recommendations_skill_id_idx_676c8389\\" ON \\"public\\".\\"recommendations\\" (\\"skill_id\\")", "params": [], "description": "create index \\"recommendations_skill_id_idx_676c8389\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations_skill_id_idx_676c8389\\""], "description": "ensure index \\"recommendations_skill_id_idx_676c8389\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations_skill_id_idx_676c8389\\""], "description": "verify index \\"recommendations_skill_id_idx_676c8389\\" exists"}], "operationClass": "additive"}, {"id": "index.recommendations.recommendations_source_attempt_id_idx_c1e7bc0d", "label": "Create index \\"recommendations_source_attempt_id_idx_c1e7bc0d\\" on \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations_source_attempt_id_idx_c1e7bc0d", "table": "recommendations", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"recommendations_source_attempt_id_idx_c1e7bc0d\\" ON \\"public\\".\\"recommendations\\" (\\"source_attempt_id\\")", "params": [], "description": "create index \\"recommendations_source_attempt_id_idx_c1e7bc0d\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations_source_attempt_id_idx_c1e7bc0d\\""], "description": "ensure index \\"recommendations_source_attempt_id_idx_c1e7bc0d\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations_source_attempt_id_idx_c1e7bc0d\\""], "description": "verify index \\"recommendations_source_attempt_id_idx_c1e7bc0d\\" exists"}], "operationClass": "additive"}, {"id": "index.recommendations.recommendations_user_id_created_at_idx_b562028f", "label": "Create index \\"recommendations_user_id_created_at_idx_b562028f\\" on \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations_user_id_created_at_idx_b562028f", "table": "recommendations", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"recommendations_user_id_created_at_idx_b562028f\\" ON \\"public\\".\\"recommendations\\" (\\"user_id\\", \\"created_at\\")", "params": [], "description": "create index \\"recommendations_user_id_created_at_idx_b562028f\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations_user_id_created_at_idx_b562028f\\""], "description": "ensure index \\"recommendations_user_id_created_at_idx_b562028f\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"recommendations_user_id_created_at_idx_b562028f\\""], "description": "verify index \\"recommendations_user_id_created_at_idx_b562028f\\" exists"}], "operationClass": "additive"}, {"id": "index.user_skill_mastery.user_skill_mastery_skill_id_idx_676c8389", "label": "Create index \\"user_skill_mastery_skill_id_idx_676c8389\\" on \\"user_skill_mastery\\"", "target": {"id": "postgres", "details": {"name": "user_skill_mastery_skill_id_idx_676c8389", "table": "user_skill_mastery", "schema": "public", "objectType": "index"}}, "execute": [{"sql": "CREATE INDEX \\"user_skill_mastery_skill_id_idx_676c8389\\" ON \\"public\\".\\"user_skill_mastery\\" (\\"skill_id\\")", "params": [], "description": "create index \\"user_skill_mastery_skill_id_idx_676c8389\\""}], "precheck": [{"sql": "SELECT (to_regclass($1)) IS NULL AS \\"result\\"", "params": ["\\"public\\".\\"user_skill_mastery_skill_id_idx_676c8389\\""], "description": "ensure index \\"user_skill_mastery_skill_id_idx_676c8389\\" does not exist"}], "postcheck": [{"sql": "SELECT (to_regclass($1)) IS NOT NULL AS \\"result\\"", "params": ["\\"public\\".\\"user_skill_mastery_skill_id_idx_676c8389\\""], "description": "verify index \\"user_skill_mastery_skill_id_idx_676c8389\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.courses.courses_instructor_id_fkey", "label": "Add foreign key \\"courses_instructor_id_fkey\\" on \\"courses\\"", "target": {"id": "postgres", "details": {"name": "courses_instructor_id_fkey", "table": "courses", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"courses\\"\\nADD CONSTRAINT \\"courses_instructor_id_fkey\\"\\nFOREIGN KEY (\\"instructor_id\\")\\nREFERENCES \\"public\\".\\"users\\" (\\"user_id\\")", "description": "add FK \\"courses_instructor_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["courses_instructor_id_fkey", "public", "\\"public\\".\\"courses\\""], "description": "ensure FK \\"courses_instructor_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["courses_instructor_id_fkey", "public", "\\"public\\".\\"courses\\""], "description": "verify FK \\"courses_instructor_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.courses.courses_reviewed_by_id_fkey", "label": "Add foreign key \\"courses_reviewed_by_id_fkey\\" on \\"courses\\"", "target": {"id": "postgres", "details": {"name": "courses_reviewed_by_id_fkey", "table": "courses", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"courses\\"\\nADD CONSTRAINT \\"courses_reviewed_by_id_fkey\\"\\nFOREIGN KEY (\\"reviewed_by_id\\")\\nREFERENCES \\"public\\".\\"users\\" (\\"user_id\\")\\nON DELETE SET NULL", "description": "add FK \\"courses_reviewed_by_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["courses_reviewed_by_id_fkey", "public", "\\"public\\".\\"courses\\""], "description": "ensure FK \\"courses_reviewed_by_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["courses_reviewed_by_id_fkey", "public", "\\"public\\".\\"courses\\""], "description": "verify FK \\"courses_reviewed_by_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.enrollments.enrollments_user_id_fkey", "label": "Add foreign key \\"enrollments_user_id_fkey\\" on \\"enrollments\\"", "target": {"id": "postgres", "details": {"name": "enrollments_user_id_fkey", "table": "enrollments", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"enrollments\\"\\nADD CONSTRAINT \\"enrollments_user_id_fkey\\"\\nFOREIGN KEY (\\"user_id\\")\\nREFERENCES \\"public\\".\\"users\\" (\\"user_id\\")\\nON DELETE CASCADE", "description": "add FK \\"enrollments_user_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["enrollments_user_id_fkey", "public", "\\"public\\".\\"enrollments\\""], "description": "ensure FK \\"enrollments_user_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["enrollments_user_id_fkey", "public", "\\"public\\".\\"enrollments\\""], "description": "verify FK \\"enrollments_user_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.enrollments.enrollments_course_id_fkey", "label": "Add foreign key \\"enrollments_course_id_fkey\\" on \\"enrollments\\"", "target": {"id": "postgres", "details": {"name": "enrollments_course_id_fkey", "table": "enrollments", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"enrollments\\"\\nADD CONSTRAINT \\"enrollments_course_id_fkey\\"\\nFOREIGN KEY (\\"course_id\\")\\nREFERENCES \\"public\\".\\"courses\\" (\\"course_id\\")\\nON DELETE CASCADE", "description": "add FK \\"enrollments_course_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["enrollments_course_id_fkey", "public", "\\"public\\".\\"enrollments\\""], "description": "ensure FK \\"enrollments_course_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["enrollments_course_id_fkey", "public", "\\"public\\".\\"enrollments\\""], "description": "verify FK \\"enrollments_course_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.lesson_progress.lesson_progress_user_id_fkey", "label": "Add foreign key \\"lesson_progress_user_id_fkey\\" on \\"lesson_progress\\"", "target": {"id": "postgres", "details": {"name": "lesson_progress_user_id_fkey", "table": "lesson_progress", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"lesson_progress\\"\\nADD CONSTRAINT \\"lesson_progress_user_id_fkey\\"\\nFOREIGN KEY (\\"user_id\\")\\nREFERENCES \\"public\\".\\"users\\" (\\"user_id\\")\\nON DELETE CASCADE", "description": "add FK \\"lesson_progress_user_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["lesson_progress_user_id_fkey", "public", "\\"public\\".\\"lesson_progress\\""], "description": "ensure FK \\"lesson_progress_user_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["lesson_progress_user_id_fkey", "public", "\\"public\\".\\"lesson_progress\\""], "description": "verify FK \\"lesson_progress_user_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.lesson_progress.lesson_progress_lesson_id_fkey", "label": "Add foreign key \\"lesson_progress_lesson_id_fkey\\" on \\"lesson_progress\\"", "target": {"id": "postgres", "details": {"name": "lesson_progress_lesson_id_fkey", "table": "lesson_progress", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"lesson_progress\\"\\nADD CONSTRAINT \\"lesson_progress_lesson_id_fkey\\"\\nFOREIGN KEY (\\"lesson_id\\")\\nREFERENCES \\"public\\".\\"lessons\\" (\\"lesson_id\\")\\nON DELETE CASCADE", "description": "add FK \\"lesson_progress_lesson_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["lesson_progress_lesson_id_fkey", "public", "\\"public\\".\\"lesson_progress\\""], "description": "ensure FK \\"lesson_progress_lesson_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["lesson_progress_lesson_id_fkey", "public", "\\"public\\".\\"lesson_progress\\""], "description": "verify FK \\"lesson_progress_lesson_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.lesson_skills.lesson_skills_lesson_id_fkey", "label": "Add foreign key \\"lesson_skills_lesson_id_fkey\\" on \\"lesson_skills\\"", "target": {"id": "postgres", "details": {"name": "lesson_skills_lesson_id_fkey", "table": "lesson_skills", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"lesson_skills\\"\\nADD CONSTRAINT \\"lesson_skills_lesson_id_fkey\\"\\nFOREIGN KEY (\\"lesson_id\\")\\nREFERENCES \\"public\\".\\"lessons\\" (\\"lesson_id\\")\\nON DELETE CASCADE", "description": "add FK \\"lesson_skills_lesson_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["lesson_skills_lesson_id_fkey", "public", "\\"public\\".\\"lesson_skills\\""], "description": "ensure FK \\"lesson_skills_lesson_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["lesson_skills_lesson_id_fkey", "public", "\\"public\\".\\"lesson_skills\\""], "description": "verify FK \\"lesson_skills_lesson_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.lesson_skills.lesson_skills_skill_id_fkey", "label": "Add foreign key \\"lesson_skills_skill_id_fkey\\" on \\"lesson_skills\\"", "target": {"id": "postgres", "details": {"name": "lesson_skills_skill_id_fkey", "table": "lesson_skills", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"lesson_skills\\"\\nADD CONSTRAINT \\"lesson_skills_skill_id_fkey\\"\\nFOREIGN KEY (\\"skill_id\\")\\nREFERENCES \\"public\\".\\"skills\\" (\\"skill_id\\")", "description": "add FK \\"lesson_skills_skill_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["lesson_skills_skill_id_fkey", "public", "\\"public\\".\\"lesson_skills\\""], "description": "ensure FK \\"lesson_skills_skill_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["lesson_skills_skill_id_fkey", "public", "\\"public\\".\\"lesson_skills\\""], "description": "verify FK \\"lesson_skills_skill_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.lessons.lessons_course_id_fkey", "label": "Add foreign key \\"lessons_course_id_fkey\\" on \\"lessons\\"", "target": {"id": "postgres", "details": {"name": "lessons_course_id_fkey", "table": "lessons", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"lessons\\"\\nADD CONSTRAINT \\"lessons_course_id_fkey\\"\\nFOREIGN KEY (\\"course_id\\")\\nREFERENCES \\"public\\".\\"courses\\" (\\"course_id\\")\\nON DELETE CASCADE", "description": "add FK \\"lessons_course_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["lessons_course_id_fkey", "public", "\\"public\\".\\"lessons\\""], "description": "ensure FK \\"lessons_course_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["lessons_course_id_fkey", "public", "\\"public\\".\\"lessons\\""], "description": "verify FK \\"lessons_course_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.passages_media.passages_media_lesson_id_fkey", "label": "Add foreign key \\"passages_media_lesson_id_fkey\\" on \\"passages_media\\"", "target": {"id": "postgres", "details": {"name": "passages_media_lesson_id_fkey", "table": "passages_media", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"passages_media\\"\\nADD CONSTRAINT \\"passages_media_lesson_id_fkey\\"\\nFOREIGN KEY (\\"lesson_id\\")\\nREFERENCES \\"public\\".\\"lessons\\" (\\"lesson_id\\")\\nON DELETE CASCADE", "description": "add FK \\"passages_media_lesson_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["passages_media_lesson_id_fkey", "public", "\\"public\\".\\"passages_media\\""], "description": "ensure FK \\"passages_media_lesson_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["passages_media_lesson_id_fkey", "public", "\\"public\\".\\"passages_media\\""], "description": "verify FK \\"passages_media_lesson_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.passages_media.passages_media_created_by_id_fkey", "label": "Add foreign key \\"passages_media_created_by_id_fkey\\" on \\"passages_media\\"", "target": {"id": "postgres", "details": {"name": "passages_media_created_by_id_fkey", "table": "passages_media", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"passages_media\\"\\nADD CONSTRAINT \\"passages_media_created_by_id_fkey\\"\\nFOREIGN KEY (\\"created_by_id\\")\\nREFERENCES \\"public\\".\\"users\\" (\\"user_id\\")", "description": "add FK \\"passages_media_created_by_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["passages_media_created_by_id_fkey", "public", "\\"public\\".\\"passages_media\\""], "description": "ensure FK \\"passages_media_created_by_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["passages_media_created_by_id_fkey", "public", "\\"public\\".\\"passages_media\\""], "description": "verify FK \\"passages_media_created_by_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.question_responses.question_responses_attempt_id_fkey", "label": "Add foreign key \\"question_responses_attempt_id_fkey\\" on \\"question_responses\\"", "target": {"id": "postgres", "details": {"name": "question_responses_attempt_id_fkey", "table": "question_responses", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"question_responses\\"\\nADD CONSTRAINT \\"question_responses_attempt_id_fkey\\"\\nFOREIGN KEY (\\"attempt_id\\")\\nREFERENCES \\"public\\".\\"quiz_attempts\\" (\\"attempt_id\\")\\nON DELETE CASCADE", "description": "add FK \\"question_responses_attempt_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_responses_attempt_id_fkey", "public", "\\"public\\".\\"question_responses\\""], "description": "ensure FK \\"question_responses_attempt_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_responses_attempt_id_fkey", "public", "\\"public\\".\\"question_responses\\""], "description": "verify FK \\"question_responses_attempt_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.question_responses.question_responses_question_id_fkey", "label": "Add foreign key \\"question_responses_question_id_fkey\\" on \\"question_responses\\"", "target": {"id": "postgres", "details": {"name": "question_responses_question_id_fkey", "table": "question_responses", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"question_responses\\"\\nADD CONSTRAINT \\"question_responses_question_id_fkey\\"\\nFOREIGN KEY (\\"question_id\\")\\nREFERENCES \\"public\\".\\"questions\\" (\\"question_id\\")", "description": "add FK \\"question_responses_question_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_responses_question_id_fkey", "public", "\\"public\\".\\"question_responses\\""], "description": "ensure FK \\"question_responses_question_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_responses_question_id_fkey", "public", "\\"public\\".\\"question_responses\\""], "description": "verify FK \\"question_responses_question_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.question_skills.question_skills_question_id_fkey", "label": "Add foreign key \\"question_skills_question_id_fkey\\" on \\"question_skills\\"", "target": {"id": "postgres", "details": {"name": "question_skills_question_id_fkey", "table": "question_skills", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"question_skills\\"\\nADD CONSTRAINT \\"question_skills_question_id_fkey\\"\\nFOREIGN KEY (\\"question_id\\")\\nREFERENCES \\"public\\".\\"questions\\" (\\"question_id\\")\\nON DELETE CASCADE", "description": "add FK \\"question_skills_question_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_skills_question_id_fkey", "public", "\\"public\\".\\"question_skills\\""], "description": "ensure FK \\"question_skills_question_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_skills_question_id_fkey", "public", "\\"public\\".\\"question_skills\\""], "description": "verify FK \\"question_skills_question_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.question_skills.question_skills_skill_id_fkey", "label": "Add foreign key \\"question_skills_skill_id_fkey\\" on \\"question_skills\\"", "target": {"id": "postgres", "details": {"name": "question_skills_skill_id_fkey", "table": "question_skills", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"question_skills\\"\\nADD CONSTRAINT \\"question_skills_skill_id_fkey\\"\\nFOREIGN KEY (\\"skill_id\\")\\nREFERENCES \\"public\\".\\"skills\\" (\\"skill_id\\")", "description": "add FK \\"question_skills_skill_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_skills_skill_id_fkey", "public", "\\"public\\".\\"question_skills\\""], "description": "ensure FK \\"question_skills_skill_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["question_skills_skill_id_fkey", "public", "\\"public\\".\\"question_skills\\""], "description": "verify FK \\"question_skills_skill_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.questions.questions_passage_id_fkey", "label": "Add foreign key \\"questions_passage_id_fkey\\" on \\"questions\\"", "target": {"id": "postgres", "details": {"name": "questions_passage_id_fkey", "table": "questions", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"questions\\"\\nADD CONSTRAINT \\"questions_passage_id_fkey\\"\\nFOREIGN KEY (\\"passage_id\\")\\nREFERENCES \\"public\\".\\"passages_media\\" (\\"passage_id\\")\\nON DELETE CASCADE", "description": "add FK \\"questions_passage_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["questions_passage_id_fkey", "public", "\\"public\\".\\"questions\\""], "description": "ensure FK \\"questions_passage_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["questions_passage_id_fkey", "public", "\\"public\\".\\"questions\\""], "description": "verify FK \\"questions_passage_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.questions.questions_created_by_id_fkey", "label": "Add foreign key \\"questions_created_by_id_fkey\\" on \\"questions\\"", "target": {"id": "postgres", "details": {"name": "questions_created_by_id_fkey", "table": "questions", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"questions\\"\\nADD CONSTRAINT \\"questions_created_by_id_fkey\\"\\nFOREIGN KEY (\\"created_by_id\\")\\nREFERENCES \\"public\\".\\"users\\" (\\"user_id\\")", "description": "add FK \\"questions_created_by_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["questions_created_by_id_fkey", "public", "\\"public\\".\\"questions\\""], "description": "ensure FK \\"questions_created_by_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["questions_created_by_id_fkey", "public", "\\"public\\".\\"questions\\""], "description": "verify FK \\"questions_created_by_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.quiz_attempts.quiz_attempts_user_id_fkey", "label": "Add foreign key \\"quiz_attempts_user_id_fkey\\" on \\"quiz_attempts\\"", "target": {"id": "postgres", "details": {"name": "quiz_attempts_user_id_fkey", "table": "quiz_attempts", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"quiz_attempts\\"\\nADD CONSTRAINT \\"quiz_attempts_user_id_fkey\\"\\nFOREIGN KEY (\\"user_id\\")\\nREFERENCES \\"public\\".\\"users\\" (\\"user_id\\")\\nON DELETE CASCADE", "description": "add FK \\"quiz_attempts_user_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quiz_attempts_user_id_fkey", "public", "\\"public\\".\\"quiz_attempts\\""], "description": "ensure FK \\"quiz_attempts_user_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quiz_attempts_user_id_fkey", "public", "\\"public\\".\\"quiz_attempts\\""], "description": "verify FK \\"quiz_attempts_user_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.quiz_attempts.quiz_attempts_quiz_id_fkey", "label": "Add foreign key \\"quiz_attempts_quiz_id_fkey\\" on \\"quiz_attempts\\"", "target": {"id": "postgres", "details": {"name": "quiz_attempts_quiz_id_fkey", "table": "quiz_attempts", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"quiz_attempts\\"\\nADD CONSTRAINT \\"quiz_attempts_quiz_id_fkey\\"\\nFOREIGN KEY (\\"quiz_id\\")\\nREFERENCES \\"public\\".\\"quizzes\\" (\\"quiz_id\\")", "description": "add FK \\"quiz_attempts_quiz_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quiz_attempts_quiz_id_fkey", "public", "\\"public\\".\\"quiz_attempts\\""], "description": "ensure FK \\"quiz_attempts_quiz_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quiz_attempts_quiz_id_fkey", "public", "\\"public\\".\\"quiz_attempts\\""], "description": "verify FK \\"quiz_attempts_quiz_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.quiz_questions.quiz_questions_quiz_id_fkey", "label": "Add foreign key \\"quiz_questions_quiz_id_fkey\\" on \\"quiz_questions\\"", "target": {"id": "postgres", "details": {"name": "quiz_questions_quiz_id_fkey", "table": "quiz_questions", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"quiz_questions\\"\\nADD CONSTRAINT \\"quiz_questions_quiz_id_fkey\\"\\nFOREIGN KEY (\\"quiz_id\\")\\nREFERENCES \\"public\\".\\"quizzes\\" (\\"quiz_id\\")\\nON DELETE CASCADE", "description": "add FK \\"quiz_questions_quiz_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quiz_questions_quiz_id_fkey", "public", "\\"public\\".\\"quiz_questions\\""], "description": "ensure FK \\"quiz_questions_quiz_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quiz_questions_quiz_id_fkey", "public", "\\"public\\".\\"quiz_questions\\""], "description": "verify FK \\"quiz_questions_quiz_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.quiz_questions.quiz_questions_question_id_fkey", "label": "Add foreign key \\"quiz_questions_question_id_fkey\\" on \\"quiz_questions\\"", "target": {"id": "postgres", "details": {"name": "quiz_questions_question_id_fkey", "table": "quiz_questions", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"quiz_questions\\"\\nADD CONSTRAINT \\"quiz_questions_question_id_fkey\\"\\nFOREIGN KEY (\\"question_id\\")\\nREFERENCES \\"public\\".\\"questions\\" (\\"question_id\\")\\nON DELETE CASCADE", "description": "add FK \\"quiz_questions_question_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quiz_questions_question_id_fkey", "public", "\\"public\\".\\"quiz_questions\\""], "description": "ensure FK \\"quiz_questions_question_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quiz_questions_question_id_fkey", "public", "\\"public\\".\\"quiz_questions\\""], "description": "verify FK \\"quiz_questions_question_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.quizzes.quizzes_lesson_id_fkey", "label": "Add foreign key \\"quizzes_lesson_id_fkey\\" on \\"quizzes\\"", "target": {"id": "postgres", "details": {"name": "quizzes_lesson_id_fkey", "table": "quizzes", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"quizzes\\"\\nADD CONSTRAINT \\"quizzes_lesson_id_fkey\\"\\nFOREIGN KEY (\\"lesson_id\\")\\nREFERENCES \\"public\\".\\"lessons\\" (\\"lesson_id\\")\\nON DELETE CASCADE", "description": "add FK \\"quizzes_lesson_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quizzes_lesson_id_fkey", "public", "\\"public\\".\\"quizzes\\""], "description": "ensure FK \\"quizzes_lesson_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quizzes_lesson_id_fkey", "public", "\\"public\\".\\"quizzes\\""], "description": "verify FK \\"quizzes_lesson_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.quizzes.quizzes_created_by_id_fkey", "label": "Add foreign key \\"quizzes_created_by_id_fkey\\" on \\"quizzes\\"", "target": {"id": "postgres", "details": {"name": "quizzes_created_by_id_fkey", "table": "quizzes", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"quizzes\\"\\nADD CONSTRAINT \\"quizzes_created_by_id_fkey\\"\\nFOREIGN KEY (\\"created_by_id\\")\\nREFERENCES \\"public\\".\\"users\\" (\\"user_id\\")", "description": "add FK \\"quizzes_created_by_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quizzes_created_by_id_fkey", "public", "\\"public\\".\\"quizzes\\""], "description": "ensure FK \\"quizzes_created_by_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["quizzes_created_by_id_fkey", "public", "\\"public\\".\\"quizzes\\""], "description": "verify FK \\"quizzes_created_by_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.recommendations.recommendations_user_id_fkey", "label": "Add foreign key \\"recommendations_user_id_fkey\\" on \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations_user_id_fkey", "table": "recommendations", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"recommendations\\"\\nADD CONSTRAINT \\"recommendations_user_id_fkey\\"\\nFOREIGN KEY (\\"user_id\\")\\nREFERENCES \\"public\\".\\"users\\" (\\"user_id\\")\\nON DELETE CASCADE", "description": "add FK \\"recommendations_user_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["recommendations_user_id_fkey", "public", "\\"public\\".\\"recommendations\\""], "description": "ensure FK \\"recommendations_user_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["recommendations_user_id_fkey", "public", "\\"public\\".\\"recommendations\\""], "description": "verify FK \\"recommendations_user_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.recommendations.recommendations_skill_id_fkey", "label": "Add foreign key \\"recommendations_skill_id_fkey\\" on \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations_skill_id_fkey", "table": "recommendations", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"recommendations\\"\\nADD CONSTRAINT \\"recommendations_skill_id_fkey\\"\\nFOREIGN KEY (\\"skill_id\\")\\nREFERENCES \\"public\\".\\"skills\\" (\\"skill_id\\")", "description": "add FK \\"recommendations_skill_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["recommendations_skill_id_fkey", "public", "\\"public\\".\\"recommendations\\""], "description": "ensure FK \\"recommendations_skill_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["recommendations_skill_id_fkey", "public", "\\"public\\".\\"recommendations\\""], "description": "verify FK \\"recommendations_skill_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.recommendations.recommendations_lesson_id_fkey", "label": "Add foreign key \\"recommendations_lesson_id_fkey\\" on \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations_lesson_id_fkey", "table": "recommendations", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"recommendations\\"\\nADD CONSTRAINT \\"recommendations_lesson_id_fkey\\"\\nFOREIGN KEY (\\"lesson_id\\")\\nREFERENCES \\"public\\".\\"lessons\\" (\\"lesson_id\\")\\nON DELETE CASCADE", "description": "add FK \\"recommendations_lesson_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["recommendations_lesson_id_fkey", "public", "\\"public\\".\\"recommendations\\""], "description": "ensure FK \\"recommendations_lesson_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["recommendations_lesson_id_fkey", "public", "\\"public\\".\\"recommendations\\""], "description": "verify FK \\"recommendations_lesson_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.recommendations.recommendations_quiz_id_fkey", "label": "Add foreign key \\"recommendations_quiz_id_fkey\\" on \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations_quiz_id_fkey", "table": "recommendations", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"recommendations\\"\\nADD CONSTRAINT \\"recommendations_quiz_id_fkey\\"\\nFOREIGN KEY (\\"quiz_id\\")\\nREFERENCES \\"public\\".\\"quizzes\\" (\\"quiz_id\\")\\nON DELETE CASCADE", "description": "add FK \\"recommendations_quiz_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["recommendations_quiz_id_fkey", "public", "\\"public\\".\\"recommendations\\""], "description": "ensure FK \\"recommendations_quiz_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["recommendations_quiz_id_fkey", "public", "\\"public\\".\\"recommendations\\""], "description": "verify FK \\"recommendations_quiz_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.recommendations.recommendations_source_attempt_id_fkey", "label": "Add foreign key \\"recommendations_source_attempt_id_fkey\\" on \\"recommendations\\"", "target": {"id": "postgres", "details": {"name": "recommendations_source_attempt_id_fkey", "table": "recommendations", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"recommendations\\"\\nADD CONSTRAINT \\"recommendations_source_attempt_id_fkey\\"\\nFOREIGN KEY (\\"source_attempt_id\\")\\nREFERENCES \\"public\\".\\"quiz_attempts\\" (\\"attempt_id\\")\\nON DELETE SET NULL", "description": "add FK \\"recommendations_source_attempt_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["recommendations_source_attempt_id_fkey", "public", "\\"public\\".\\"recommendations\\""], "description": "ensure FK \\"recommendations_source_attempt_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["recommendations_source_attempt_id_fkey", "public", "\\"public\\".\\"recommendations\\""], "description": "verify FK \\"recommendations_source_attempt_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.user_skill_mastery.user_skill_mastery_user_id_fkey", "label": "Add foreign key \\"user_skill_mastery_user_id_fkey\\" on \\"user_skill_mastery\\"", "target": {"id": "postgres", "details": {"name": "user_skill_mastery_user_id_fkey", "table": "user_skill_mastery", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"user_skill_mastery\\"\\nADD CONSTRAINT \\"user_skill_mastery_user_id_fkey\\"\\nFOREIGN KEY (\\"user_id\\")\\nREFERENCES \\"public\\".\\"users\\" (\\"user_id\\")\\nON DELETE CASCADE", "description": "add FK \\"user_skill_mastery_user_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["user_skill_mastery_user_id_fkey", "public", "\\"public\\".\\"user_skill_mastery\\""], "description": "ensure FK \\"user_skill_mastery_user_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["user_skill_mastery_user_id_fkey", "public", "\\"public\\".\\"user_skill_mastery\\""], "description": "verify FK \\"user_skill_mastery_user_id_fkey\\" exists"}], "operationClass": "additive"}, {"id": "foreignKey.user_skill_mastery.user_skill_mastery_skill_id_fkey", "label": "Add foreign key \\"user_skill_mastery_skill_id_fkey\\" on \\"user_skill_mastery\\"", "target": {"id": "postgres", "details": {"name": "user_skill_mastery_skill_id_fkey", "table": "user_skill_mastery", "schema": "public", "objectType": "foreignKey"}}, "execute": [{"sql": "ALTER TABLE \\"public\\".\\"user_skill_mastery\\"\\nADD CONSTRAINT \\"user_skill_mastery_skill_id_fkey\\"\\nFOREIGN KEY (\\"skill_id\\")\\nREFERENCES \\"public\\".\\"skills\\" (\\"skill_id\\")", "description": "add FK \\"user_skill_mastery_skill_id_fkey\\""}], "precheck": [{"sql": "SELECT NOT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["user_skill_mastery_skill_id_fkey", "public", "\\"public\\".\\"user_skill_mastery\\""], "description": "ensure FK \\"user_skill_mastery_skill_id_fkey\\" does not exist"}], "postcheck": [{"sql": "SELECT EXISTS (SELECT 1 AS \\"one\\" FROM \\"pg_constraint\\" AS \\"c\\" INNER JOIN \\"pg_namespace\\" AS \\"n\\" ON \\"n\\".\\"oid\\" = \\"c\\".\\"connamespace\\" WHERE (\\"c\\".\\"conname\\" = $1 AND \\"n\\".\\"nspname\\" = $2 AND \\"c\\".\\"conrelid\\" = to_regclass($3))) AS \\"result\\"", "params": ["user_skill_mastery_skill_id_fkey", "public", "\\"public\\".\\"user_skill_mastery\\""], "description": "verify FK \\"user_skill_mastery_skill_id_fkey\\" exists"}], "operationClass": "additive"}]
\.


--
-- Data for Name: marker; Type: TABLE DATA; Schema: prisma_contract; Owner: minhtam
--

COPY prisma_contract.marker (space, core_hash, profile_hash, contract_json, canonical_version, updated_at, app_tag, meta, invariants) FROM stdin;
app	4557b4ac18820c6c20ff4814c45b59bc5cf1d731857137911f00db5b4c4c83b1	3916f444a8a17ad749191acf9e08dad97d1a327b88c2f1d45d12f240296aa8b2	\N	\N	2026-11-26 16:54:45.486841+07	\N	{}	{}
\.


--
-- Data for Name: courses; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.courses (course_id, created_at, description, instructor_id, review_feedback, reviewed_at, reviewed_by_id, status, submitted_at, target_level, title, updated_at) FROM stdin;
1	2026-11-26 18:28:29.675277+07	Core listening, grammar and pronunciation for learners aiming at Band 5–5.5.	2	\N	2026-11-26 18:28:29.675097+07	1	approved	2026-11-26 18:28:29.675097+07	beginner	IELTS Foundations	2026-11-26 18:28:29.675277+07
2	2026-11-26 18:28:29.70508+07	Question-type strategies and accurate grammar for learners aiming at Band 6–6.5.	2	\N	2026-11-26 18:28:29.675097+07	1	approved	2026-11-26 18:28:29.675097+07	intermediate	Reading and Writing Strategies	2026-11-26 18:28:29.70508+07
3	2026-11-26 18:28:29.736258+07	Advanced grammar, vocabulary and inference for learners aiming at Band 7 and above.	2	\N	2026-11-26 18:28:29.675097+07	1	approved	2026-11-26 18:28:29.675097+07	advanced	Band 7+ Mastery	2026-11-26 18:28:29.736258+07
4	2026-11-27 09:26:41.022295+07	A  practice exam that simulates the real IELTS Reading test format.	2	\N	2026-11-29 16:53:21.18355+07	1	archived	2026-11-29 16:52:51.703909+07	intermediate	IELTS Mock Test - Reading 01	2026-11-29 16:59:11.126903+07
5	2026-11-29 17:26:02.033528+07	A  practice exam that simulates the real IELTS Reading test format.	2	\N	\N	\N	draft	\N	intermediate	IELTS Mock Test - Reading 01	2026-11-29 17:26:02.033528+07
6	2026-12-03 05:36:54.611801+07	A  practice exam that simulates the real IELTS Listening test format.	2	\N	\N	\N	draft	\N	intermediate	IELTS Mock Test - Listening 01	2026-12-03 05:36:54.611801+07
7	2026-12-03 17:56:35.331946+07	A  practice exam that simulates the real IELTS Writing test format.	2	\N	\N	\N	draft	\N	intermediate	IELTS Mock Test - Writting 01	2026-12-03 17:56:35.331946+07
8	2026-12-03 18:07:03.709257+07	A  practice exam that simulates the real IELTS Speaking test format.	2	\N	\N	\N	draft	\N	intermediate	IELTS Mock Test - Speaking 01	2026-12-03 18:07:03.709257+07
\.


--
-- Data for Name: enrollments; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.enrollments (completed_at, course_id, enrolled_at, user_id) FROM stdin;
\.


--
-- Data for Name: lesson_progress; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.lesson_progress (completed_at, lesson_id, started_at, status, updated_at, user_id) FROM stdin;
2026-11-29 16:54:13.096223+07	22	2026-11-29 16:40:54.450015+07	completed	2026-11-29 16:54:13.096822+07	3
\.


--
-- Data for Name: lesson_skills; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.lesson_skills (lesson_id, skill_id, weight) FROM stdin;
1	1	1
1	2	0.5
2	11	1
3	16	1
4	1	1
4	2	0.6
5	3	1
6	17	1
6	16	0.5
7	8	1
8	14	1
9	12	1
10	10	1
10	8	0.6
11	6	1
11	7	1
12	11	1
13	14	1
14	13	1
15	15	1
16	9	1
17	13	1
17	12	0.5
18	5	1
18	4	0.7
19	19	1
19	18	0.7
19	20	0.7
20	15	1
21	9	1
32	20	1
33	20	1
34	20	1
22	7	1
22	8	1
23	6	1
23	7	1
23	8	1
23	9	1
23	10	1
24	6	1
24	7	1
24	8	1
24	9	1
24	10	1
25	6	1
25	7	1
25	8	1
25	9	1
25	10	1
26	1	1
27	2	1
27	3	1
27	5	1
29	1	1
29	5	1
28	2	1
28	4	1
28	5	1
31	11	1
31	15	1
31	12	1
31	13	1
31	14	1
30	11	1
30	12	1
30	13	1
30	14	1
30	15	1
\.


--
-- Data for Name: lessons; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.lessons (content, course_id, created_at, kind, lesson_id, order_index, title, updated_at) FROM stdin;
Section 1 of the Listening test is full of names, phone numbers and dates. Write exactly what you hear, check the word limit, and watch for speakers who correct themselves.	1	2026-11-26 18:28:29.67781+07	core	1	0	Listening for numbers and spelling	2026-11-26 18:28:29.67781+07
Use the present perfect for changes that continue up to now ('has risen since 2010') and the past simple for finished times ('rose in 2010').	1	2026-11-26 18:28:29.682026+07	core	2	1	Present and past tenses	2026-11-26 18:28:29.682026+07
Most two-syllable nouns are stressed on the first syllable (PREsent) and most two-syllable verbs on the second (preSENT). Words ending in -graphy stress the syllable before it.	1	2026-11-26 18:28:29.683813+07	core	3	2	Word stress basics	2026-11-26 18:28:29.683813+07
Practise the alphabet in groups of letters that sound alike (A H J K, B C D E G P T V). Say phone numbers in chunks, and write dates the way the question shows them.	1	2026-11-26 18:28:29.685551+07	remedial	4	0	Spelling names, numbers and dates	2026-11-26 18:28:29.685551+07
Before the audio starts, name every landmark on the map. Listen for prepositions of place: opposite, next to, behind, at the far end of.	1	2026-11-26 18:28:29.68807+07	remedial	5	1	Following directions on a map	2026-11-26 18:28:29.68807+07
Long /iː/ (sheep) and short /ɪ/ (ship) change meaning. The -ed ending is /ɪd/ only after /t/ or /d/ (wanted, needed).	1	2026-11-26 18:28:29.689508+07	remedial	6	2	Sounds that change meaning	2026-11-26 18:28:29.689508+07
TRUE means the text says the same thing in other words. FALSE means it says the opposite. NOT GIVEN means the text says nothing either way, so never use your own knowledge.	2	2026-11-26 18:28:29.706784+07	core	7	0	True, False or Not Given	2026-11-26 18:28:29.706784+07
Contrast: however, whereas, nevertheless. Result: therefore, as a result, consequently. Example: for instance, such as. Choose the linker that matches the logical relationship.	2	2026-11-26 18:28:29.708642+07	core	8	1	Linking ideas with cohesive devices	2026-11-26 18:28:29.708642+07
Third conditional (if + past perfect, would have + past participle) talks about unreal past events: 'If the policy had been introduced earlier, emissions would have fallen.'	2	2026-11-26 18:28:29.711038+07	core	9	2	Conditionals in academic writing	2026-11-26 18:28:29.711038+07
IELTS rarely repeats the text's words. Look for synonyms (rose / increased) and opposite-meaning pairs (rare / common) that turn a statement TRUE or FALSE.	2	2026-11-26 18:28:29.713221+07	remedial	10	0	Spotting paraphrase	2026-11-26 18:28:29.713221+07
Skim each paragraph's first and last sentence for its main idea. Scan for numbers, names and capital letters when you need a specific fact.	2	2026-11-26 18:28:29.715925+07	remedial	11	1	Skimming for headings, scanning for detail	2026-11-26 18:28:29.715925+07
Neither, each and every take a singular verb. 'The number of' takes a singular verb; 'a number of' takes a plural one.	2	2026-11-26 18:28:29.718629+07	remedial	12	2	Tenses and agreement clinic	2026-11-26 18:28:29.718629+07
Don't start every sentence with a linker. Mix sentence-initial linkers (However,) with ones inside the sentence (whereas, which means that).	2	2026-11-26 18:28:29.720716+07	remedial	13	3	Linking words that connect ideas	2026-11-26 18:28:29.720716+07
After negative or limiting adverbials at the start of a sentence, invert the subject and auxiliary: 'Rarely have we seen…', 'Not only did he…'.	3	2026-11-26 18:28:29.73739+07	core	14	0	Inversion for emphasis	2026-11-26 18:28:29.73739+07
Strong essays use natural pairs: take measures, pose a threat, raise awareness, meet a demand. Learn them as chunks, not single words.	3	2026-11-26 18:28:29.739284+07	core	15	1	Collocations for Task 2	2026-11-26 18:28:29.739284+07
Hedging words (may, appears, remains to be seen) signal uncertainty. Evaluative adjectives (welcome, troubling) reveal the writer's attitude.	3	2026-11-26 18:28:29.741017+07	core	16	2	Inference and the writer's view	2026-11-26 18:28:29.741017+07
Drill the patterns: No sooner had… than; Hardly had… when; Under no circumstances should…; and inverted conditionals: Had I known…, Should you need….	3	2026-11-26 18:28:29.742679+07	remedial	17	0	Inversion after negative adverbials	2026-11-26 18:28:29.742679+07
Speakers often mention an option and then reject it ('I thought about the train, but…'). Wait for the final decision, and listen for the overall purpose before details.	3	2026-11-26 18:28:29.744989+07	remedial	18	1	Catching distractors and the speaker's main point	2026-11-26 18:28:29.744989+07
Buy thinking time with markers (Well, To be honest, That's an interesting question). Stress the word that carries new or contrasting information, and paraphrase instead of repeating.	3	2026-11-26 18:28:29.747817+07	remedial	19	2	Fluency, intonation and lexical range	2026-11-26 18:28:29.747817+07
Replace weak verbs: make measures → take measures; do a mistake → make a mistake; say an opinion → express an opinion.	3	2026-11-26 18:28:29.751428+07	remedial	20	3	Strong collocations	2026-11-26 18:28:29.751428+07
Ask what the writer implies but doesn't state. Check every inference against a phrase in the text you can point to.	3	2026-11-26 18:28:29.753191+07	remedial	21	4	Reading between the lines	2026-11-26 18:28:29.753191+07
You should spend about 20 minutes on Questions 14–26, which are based on Reading Passage 2 below.	5	2026-11-29 18:50:00.667831+07	core	24	1	READING PASSAGE  2	2026-11-29 19:26:43.48523+07
You should spend about 20 minutes on Questions 1-13, which are based on Reading Passage 1.	4	2026-11-27 10:11:08.904998+07	core	22	0	READING PASSAGE  1 (deleted)	2026-11-29 16:58:54.122673+07
You should spend about 20 minutes on Questions 1-14, which are based on Reading Passage 3 below.	5	2026-11-29 19:26:17.95467+07	core	25	2	READING PASSAGE 3	2026-11-29 19:53:19.435811+07
Audio link:\nhttps://drive.google.com/file/d/1sIMwfCnPalst2QyYSVEpmbFSAb7Ibda8/view?usp=drive_link	6	2026-12-03 17:31:28.756044+07	core	28	2	Listening Part 3	2026-12-03 17:47:00.144825+07
You should spend about 20 minutes on Questions 1-13, which are based on Reading Passage 1.	5	2026-11-29 17:27:05.505749+07	core	23	0	READING PASSAGE  1	2026-11-29 18:47:01.941624+07
Audio link:\nhttps://drive.google.com/file/d/1Wey1K4Tse0SCIs8z3v_AQO0GB8ZVI1tp/view?usp=sharing	6	2026-12-03 17:09:46.962685+07	core	27	1	Listening Part 2	2026-12-03 17:25:48.915807+07
Audio link:\nhttps://drive.google.com/file/d/1uc_Az_pUS4a-f6QTqnD5-OZBXJAXTuxl/view?usp=drive_link	6	2026-12-03 05:42:22.913654+07	core	26	0	Listening Part 1	2026-12-03 16:49:10.911269+07
Audio link:\nhttps://drive.google.com/file/d/1zEoJhXr0ZrwjTnjFxI1ZsD2MCaa1CgYS/view?usp=drive_link	6	2026-12-03 17:32:15.820844+07	core	29	3	Listening Part 4	2026-12-03 17:32:15.820844+07
You should spend about 40 minutes on this task.\n\nWrite about the following topic:\n\n"Some university students want to learn about other subjects in addition to their main subjects. Others believe it is more important to give all their time and attention to studying for a qualification.""\n\nDiscuss both these views and give your own opinion.\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words	7	2026-12-03 18:04:25.324462+07	core	31	1	Writing Task 2	2026-12-03 18:04:25.324462+07
You should spend about 20 minutes on this task.\n\nThe chart in the link below shows the number of households in the US by their annual income in 2007, 2011 and 2015.\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.\n\nhttps://drive.google.com/file/d/1OaPwMph6cHwmJnH4bKbIYY-wBuHg8hM2/view?usp=drive_link	7	2026-12-03 17:57:41.873434+07	core	30	0	Writing Task 1	2026-12-03 18:06:27.796341+07
The examiner asks you about yourself, your home, work or studies and other familiar topics.\n\nEXAMPLE: Science\n- Did you like studying science when you were at school? [Why/Why not?]\n- What do you remember about your science teachers at school?\n- How interested are you in science now? [Why/Why not?]\n- What do you think has been an important recent scientific development? [Why?]	8	2026-12-03 18:09:09.775561+07	core	32	0	Speaking Part 1	2026-12-03 18:09:09.775561+07
Describe a tourist attraction in your country that you would recommend.\n\nYou should say:\n• what the tourist attraction is\n• where in your country this tourist attraction is\n• what visitors can see and do at this tourist attraction\nand explain why you would recommend this tourist attraction.\n\nYou will have to talk about the topic for one to two minutes. You have one minute to think about what you are going to say. You can make some notes to help you if you wish.	8	2026-12-03 18:10:22.841796+07	core	33	1	Speaking Part 2	2026-12-03 18:10:22.841796+07
Discussion topics:\n\n# Museums and art galleries\n\nExample questions:\nWhat are the most popular museums and art galleries in ... / where you live?\nDo you believe that all museums and art galleries should be free?\nWhat kinds of things make a museum or art gallery an interesting place to visit?\n\n# The holiday industry\n\nExample questions:\nWhy, do you think, do some people book package holidays rather than travelling independently?\nWould you say that large numbers of tourists cause problems for local people?\nWhat sort of impact can large holiday resorts have on the environment?	8	2026-12-03 18:11:48.578117+07	core	34	2	Speaking Part 3	2026-12-03 18:11:48.578117+07
\.


--
-- Data for Name: passages_media; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.passages_media (content, created_at, created_by_id, lesson_id, media_path, order_index, passage_id, title, type, updated_at) FROM stdin;
Receptionist: Good morning, Riverside Sports Centre. How can I help?\nCaller: Hi, I'd like to join the swimming club.\nReceptionist: Of course. Can I take your surname?\nCaller: It's Hartley. H-A-R-T-L-E-Y.\nReceptionist: Membership is 35 pounds a month, or 30 a month if you pay for the whole year.\nCaller: I'll pay monthly, thanks.\nReceptionist: Classes start on the 12th of March. Sorry, I mean the 14th; the 12th is a public holiday.\nCaller: Great. Where can I park?\nReceptionist: The car park is behind the main building, next to the tennis courts. The entrance is opposite the café.	2026-11-26 18:28:29.580109+07	1	\N	seed/diagnostic/listening-1.mp3	0	1	Joining a sports centre	listening_audio	2026-11-26 18:28:29.580109+07
Today I want to look at why cities are becoming important for bees. You might expect the countryside to be better, but intensive farming means large areas grow a single crop, so bees there have flowers for only a few weeks a year. Urban gardens, by contrast, flower from early spring to late autumn. That said, cities are not perfect: pollution can confuse a bee's sense of smell. So the picture is mixed, but on balance, recent studies suggest urban colonies are actually healthier.	2026-11-26 18:28:29.599767+07	1	\N	seed/diagnostic/listening-2.mp3	0	2	Lecture: bees in the city	listening_audio	2026-11-26 18:28:29.599767+07
A. Before 2020, fewer than one in twenty employees in the UK worked mainly from home. The pandemic changed that almost overnight, and by mid-2021 the figure had risen to roughly one in four.\n\nB. Supporters argue that remote work saves commuting time and lets companies hire talent from anywhere. A 2022 survey of 3,000 workers found that most reported higher productivity at home, although managers in the same firms were less convinced.\n\nC. Critics point to the loss of informal learning. Junior staff, in particular, pick up skills by overhearing experienced colleagues, something that video calls rarely replicate.\n\nD. Many organisations have therefore settled on a hybrid model, asking staff to attend the office two or three days a week. Whether this compromise will last remains to be seen.	2026-11-26 18:28:29.608071+07	1	\N	\N	0	3	The rise of remote work	reading_text	2026-11-26 18:28:29.608071+07
Woman: I'd like to book a table for Friday.\nMan: Certainly. What name is it?\nWoman: Okafor. O-K-A-F-O-R.\nMan: And how many people?\nWoman: Six. Actually, make that seven.\nMan: What time would you like?\nWoman: Half past seven, please.\nMan: Can I take a contact number?\nWoman: Yes, it's 0161 498 0723.	2026-11-26 18:28:29.693174+07	2	1	seed/courses/foundations/booking.mp3	0	4	Booking a table	listening_audio	2026-11-26 18:28:29.693174+07
Coffee was first cultivated in Yemen in the fifteenth century. From there it spread to Egypt and Turkey, and by the 1650s coffee houses had opened in London. These establishments became known as 'penny universities' because, for the price of a cup, customers could listen to lively debate. Not everyone approved: in 1675 King Charles II tried to close them, but public protest forced him to back down within days.	2026-11-26 18:28:29.723661+07	2	7	\N	0	5	The first coffee houses	reading_text	2026-11-26 18:28:29.723661+07
For centuries, historians and archaeologists have puzzled over the many mysteries of Stonehenge, a prehistoric monument that took an estimated 1,500 years to erect. Located on Salisbury Plain in southern England, it is comprised of roughly 100 massive upright stones placed in a circular layout. \n\nArchaeologists believe England's most iconic prehistoric ruin was built in several stages, with the earliest constructed 5,000 or more years ago. First, Neolithic* Britons used primitive tools, which may have been fashioned out of deer antlers, to dig a massive circular ditch and bank, or henge. Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.\n\nSeveral hundred years later, it is thought, Stonehenge's builders hoisted an estimated 80 bluestones, 43 of which remain today, into standing positions and placed them in either a horseshoe or circular formation. These stones have been traced all the way to the Preseli Hills in Wales, some 300 kilometres from Stonehenge. How, then, did prehistoric builders without sophisticated tools or engineering haul these boulders, which weigh up to four tons, over such a great distance? \n\nAccording to one long-standing theory among archaeologists, Stonehenge's builders fashioned sledges and rollers out of tree trunks to lug the bluestones from the Preseli Hills. They then transferred the boulders onto rafts and floated them first along the Welsh coast and then up the River Avon toward Salisbury Plain; alternatively, they may have towed each stone with a fleet of vessels. More recent archaeological hypotheses have them transporting the bluestones with supersized wicker baskets on a combination of ball bearings and long grooved planks, hauled by oxen.\n\nAs early as the 1970s, geologists have been adding their voices to the debate over how Stonehenge came into being. Challenging the classic image of industrious builders pushing, carting, rolling or hauling giant stones from faraway Wales, some scientists have suggested that it was glaciers, not humans, that carried the bluestones to Salisbury Plain. Most archaeologists have remained sceptical about this theory, however, wondering how the forces of nature could possibly have delivered the exact number of stones needed to complete the circle.\n\nThe third phase of construction took place around 2000 BCE. At this point, sandstone slabs - known as 'sarsens' - were arranged into an outer crescent or ring; some were assembled into the iconic three-pieced structures called trilithons that stand tall in the centre of Stonehenge. Some 50 of these stones are now visible on the site, which may once have contained many more. Radiocarbon dating has revealed that work continued at Stonehenge until roughly 1600 BCE, with the bluestones in particular being repositioned multiple times. \n\nBut who were the builders of Stonehenge? In the 17th century, archaeologist John Aubrey made the claim that Stonehenge was the work of druids, who had important religious, judicial and political roles in Celtic" society. This theory was widely popularized by the antiquarian William Stukeley, who had unearthed primitive graves at the site. Even today, people who identify as modern druids continue to gather at Stonehenge for the summer solstice. However, in the mid-20th century, radiocarbon dating demonstrated that Stonehenge stood more than 1,000 years before the Celts inhabited the region. \n\nMany modern historians and archaeologists now agree that several distinct tribes of people contributed to Stonehenge, each undertaking a different phase of its construction. Bones, tools and other artefacts found on the site seem to support this hypothesis. The first stage was achieved by Neolithic agrarians who were likely to have been indigenous to the British Isles. Later, it is believed, groups with advanced tools and a more communal way of life left their mark on the site. Some believe that they were immigrants from the European continent, while others maintain that they were probably native Britons, descended from the original builders. \n\nIf the facts surrounding the architects and construction of Stonehenge remain shadowy at best, the purpose of the striking monument is even more of a mystery. While there is consensus among the majority of modern scholars that Stonehenge once served the function of burial ground, they have yet to determine what other purposes it had. \n\nIn the 1960s, the astronomer Gerald Hawkins suggested that the cluster of megalithic stones operated as a form of calendar, with different points corresponding to astrological phenomena such as solstices, equinoxes and eclipses occurring at different times of the year. While his theory has received a considerable amount of attention over the decades, critics maintain that Stonehenge's builders probably lacked the knowledge necessary to predict such events or that England's dense cloud cover would have obscured their view of the skies. \n\nMore recently, signs of illness and injury in the human remains unearthed at Stonehenge led a group of British archaeologists to speculate that it was considered a place of healing, perhaps because bluestones were thought to have curative powers.	2026-11-27 10:14:49.328006+07	2	22	\N	0	6	Reading Passage 1  - Stonehenge	reading_text	2026-11-27 10:15:49.063139+07
For centuries, historians and archaeologists have puzzled over the many mysteries of Stonehenge, a prehistoric monument that took an estimated 1,500 years to erect. Located on Salisbury Plain in southern England, it is comprised of roughly 100 massive upright stones placed in a circular layout. \n\nArchaeologists believe England's most iconic prehistoric ruin was built in several stages, with the earliest constructed 5,000 or more years ago. First, Neolithic* Britons used primitive tools, which may have been fashioned out of deer antlers, to dig a massive circular ditch and bank, or henge. Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.\n\nSeveral hundred years later, it is thought, Stonehenge's builders hoisted an estimated 80 bluestones, 43 of which remain today, into standing positions and placed them in either a horseshoe or circular formation. These stones have been traced all the way to the Preseli Hills in Wales, some 300 kilometres from Stonehenge. How, then, did prehistoric builders without sophisticated tools or engineering haul these boulders, which weigh up to four tons, over such a great distance? \n\nAccording to one long-standing theory among archaeologists, Stonehenge's builders fashioned sledges and rollers out of tree trunks to lug the bluestones from the Preseli Hills. They then transferred the boulders onto rafts and floated them first along the Welsh coast and then up the River Avon toward Salisbury Plain; alternatively, they may have towed each stone with a fleet of vessels. More recent archaeological hypotheses have them transporting the bluestones with supersized wicker baskets on a combination of ball bearings and long grooved planks, hauled by oxen.\n\nAs early as the 1970s, geologists have been adding their voices to the debate over how Stonehenge came into being. Challenging the classic image of industrious builders pushing, carting, rolling or hauling giant stones from faraway Wales, some scientists have suggested that it was glaciers, not humans, that carried the bluestones to Salisbury Plain. Most archaeologists have remained sceptical about this theory, however, wondering how the forces of nature could possibly have delivered the exact number of stones needed to complete the circle.\n\nThe third phase of construction took place around 2000 BCE. At this point, sandstone slabs - known as 'sarsens' - were arranged into an outer crescent or ring; some were assembled into the iconic three-pieced structures called trilithons that stand tall in the centre of Stonehenge. Some 50 of these stones are now visible on the site, which may once have contained many more. Radiocarbon dating has revealed that work continued at Stonehenge until roughly 1600 BCE, with the bluestones in particular being repositioned multiple times. \n\nBut who were the builders of Stonehenge? In the 17th century, archaeologist John Aubrey made the claim that Stonehenge was the work of druids, who had important religious, judicial and political roles in Celtic" society. This theory was widely popularized by the antiquarian William Stukeley, who had unearthed primitive graves at the site. Even today, people who identify as modern druids continue to gather at Stonehenge for the summer solstice. However, in the mid-20th century, radiocarbon dating demonstrated that Stonehenge stood more than 1,000 years before the Celts inhabited the region. \n\nMany modern historians and archaeologists now agree that several distinct tribes of people contributed to Stonehenge, each undertaking a different phase of its construction. Bones, tools and other artefacts found on the site seem to support this hypothesis. The first stage was achieved by Neolithic agrarians who were likely to have been indigenous to the British Isles. Later, it is believed, groups with advanced tools and a more communal way of life left their mark on the site. Some believe that they were immigrants from the European continent, while others maintain that they were probably native Britons, descended from the original builders. \n\nIf the facts surrounding the architects and construction of Stonehenge remain shadowy at best, the purpose of the striking monument is even more of a mystery. While there is consensus among the majority of modern scholars that Stonehenge once served the function of burial ground, they have yet to determine what other purposes it had. \n\nIn the 1960s, the astronomer Gerald Hawkins suggested that the cluster of megalithic stones operated as a form of calendar, with different points corresponding to astrological phenomena such as solstices, equinoxes and eclipses occurring at different times of the year. While his theory has received a considerable amount of attention over the decades, critics maintain that Stonehenge's builders probably lacked the knowledge necessary to predict such events or that England's dense cloud cover would have obscured their view of the skies. \n\nMore recently, signs of illness and injury in the human remains unearthed at Stonehenge led a group of British archaeologists to speculate that it was considered a place of healing, perhaps because bluestones were thought to have curative powers.	2026-11-29 17:29:24.016185+07	2	23	\N	0	7	Reading Passage 1 - Stonehenge	reading_text	2026-11-29 17:29:44.788285+07
Powerful artificial intelligence (Al) needs to be reliably aligned with human values, but does this mean Al will eventually have to police those values?\n\nThis has been the decade of Al, with one astonishing feat after another. A chessplaying Al that can defeat not only all human chess players, but also all previous human-programmed chess machines, after learning the game in just four hours? That's yesterday's news, what's next? True, these prodigious accomplishments are all in socalled narrow Al, where machines perform highly specialised tasks. But many experts believe this restriction is very temporary. By mid-century, we may have artificial general intelligence (AGI) - machines that can achieve human-level performance on the full range of tasks that we ourselves can tackle.\n\nIf so, there's little reason to think it will stop there. Machines will be free of many of the physical constraints on human intelligence. Our brains run at slow biochemical processing speeds on the power of a light bulb, and their size is restricted by the dimensions of the human birth canal. It is remarkable what they accomplish, given these handicaps. But they may be as far from the physical limits of thought as our eyes are from the incredibly powerful Webb Space Telescope. \n\nOnce machines are better than us at designing even smarter machines, progress towards these limits could accelerate. What would this mean for us? Could we ensure a safe and worthwhile coexistence with such machines? On the plus side, Al is already useful and profitable for many things, and super Al might be expected to be super useful, and super profitable. But the more powerful Al becomes, the more important it will be to specify its goals with great care. Folklore is full of tales of people who ask for the wrong thing, with disastrous consequences - King Midas, for example, might have wished that everything he touched turned to gold, but didn't really intend this to apply to his breakfast. \n\nSo we need to create powerful Al machines that are 'human-friendly' - that have goals reliably aligned with our own values. One thing that makes this task difficult is that we are far from reliably human-friendly ourselves. We do many terrible things to each other and to many other creatures with whom we share the planet. If superintelligent machines don't do a lot better than us, we'll be in deep trouble. We'll have powerful new intelligence amplifying the dark sides of our own fallible natures. \n\nFor safety's sake, then, we want the machines to be ethically as well as cognitively superhuman. We want them to aim for the moral high ground, not for the troughs in which many of us spend some of our time. Luckily they'll be smart enough for the job. If there are routes to the moral high ground, they'll be better than us at finding them, and steering us in the right direction. \n\nHowever, there are two big problems with this utopian vision. One is how we get the machines started on the journey, the other is what it would mean to reach this destination. The 'getting started' problem is that we need to tell the machines what they're looking for with sufficient clarity that we can be confident they will find it - whatever 'it' actually turns out to be. This won't be easy, given that we are tribal creatures and conflicted about the ideals ourselves. We often ignore the suffering of strangers, and even contribute to it, at least indirectly. How then, do we point machines in the direction of something better? \n\nAs for the 'destination' problem, we might, by putting ourselves in the hands of these moral guides and gatekeepers, be sacrificing our own autonomy - an important part of what makes us human. Machines who are better than us at sticking to the moral high ground may be expected to discourage some of the lapses we presently take for granted. We might lose our freedom to discriminate in favour of our own communities, for example. \n\nLoss of freedom to behave badly isn't always a bad thing, of course: denying ourselves the freedom to put children to work in factories, or to smoke in restaurants are signs of progress. But are we ready for ethical silicon police limiting our options? They might be so good at doing it that we won't notice them; but few of us are likely to welcome such a future. \n\nThese issues might seem far-fetched, but they are to some extent already here. Al already has some input into how resources are used in our National Health Service (NHS) here in the UK, for example. If it was given a greater role, it might do so much more efficiently than humans can manage, and act in the interests of taxpayers and those who use the health system. However, we'd be depriving some humans (e.g. senior doctors) of the control they presently enjoy. Since we'd want to ensure that people are treated equally and that policies are fair, the goals of Al would need to be specified correctly. \n\nWe have a new powerful technology to deal with - itself, literally, a new way of thinking. For our own safety, we need to point these new thinkers in the right direction, and get them to act well for us. It is not yet clear whether this is possible, but if it is, it will require a cooperative spirit, and a willingness to set aside self-interest. \n\nBoth general intelligence and moral reasoning are often thought to be uniquely human capacities. But safety seems to require that we think of them as a package: if we are to give general intelligence to machines, we'll need to give them moral authority, too. And where exactly would that leave human beings? All the more reason to think about the destination now, and to be careful about what we wish for.	2026-11-29 18:55:26.524911+07	2	24	\N	0	8	Reading Passage 2 -  Living with artificial intelligence	reading_text	2026-11-29 18:55:26.524911+07
Leonardo da Vinci's ideal city was centuries ahead of its time \n\nThe word 'genius' is universally associated with the name of Leonardo da Vinci. A true Renaissance man, he embodied scientific spirit, artistic talent and humanist sensibilities. Five hundred years have passed since Leonardo died in his home at Château du Clos Lucé, outside Tours, France. Yet far from fading into insignificance, his thinking has carried down the centuries and still surprises today. \n\nThe Renaissance marked the transition from the 15th century to modernity and took place after the spread of the plague in the 14th century, which caused a global crisis resulting in some 200 million deaths across Europe and Asia. Today, the world is on the cusp of a climate crisis, which is predicted to cause widespread displacement, extinctions and death, if left unaddressed. Then, as now, radical solutions were called for to revolutionise the way people lived and safeguard humanity against catastrophe. \n\nAround 1486 – after a pestilence that killed half the population in Milan, Italy - Leonardo turned his thoughts to urban planning problems. Following a typical Renaissance trend, he began to work on an 'ideal city' project, which – due to its excessive costs - would remain unfulfilled. Yet given that unsustainable urban models are a key cause of global climate change today, it's only natural to wonder how Leonardo might have changed the shape of modern cities. \n\nAlthough the Renaissance is renowned as an era of incredible progress in art and architecture, it is rarely noted that the 15th century also marked the birth of urbanism as a true academic discipline. The rigour and method behind the conscious conception of a city had been largely missing in Western thought until the moment when prominent Renaissance men pushed forward large-scale urban projects in Italy, such as the reconfiguration of the town of Pienza and the expansion of the city of Ferrara. These works surely inspired Leonardo's decision to rethink the design of medieval cities, with their winding and overcrowded streets and with houses piled against one another. \n\nIt is not easy to identify a coordinated vision of Leonardo's ideal city because of his disordered way of working with notes and sketches. But from the largest collection of Leonardo's papers ever assembled, a series of innovative thoughts can be reconstructed regarding the foundation of a new city along the Ticino River, which runs from Switzerland into Italy and is 248 kilometres long. He designed the city for the easy transport of goods and clean urban spaces, and he wanted a comfortable and spacious city, with well-ordered streets and architecture. He recommended 'high, strong walls', with 'towers and battlements of all necessary and pleasant beauty'. \n\nHis plans for a modern and 'rational' city were consistent with Renaissance ideals. But, in ceeping with his personality, Leonardo included several innovations in his urban design. Leonardo wanted the city to be built on several levels, linked with vertical outdoor staircases. This design can be seen in some of today's high-rise buildings but was unconventional at the time. Indeed, this idea of taking full advantage of the interior spaces wasn't implemented until the 1920s and 1930s, with the birth of the Modernist movement. \n\nWhile in the upper layers of the city, people could walk undisturbed between elegant palaces and streets, the lower layer was the place for services, trade, transport and industry. But the true originality of Leonardo's vision was its fusion of architecture and engineering. Leonardo designed extensive hydraulic plants to create artificial canals throughout the city. The canals, regulated by clocks and basins, were supposed to make it easier for boats to navigate inland. Leonardo also thought that the width of the streets ought to match the average height of the adjacent houses: a rule still followed in many contemporary cities across Italy, to allow access to sun and reduce the risk of damage from earthquakes. \n\nAlthough some of these features existed in Roman cities, before Leonardo's drawings there had never been a multi-level, compact modern city which was thoroughly technically conceived. Indeed, it wasn't until the 19th century that some of his ideas were applied. For example, the subdivision of the city by function - with services and infrastructures located in the lower levels and wide and well-ventilated boulevards and walkways above for residents – is an idea that can be found in Georges-Eugène Haussmann's renovation of Paris under Emperor Napoleon III between 1853 and 1870. \n\nToday, Leonardo's ideas are not simply valid, they actually suggest a way forward for urban planning. Many scholars think that the compact city, built upwards instead of outwards, integrated with nature (especially water systems), with efficient transport infrastructure, could help modern cities become more efficient and sustainable. This is yet another reason why Leonardo was aligned so closely with modern urban planning and centuries ahead of his time.	2026-11-29 19:30:35.140235+07	2	25	\N	0	9	Reading Passage 3 - An ideal city	reading_text	2026-11-29 19:34:39.043133+07
Image link:\nhttps://drive.google.com/file/d/1fMfw_21W14qB9NkBGZHlNIncezXbIXcF/view?usp=drive_link	2026-12-03 17:16:30.804192+07	2	27	\N	0	11	Questions 5 - 10	reading_text	2026-12-03 17:16:30.804192+07
PART 4      Questions 1–10\nComplete the notes below.\n\nWrite ONE WORD ONLY for each answer.\n\n--- Pockets ---\n\nReason for choice of subject\n• They are 1 ............................... but can be overlooked by consumers and designers.\n\nPockets in men's clothes\n• Men started to wear 2 ............................... in the 18th century.\n• A 3 ............................... sewed pockets into the lining of the garments.\n• The wearer could use the pockets for small items.\n• Bigger pockets might be made for men who belonged to a certain type of 4 ............................... .\n\nPockets in women's clothes\n• Women's pockets were less 5 ............................... than men's.\n• Women were very concerned about pickpockets.\n• Pockets were produced in pairs using 6 ............................... to link them together.\n• Pockets hung from the women's 7 ............................... under skirts and petticoats.\n• Items such as 8 ............................... could be reached through a gap in the material.\n• Pockets, of various sizes, stayed inside clothing for many decades.\n• When dresses changed shape, hidden pockets had a negative effect on the 9 ............................... of women.\n• Bags called 'pouches' became popular, before women carried a 10 ............................... .	2026-12-03 17:49:34.730359+07	2	29	\N	0	12	Listening Part 4	reading_text	2026-12-03 17:50:10.000678+07
[ PART 1      Questions 1–10 ]\n\n--- Questions 1–5.---\n\nComplete the notes below. \nWrite ONE WORD ONLY for each answer.\n\nWorking at Milo's Restaurants\n\nBenefits\n• 1 ............................... provided for all staff\n• 2 ............................... during weekdays at all Milo's Restaurants\n• 3 ............................... provided after midnight\n\nPerson specification\n• must be prepared to work well in a team\n• must care about maintaining a high standard of 4 ...............................\n• must have a qualification in 5 ...............................\n\n--- Questions 6–10 ---\n\nComplete the notes below.\nWrite ONE WORD AND/OR A NUMBER for each answer.\n\nJob Title 1: Breakfast supervisor\n\n• Location: 6 ............... Street\n• Job title: Breakfast supervisor\n• Responsibilities include:\n\t• Checking portions, etc. are correct\n\t• Making sure 7 ............... is clean\n• Pay and conditions:\n\t• Starting salary 8 £ ............... per hour\n\t• Start work at 5.30 a.m.\n\nJob Title 2: Junior chef\n\n• Location: City Road\n• Job title: Junior chef\n• Responsibilities include:\n\t• Supporting senior chefs\n\t• Maintaining stock and organising 9 ...............\n• Pay and conditions:\n\t• Annual salary £23,000\n\t• No work on a 10 ............... once a month	2026-12-03 16:50:56.112128+07	2	26	\N	0	10	Listening Part 1	reading_text	2026-12-03 17:55:58.305913+07
Chart image\nhttps://drive.google.com/file/d/1OaPwMph6cHwmJnH4bKbIYY-wBuHg8hM2/view?usp=drive_link	2026-12-03 18:01:23.878396+07	2	30	\N	0	13	Writing Task 1	reading_text	2026-12-03 18:03:03.891779+07
"Some university students want to learn about other subjects in addition to their main subjects. Others believe it is more important to give all their time and attention to studying for a qualification."\n\nDiscuss both these views and give your own opinion.	2026-12-03 18:05:14.215775+07	2	31	\N	0	14	Writing Task 2 Topic	reading_text	2026-12-03 18:05:14.215775+07
\.


--
-- Data for Name: question_responses; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.question_responses (answered_at, attempt_id, attempt_order, is_correct, question_id, response_id, response_time_seconds, user_answer) FROM stdin;
\.


--
-- Data for Name: question_skills; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.question_skills (question_id, skill_id, weight) FROM stdin;
1	1	1
2	2	0.6
2	5	0.4
3	5	1
4	3	1
5	4	1
6	4	0.5
6	2	0.5
7	2	1
8	6	1
9	7	1
10	8	1
11	8	1
12	8	0.5
12	10	0.5
13	9	1
14	10	1
15	9	0.5
15	7	0.5
16	11	1
17	12	1
18	13	1
19	13	0.7
19	11	0.3
20	14	1
21	15	1
22	11	1
23	12	0.5
23	13	0.5
24	16	1
25	16	1
26	17	1
27	17	1
28	18	1
29	19	0.6
29	20	0.4
30	20	1
31	1	1
32	5	0.5
32	2	0.5
33	2	1
34	1	1
35	8	1
36	8	1
37	8	0.5
37	10	0.5
38	9	0.5
38	7	0.5
39	13	1
40	13	1
41	13	0.5
41	12	0.5
42	13	1
43	6	0.3
43	7	0.7
44	7	1
45	7	1
46	7	1
47	7	1
48	7	1
49	7	1
50	7	1
51	7	1
52	7	1
53	7	1
54	7	1
55	7	1
56	7	1
57	7	1
58	7	1
59	7	1
60	7	1
61	7	1
62	7	1
63	7	1
64	7	0.5
64	6	0.5
65	7	0.5
65	6	0.5
66	7	0.5
66	6	0.5
67	7	0.5
67	6	0.5
68	7	1
69	7	1
70	7	1
71	7	1
72	7	1
73	7	1
74	7	1
75	7	1
76	7	1
77	7	1
78	7	1
79	7	1
80	7	1
81	7	1
82	7	1
83	7	1
84	7	1
85	7	1
86	7	1
87	7	1
88	7	1
89	7	1
90	7	1
91	7	1
92	7	1
93	7	1
94	7	1
95	7	1
96	7	1
97	7	1
98	7	1
99	7	1
100	7	1
101	7	1
107	7	1
108	7	1
109	7	1
103	7	1
104	7	1
106	7	1
110	8	1
111	8	1
112	8	1
113	8	1
114	8	0.8
114	6	0.2
105	7	0.8
105	6	0.2
102	6	0.2
102	7	0.8
116	7	0.2
116	9	0.8
115	9	0.9
115	6	0.1
117	7	1
118	7	1
119	7	0.8
119	6	0.2
120	7	0.2
120	9	0.8
121	8	1
122	8	1
123	8	1
125	6	0.1
125	7	0.6
125	10	0.3
124	8	1
127	8	0.8
127	7	0.2
126	8	0.9
126	9	0.1
128	8	1
129	8	1
130	8	0.8
130	7	0.2
131	8	0.8
131	9	0.2
132	8	1
133	10	0.5
133	7	0.5
134	10	0.5
134	7	0.5
135	10	0.5
135	7	0.5
136	7	1
137	7	1
138	10	0.4
138	7	0.6
139	7	0.7
139	10	0.3
140	1	1
141	1	1
142	1	1
143	1	1
144	1	1
145	1	1
146	1	1
147	1	1
148	1	1
149	1	1
151	2	1
150	2	1
152	3	0.8
152	5	0.2
154	2	1
153	2	0.2
153	4	0.8
155	2	1
156	2	1
157	2	0.7
157	5	0.3
158	2	0.7
158	5	0.3
159	1	1
160	1	1
161	1	1
162	1	1
163	1	1
164	1	1
165	1	1
166	1	1
167	1	1
168	1	1
169	11	0.2
169	13	0.2
169	12	0.2
169	14	0.2
169	15	0.2
170	11	0.2
170	13	0.2
170	15	0.2
170	14	0.2
170	12	0.2
\.


--
-- Data for Name: questions; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.questions (answer_key, created_at, created_by_id, difficulty, explanation, options, passage_id, question_id, question_text, question_type, updated_at) FROM stdin;
["Hartley"]	2026-11-26 18:28:29.581971+07	1	3	\N	\N	1	1	Caller's surname: ______	gap_fill	2026-11-26 18:28:29.581971+07
["35"]	2026-11-26 18:28:29.587171+07	1	3	30 pounds is only for people who pay for the whole year.	\N	1	2	Monthly membership fee if paying monthly: £______	gap_fill	2026-11-26 18:28:29.587171+07
"B"	2026-11-26 18:28:29.590937+07	1	3	The receptionist corrects herself: the 12th is a holiday.	[{"id": "A", "text": "12 March"}, {"id": "B", "text": "14 March"}, {"id": "C", "text": "4 March"}]	1	3	When do classes start?	multiple_choice	2026-11-26 18:28:29.590937+07
"B"	2026-11-26 18:28:29.593831+07	1	3	\N	[{"id": "A", "text": "In front of the main building"}, {"id": "B", "text": "Behind the main building, next to the tennis courts"}, {"id": "C", "text": "Opposite the café"}]	1	4	Where is the car park?	multiple_choice	2026-11-26 18:28:29.593831+07
"B"	2026-11-26 18:28:29.596664+07	1	3	\N	[{"id": "A", "text": "To complain about the pool"}, {"id": "B", "text": "To join a swimming club"}, {"id": "C", "text": "To book a tennis court"}]	1	5	What is the main purpose of the call?	multiple_choice	2026-11-26 18:28:29.596664+07
"B"	2026-11-26 18:28:29.600996+07	1	4	\N	[{"id": "A", "text": "Cities harm bees more than farms do"}, {"id": "B", "text": "On balance, urban colonies are healthier"}, {"id": "C", "text": "The countryside is always better for bees"}]	2	6	What is the lecturer's overall view?	multiple_choice	2026-11-26 18:28:29.600996+07
["weeks"]	2026-11-26 18:28:29.605126+07	1	3	\N	\N	2	7	On intensively farmed land, bees may only have flowers for a few ______ each year.	gap_fill	2026-11-26 18:28:29.605126+07
{"B": "ii", "C": "iii", "D": "i"}	2026-11-26 18:28:29.609446+07	1	3	\N	{"items": [{"id": "B", "text": "Paragraph B"}, {"id": "C", "text": "Paragraph C"}, {"id": "D", "text": "Paragraph D"}], "choices": [{"id": "i", "text": "A compromise solution"}, {"id": "ii", "text": "The case in favour"}, {"id": "iii", "text": "A concern about training"}, {"id": "iv", "text": "Government regulations"}]}	3	8	Match each paragraph to its heading.	matching	2026-11-26 18:28:29.609446+07
["four", "4"]	2026-11-26 18:28:29.612632+07	1	3	\N	\N	3	9	By mid-2021, about one in ______ UK employees worked mainly from home.	gap_fill	2026-11-26 18:28:29.612632+07
"false"	2026-11-26 18:28:29.615319+07	1	3	Managers 'were less convinced'.	\N	3	10	Managers agreed with workers that productivity was higher at home.	true_false_not_given	2026-11-26 18:28:29.615319+07
"not_given"	2026-11-26 18:28:29.617976+07	1	3	\N	\N	3	11	The 2022 survey was carried out by a government agency.	true_false_not_given	2026-11-26 18:28:29.617976+07
"true"	2026-11-26 18:28:29.620918+07	1	3	'Fewer than one in twenty' is paraphrased as 'uncommon'.	\N	3	12	Before 2020, working from home was uncommon in the UK.	true_false_not_given	2026-11-26 18:28:29.620918+07
"B"	2026-11-26 18:28:29.624782+07	1	3	\N	[{"id": "A", "text": "It is certain to become permanent"}, {"id": "B", "text": "Its future is uncertain"}, {"id": "C", "text": "Most firms have rejected it"}]	3	13	What does the writer suggest about the hybrid model?	multiple_choice	2026-11-26 18:28:29.624782+07
"A"	2026-11-26 18:28:29.627711+07	1	3	\N	[{"id": "A", "text": "reproduce"}, {"id": "B", "text": "record"}, {"id": "C", "text": "reject"}]	3	14	In paragraph C, 'replicate' is closest in meaning to:	multiple_choice	2026-11-26 18:28:29.627711+07
"B"	2026-11-26 18:28:29.630555+07	1	3	\N	[{"id": "A", "text": "They prefer remote work"}, {"id": "B", "text": "They learn informally from experienced colleagues"}, {"id": "C", "text": "They work longer hours at home"}]	3	15	Why does the writer mention junior staff?	multiple_choice	2026-11-26 18:28:29.630555+07
"B"	2026-11-26 18:28:29.634481+07	1	3	'Neither' takes a singular verb: 'was'.	[{"id": "A", "text": "Neither of the reports"}, {"id": "B", "text": "were"}, {"id": "C", "text": "finished"}, {"id": "D", "text": "on time."}]	\N	16	Which part of the sentence contains an error?	error_identification	2026-11-26 18:28:29.634481+07
"B"	2026-11-26 18:28:29.637555+07	1	3	\N	[{"id": "A", "text": "studied"}, {"id": "B", "text": "had studied"}, {"id": "C", "text": "has studied"}]	\N	17	If she ______ harder last year, she would have passed the exam.	multiple_choice	2026-11-26 18:28:29.637555+07
"B"	2026-11-26 18:28:29.640087+07	1	4	\N	[{"id": "A", "text": "he missed"}, {"id": "B", "text": "did he miss"}, {"id": "C", "text": "he did miss"}]	\N	18	Not only ______ the deadline, but he also went over budget.	multiple_choice	2026-11-26 18:28:29.640087+07
"B"	2026-11-26 18:28:29.642903+07	1	4	\N	[{"id": "A", "text": "I have heard"}, {"id": "B", "text": "have I heard"}, {"id": "C", "text": "I heard"}]	\N	19	Rarely ______ such a clear explanation.	multiple_choice	2026-11-26 18:28:29.642903+07
"B"	2026-11-26 18:28:29.645992+07	1	2	\N	[{"id": "A", "text": "Therefore"}, {"id": "B", "text": "However"}, {"id": "C", "text": "For example"}]	\N	20	Public transport is cheap. ______, it is often overcrowded.	multiple_choice	2026-11-26 18:28:29.645992+07
"B"	2026-11-26 18:28:29.648498+07	1	3	\N	[{"id": "A", "text": "make"}, {"id": "B", "text": "take"}, {"id": "C", "text": "do"}]	\N	21	The government should ______ measures to reduce air pollution.	multiple_choice	2026-11-26 18:28:29.648498+07
["has risen"]	2026-11-26 18:28:29.65073+07	1	3	\N	\N	\N	22	The number of international students ______ (rise) steadily since 2010.	gap_fill	2026-11-26 18:28:29.65073+07
"B"	2026-11-26 18:28:29.653029+07	1	5	\N	[{"id": "A", "text": "would leave"}, {"id": "B", "text": "would have left"}, {"id": "C", "text": "will leave"}]	\N	23	Had I known about the traffic, I ______ earlier.	multiple_choice	2026-11-26 18:28:29.653029+07
"B"	2026-11-26 18:28:29.656553+07	1	3	\N	[{"id": "A", "text": "PHO-to-gra-phy"}, {"id": "B", "text": "pho-TO-gra-phy"}, {"id": "C", "text": "pho-to-GRA-phy"}]	\N	24	Which syllable is stressed in 'photography'?	multiple_choice	2026-11-26 18:28:29.656553+07
"C"	2026-11-26 18:28:29.659053+07	1	3	'deCIDE' is stressed on the second syllable; the nouns on the first.	[{"id": "A", "text": "record (noun)"}, {"id": "B", "text": "present (noun)"}, {"id": "C", "text": "decide"}]	\N	25	Which word has a different stress pattern from the other two?	multiple_choice	2026-11-26 18:28:29.659053+07
"C"	2026-11-26 18:28:29.661367+07	1	2	\N	[{"id": "A", "text": "/t/"}, {"id": "B", "text": "/d/"}, {"id": "C", "text": "/ɪd/"}]	\N	26	How is the -ed ending pronounced in 'wanted'?	multiple_choice	2026-11-26 18:28:29.661367+07
"B"	2026-11-26 18:28:29.663864+07	1	2	\N	[{"id": "A", "text": "ship"}, {"id": "B", "text": "sheep"}, {"id": "C", "text": "chip"}]	\N	27	Which word has a different vowel sound?	multiple_choice	2026-11-26 18:28:29.663864+07
"B"	2026-11-26 18:28:29.666206+07	1	3	\N	[{"id": "A", "text": "said"}, {"id": "B", "text": "Tuesday"}, {"id": "C", "text": "not"}]	\N	28	In 'I said Tuesday, not Thursday', which word carries the main stress?	multiple_choice	2026-11-26 18:28:29.666206+07
"B"	2026-11-26 18:28:29.668743+07	1	3	\N	[{"id": "A", "text": "Yes."}, {"id": "B", "text": "Well, to be honest, I'm not a great cook, but I enjoy making simple dishes."}, {"id": "C", "text": "Cooking is an activity that people do."}]	\N	29	Examiner: 'Do you like cooking?' Which answer sounds most natural and fluent?	multiple_choice	2026-11-26 18:28:29.668743+07
"A"	2026-11-26 18:28:29.672768+07	1	3	\N	[{"id": "A", "text": "worn out"}, {"id": "B", "text": "tired very"}, {"id": "C", "text": "much tired"}]	\N	30	Which phrase best replaces 'very tired' in a Band 7+ answer?	multiple_choice	2026-11-26 18:28:29.672768+07
["Okafor"]	2026-11-26 18:28:29.694246+07	2	3	\N	\N	4	31	Name: ______	gap_fill	2026-11-26 18:28:29.694246+07
["7", "seven"]	2026-11-26 18:28:29.6965+07	2	3	She changes six to seven.	\N	4	32	Number of people: ______	gap_fill	2026-11-26 18:28:29.6965+07
"B"	2026-11-26 18:28:29.69958+07	2	3	\N	[{"id": "A", "text": "7:00"}, {"id": "B", "text": "7:30"}, {"id": "C", "text": "6:30"}]	4	33	What time is the booking?	multiple_choice	2026-11-26 18:28:29.69958+07
["0161 498 0723", "01614980723"]	2026-11-26 18:28:29.702258+07	2	3	\N	\N	4	34	Contact number: ______	gap_fill	2026-11-26 18:28:29.702258+07
"false"	2026-11-26 18:28:29.724723+07	2	3	\N	\N	5	35	Coffee was first grown in Egypt.	true_false_not_given	2026-11-26 18:28:29.724723+07
"not_given"	2026-11-26 18:28:29.727411+07	2	3	\N	\N	5	36	London's coffee houses were especially popular with students.	true_false_not_given	2026-11-26 18:28:29.727411+07
"true"	2026-11-26 18:28:29.730128+07	2	3	'Back down within days' is paraphrased as 'quickly abandoned'.	\N	5	37	Charles II's attempt to close the coffee houses was quickly abandoned.	true_false_not_given	2026-11-26 18:28:29.730128+07
"B"	2026-11-26 18:28:29.733144+07	2	3	\N	[{"id": "A", "text": "They trained teachers"}, {"id": "B", "text": "A cheap cup gave access to debate"}, {"id": "C", "text": "Universities owned them"}]	5	38	Why were coffee houses called 'penny universities'?	multiple_choice	2026-11-26 18:28:29.733144+07
"B"	2026-11-26 18:28:29.756053+07	2	3	\N	[{"id": "A", "text": "we have seen"}, {"id": "B", "text": "have we seen"}, {"id": "C", "text": "we saw"}]	\N	39	Seldom ______ so much rain in a single week.	multiple_choice	2026-11-26 18:28:29.756053+07
"B"	2026-11-26 18:28:29.758687+07	2	3	\N	[{"id": "A", "text": "I had sat down"}, {"id": "B", "text": "had I sat down"}, {"id": "C", "text": "I sat down"}]	\N	40	No sooner ______ than the phone rang.	multiple_choice	2026-11-26 18:28:29.758687+07
"A"	2026-11-26 18:28:29.7615+07	2	3	\N	[{"id": "A", "text": "have"}, {"id": "B", "text": "having"}, {"id": "C", "text": "had"}]	\N	41	Should you ______ any questions, please contact the office.	multiple_choice	2026-11-26 18:28:29.7615+07
"B"	2026-11-26 18:28:29.764709+07	2	3	After 'Under no circumstances', invert: 'should you'.	[{"id": "A", "text": "Under no circumstances"}, {"id": "B", "text": "you should"}, {"id": "C", "text": "share"}, {"id": "D", "text": "your password."}]	\N	42	Which part of the sentence contains an error?	error_identification	2026-11-26 18:28:29.764709+07
["Posts"]	2026-11-29 16:51:40.597543+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	45	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:51:40.597543+07
["Posts"]	2026-11-29 16:52:10.27441+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	46	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:10.27441+07
["Posts"]	2026-11-29 16:52:13.457249+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	47	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:13.457249+07
["Antlers"]	2026-11-27 10:18:13.522295+07	2	3	"First, Neolithic* Britons used primitive tools, which may have been fashioned out of deer antlers, to dig a massive circular ditch and bank, or henge."	\N	6	43	Construction - Stage 1: the ditch and henge were dug, possibly using tools made from ........................................	gap_fill	2026-11-29 16:50:48.882261+07
["Posts"]	2026-11-29 16:51:35.334702+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	44	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:51:35.334702+07
["Posts"]	2026-11-29 16:52:13.66598+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	48	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:13.66598+07
["Posts"]	2026-11-29 16:52:13.899739+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	49	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:13.899739+07
["Posts"]	2026-11-29 16:52:14.071304+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	50	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:14.071304+07
["Posts"]	2026-11-29 16:52:14.241775+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	51	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:14.241775+07
["Posts"]	2026-11-29 16:52:14.41301+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	52	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:14.41301+07
["Posts"]	2026-11-29 16:52:14.571836+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	53	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:14.571836+07
["Posts"]	2026-11-29 16:52:14.74593+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	54	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:14.74593+07
["Posts"]	2026-11-29 16:52:14.904936+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	55	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:14.904936+07
["Posts"]	2026-11-29 16:52:15.075893+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	56	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:15.075893+07
["Posts"]	2026-11-29 16:52:15.343808+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	57	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:15.343808+07
["Posts"]	2026-11-29 16:52:15.418341+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	58	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:15.418341+07
["Posts"]	2026-11-29 16:52:15.591359+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	59	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:15.591359+07
["Posts"]	2026-11-29 16:52:15.752707+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	60	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:15.752707+07
["Posts"]	2026-11-29 16:52:15.935258+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	61	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:15.935258+07
["Posts"]	2026-11-29 16:52:16.082969+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	62	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:16.082969+07
["Posts"]	2026-11-29 16:52:16.388685+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	63	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:16.388685+07
["Posts"]	2026-11-29 16:52:31.747508+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	64	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:31.747508+07
["Posts"]	2026-11-29 16:52:32.689765+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	65	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:32.689765+07
["Posts"]	2026-11-29 16:52:32.854179+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	66	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:32.854179+07
["Posts"]	2026-11-29 16:52:33.033372+07	2	3	"Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars."	\N	6	67	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:52:33.033372+07
["Posts"]	2026-11-29 16:56:08.168193+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	68	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:08.168193+07
["Posts"]	2026-11-29 16:56:09.425442+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	69	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:09.425442+07
["Posts"]	2026-11-29 16:56:10.090283+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	70	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:10.090283+07
["Posts"]	2026-11-29 16:56:10.27224+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	71	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:10.27224+07
["Posts"]	2026-11-29 16:56:10.457258+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	72	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:10.457258+07
["Posts"]	2026-11-29 16:56:10.643295+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	73	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:10.643295+07
["Posts"]	2026-11-29 16:56:10.804515+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	74	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:10.804515+07
["Posts"]	2026-11-29 16:56:11.039036+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	75	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:11.039036+07
["Posts"]	2026-11-29 16:56:11.397549+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	76	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:11.397549+07
["Posts"]	2026-11-29 16:56:11.6199+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	77	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:11.6199+07
["Posts"]	2026-11-29 16:56:11.831584+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	78	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:11.831584+07
["Posts"]	2026-11-29 16:56:12.029145+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	79	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:12.029145+07
["Posts"]	2026-11-29 16:56:12.224277+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	80	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:12.224277+07
["Posts"]	2026-11-29 16:56:12.458594+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	81	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:12.458594+07
["Posts"]	2026-11-29 16:56:13.84729+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	82	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:13.84729+07
["Posts"]	2026-11-29 16:56:15.413458+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	83	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:15.413458+07
["Posts"]	2026-11-29 16:56:15.563602+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	84	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:15.563602+07
["Posts"]	2026-11-29 16:56:15.748175+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	85	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:15.748175+07
["Posts"]	2026-11-29 16:56:15.955497+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	86	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:15.955497+07
["Posts"]	2026-11-29 16:56:16.155018+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	87	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:16.155018+07
["Posts"]	2026-11-29 16:56:16.364154+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	88	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:16.364154+07
["Posts"]	2026-11-29 16:56:16.512151+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	89	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:16.512151+07
["Posts"]	2026-11-29 16:56:16.72113+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	90	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:16.72113+07
["Posts"]	2026-11-29 16:56:16.997863+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	91	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:16.997863+07
["Posts"]	2026-11-29 16:56:19.155355+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	92	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:19.155355+07
["Posts"]	2026-11-29 16:56:19.797841+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	93	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:19.797841+07
["Posts"]	2026-11-29 16:56:20.058177+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	94	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:20.058177+07
["Posts"]	2026-11-29 16:56:20.321844+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	95	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:20.321844+07
["Posts"]	2026-11-29 16:56:20.578368+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	96	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:20.578368+07
["Posts"]	2026-11-29 16:56:20.775228+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	97	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:20.775228+07
["Posts"]	2026-11-29 16:56:21.006582+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	98	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:21.006582+07
["Posts"]	2026-11-29 16:56:21.19408+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	99	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:21.19408+07
["Posts"]	2026-11-29 16:56:21.431784+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	100	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:21.431784+07
["Posts"]	2026-11-29 16:56:33.539896+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	6	101	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 16:56:33.539896+07
["Posts"]	2026-11-29 17:31:58.51027+07	2	2	Deep pits dating back to that era and located within the circle may have once held a ring of timber posts, according to some scholars.	\N	7	103	Construction - Stage 1: ........................................ may have been arranged in deep pits inside the circle	gap_fill	2026-11-29 18:36:15.136816+07
["Druids"]	2026-11-29 18:33:10.279996+07	2	2	But who were the builders of Stonehenge? In the 17th century, archaeologist John Aubrey made the claim that Stonehenge was the work of druids, who had important religious, judicial and political roles in Celtic" society.	\N	7	107	Builders: a theory arose in the 17th century that its builders were Celtic ........................................	gap_fill	2026-11-29 18:33:10.279996+07
["Burial"]	2026-11-29 18:33:48.299008+07	2	2	While there is consensus among the majority of modern scholars that Stonehenge once served the function of burial ground, they have yet to determine what other purposes it had.	\N	7	108	Purpose: many experts agree it has been used as a ........................................ site	gap_fill	2026-11-29 18:33:48.299008+07
["Calendar"]	2026-11-29 18:34:29.237433+07	2	2	In the 1960s, the astronomer Gerald Hawkins suggested that the cluster of megalithic stones operated as a form of calendar, with different points corresponding to astrological phenomena such as solstices, equinoxes and eclipses occurring at different times of the year.	\N	7	109	Purpose: in the 1960s, it was suggested that it worked as a kind of ........................................	gap_fill	2026-11-29 18:34:29.237433+07
["Tree trunks"]	2026-11-29 17:33:58.211707+07	2	2	According to one long-standing theory among archaeologists, Stonehenge's builders fashioned sledges and rollers out of tree trunks to lug the bluestones from the Preseli Hills.	\N	7	104	Construction - Stage 2: archaeological: builders used ........................................ to make sledges and rollers	gap_fill	2026-11-29 18:36:29.215838+07
"false"	2026-11-29 18:41:06.974386+07	2	3	But who were the builders of Stonehenge? In the 17th century, archaeologist John Aubrey made the claim that Stonehenge was the work of druids, who had important religious, judicial and political roles in Celtic" society. This theory was widely popularized by the antiquarian William Stukeley, who had unearthed primitive graves at the site. Even today, people who identify as modern druids continue to gather at Stonehenge for the summer solstice. However, in the mid-20th century, radiocarbon dating demonstrated that Stonehenge stood more than 1,000 years before the Celts inhabited the region.	\N	7	112	John Aubrey's claim about Stonehenge was supported by 20th-century findings.	true_false_not_given	2026-11-29 18:41:06.974386+07
"true"	2026-11-29 18:42:16.420421+07	2	3	Many modern historians and archaeologists now agree that several distinct tribes of people contributed to Stonehenge, each undertaking a different phase of its construction. Bones, tools and other artefacts found on the site seem to support this hypothesis. The first stage was achieved by Neolithic agrarians who were likely to have been indigenous to the British Isles. Later, it is believed, groups with advanced tools and a more communal way of life left their mark on the site. Some believe that they were immigrants from the European continent, while others maintain that they were probably native Britons, descended from the original builders.	\N	7	113	Objects discovered at Stonehenge seem to indicate that it was constructed by a number of different groups of people.	true_false_not_given	2026-11-29 18:42:16.420421+07
"not_given"	2026-11-29 18:42:52.500153+07	2	4	\N	\N	7	114	Criticism of Gerald Hawkins' theory about Stonehenge has come mainly from other astronomers.	true_false_not_given	2026-11-29 18:45:10.388144+07
["Antlers"]	2026-11-29 17:30:46.622802+07	2	2	First, Neolithic* Britons used primitive tools, which may have been fashioned out of deer antlers, to dig a massive circular ditch and bank, or henge.	\N	7	102	Construction - Stage 1: the ditch and henge were dug, possibly using tools made from ........................................	gap_fill	2026-11-29 18:46:42.95659+07
["oxen"]	2026-11-29 18:28:04.117124+07	2	2	More recent archaeological hypotheses have them transporting the bluestones with supersized wicker baskets on a combination of ball bearings and long grooved planks, hauled by oxen.	\N	7	105	Construction - Stage 2: archaeological: ........................................ pulled them on giant baskets	gap_fill	2026-11-29 18:45:59.707513+07
["Glaciers"]	2026-11-29 18:29:15.54529+07	2	2	Challenging the classic image of industrious builders pushing, carting, rolling or hauling giant stones from faraway Wales, some scientists have suggested that it was glaciers, not humans, that carried the bluestones to Salisbury Plain.	\N	7	106	Construction - Stage 2: geological: they were brought from Wales by .......................................	gap_fill	2026-11-29 18:36:35.359171+07
"true"	2026-11-29 18:38:34.319938+07	2	3	The third phase of construction took place around 2000 BCE. At this point, sandstone slabs - known as 'sarsens' - were arranged into an outer crescent or ring; some were assembled into the iconic three-pieced structures called trilithons that stand tall in the centre of Stonehenge. Some 50 of these stones are now visible on the site, which may once have contained many more. Radiocarbon dating has revealed that work continued at Stonehenge until roughly 1600 BCE, with the bluestones in particular being repositioned multiple times.	\N	7	110	During the third phase of construction, sandstone slabs were placed in both the outer areas and the middle of the Stonehenge site.	true_false_not_given	2026-11-29 18:38:34.319938+07
"false"	2026-11-29 18:40:08.492198+07	2	3	The third phase of construction took place around 2000 BCE. At this point, sandstone slabs - known as 'sarsens' - were arranged into an outer crescent or ring; some were assembled into the iconic three-pieced structures called trilithons that stand tall in the centre of Stonehenge. Some 50 of these stones are now visible on the site, which may once have contained many more. Radiocarbon dating has revealed that work continued at Stonehenge until roughly 1600 BCE, with the bluestones in particular being repositioned multiple times.	\N	7	111	There is scientific proof that the bluestones stood in the same spot until approximately 1600 BCE.	true_false_not_given	2026-11-29 18:40:08.492198+07
"A"	2026-11-29 19:02:37.7282+07	2	4	\N	[{"id": "A", "text": "explaining why machines will be able to outperform humans"}, {"id": "B", "text": "describing the characteristics that humans and machines share"}, {"id": "C", "text": "giving information about the development of machine intelligence"}, {"id": "D", "text": "indicating which aspects of humans are the most advanced"}]	8	116	What is the writer doing in the second paragraph?	multiple_choice	2026-11-29 19:02:37.7282+07
"C"	2026-11-29 19:01:33.803935+07	2	4	\N	[{"id": "A", "text": "It is difficult to predict how quickly AI will progress."}, {"id": "B", "text": "Much can be learned about the use of AI in chess machines."}, {"id": "C", "text": "The future is unlikely to see limitations on the capabilities of AI."}, {"id": "D", "text": "Experts disagree on which specialised tasks AI will be able to perform."}]	8	115	What point does the writer make about AI in the first paragraph?	multiple_choice	2026-11-29 19:03:01.139411+07
"B"	2026-11-29 19:04:07.950338+07	2	4	\N	[{"id": "A", "text": "to compare different visions of progress"}, {"id": "B", "text": "to illustrate that poorly defined objectives can go wrong"}, {"id": "C", "text": "to emphasise the need for cooperation"}, {"id": "D", "text": "to point out the financial advantages of a course of action"}]	8	117	Why does the writer mention the story of King Midas?	multiple_choice	2026-11-29 19:04:07.950338+07
"D"	2026-11-29 19:06:55.645032+07	2	4	\N	[{"id": "A", "text": "encouraging humans to behave in a more principled way"}, {"id": "B", "text": "deciding which values we want AI to share with us"}, {"id": "C", "text": "creating a better world for all creatures on the planet"}, {"id": "D", "text": "ensuring AI is more human-friendly than we are ourselves"}]	8	118	What challenge does the writer refer to in the fourth paragraph?	multiple_choice	2026-11-29 19:06:55.645032+07
"C"	2026-11-29 19:07:53.45339+07	2	4	\N	[{"id": "A", "text": "The safety of machines will become a key issue."}, {"id": "B", "text": "It is hard to know what impact machines will have on the world."}, {"id": "C", "text": "Machines will be superior to humans in certain respects."}, {"id": "D", "text": "Many humans will oppose machines having a wider role."}]	8	119	What does the writer suggest about the future of AI in the fifth paragraph?	multiple_choice	2026-11-29 19:07:53.45339+07
"D"	2026-11-29 19:08:55.33831+07	2	4	\N	[{"id": "A", "text": "More intelligent machines will result in greater abuses of power."}, {"id": "B", "text": "Machine learning will share very few features with human learning."}, {"id": "C", "text": "There are a limited number of people with the knowledge to program machines."}, {"id": "D", "text": "Human shortcomings will make creating the machines we need more difficult."}]	8	120	Which of the following best summarises the writer's argument in the sixth paragraph?	multiple_choice	2026-11-29 19:08:55.33831+07
"true"	2026-11-29 19:14:12.652722+07	2	3	Machines who are better than us at sticking to the moral high ground may be expected to discourage some of the lapses we presently take for granted. We might lose our freedom to discriminate in favour of our own communities	\N	8	121	Machines with the ability to make moral decisions may prevent us from promoting the interests of our communities.	true_false_not_given	2026-11-29 19:14:12.652722+07
"not_given"	2026-11-29 19:14:52.670827+07	2	3	\N	\N	8	122	Silicon police would need to exist in large numbers in order to be effective.	true_false_not_given	2026-11-29 19:14:52.670827+07
"false"	2026-11-29 19:15:28.04028+07	2	3	But are we ready for ethical silicon police limiting our options? They might be so good at doing it that we won’t notice them; but few of us are likely to welcome such a future.	\N	8	123	Many people are comfortable with the prospect of their independence being restricted by machines.	true_false_not_given	2026-11-29 19:15:28.04028+07
{"1": "iii", "2": "i", "3": "v"}	2026-11-29 19:24:05.63308+07	2	4	\N	{"items": [{"id": "1", "text": "11"}, {"id": "2", "text": "12"}, {"id": "3", "text": "13"}], "choices": [{"id": "i", "text": "medical practitioners"}, {"id": "ii", "text": "specialised tasks"}, {"id": "iii", "text": "available resources"}, {"id": "iv", "text": "reduced illness"}, {"id": "v", "text": "professional authority"}, {"id": "vi", "text": "technology experts"}]}	8	125	Using AI in the UK health system\nAI currently has a limited role in the way 11 ............................... are allocated in the health service. The positive aspect of AI having a bigger role is that it would be more efficient and lead to patient benefits. However, such a change would result, for example, in certain 12 ............................... not having their current level of 13 ............................... . It is therefore important that AI goals are appropriate so that discriminatory practices could be avoided.	matching	2026-11-29 19:24:38.055462+07
"true"	2026-11-29 19:16:14.284202+07	2	3	It is not yet clear whether this is possible, but if it is, it will require a cooperative spirit, and a willingness to set aside self-interest.	\N	8	124	If we want to ensure that machines act in our best interests, we all need to work together.	true_false_not_given	2026-11-29 19:25:07.488095+07
"false"	2026-11-29 19:40:19.064074+07	2	3	“Indeed, this idea of taking full advantage of the interior spaces wasn’t implemented until the 1920s and 1930s, with the birth of the Modernist movement.”	\N	9	129	Leonardo da Vinci’s ‘ideal city’ was constructed in the 15th century.	true_false_not_given	2026-11-29 19:40:19.064074+07
"not_given"	2026-11-29 19:35:39.238645+07	2	4	“Today, the world is on the cusp of a climate crisis, which is predicted to cause widespread displacement, extinctions and death, if left unaddressed.”	\N	9	127	The current climate crisis is predicted to cause more deaths than the plague.	true_false_not_given	2026-11-29 19:37:15.063343+07
"not_given"	2026-11-29 19:35:09.110485+07	2	4	“The word ‘genius’ is universally associated with the name of Leonardo da Vinci….Five hundred years have passed since Leonardo died in his home at Chateau du Clos Luce, outside Tours, France.”	\N	9	126	People first referred to Leonardo da Vinci as a genius 500 years ago.	true_false_not_given	2026-11-29 19:37:32.682006+07
"true"	2026-11-29 19:38:50.966206+07	2	3	“Then, as now, radical solutions were called for to revolutionise the way people lived and safeguard humanity against catastrophe.”	\N	9	128	Some of the challenges we face today can be compared to those of earlier times.	true_false_not_given	2026-11-29 19:38:50.966206+07
"true"	2026-11-29 19:41:08.11642+07	2	3	“Yet given that unsustainable urban models are a key cause of global climate change today, it’s only natural to wonder how Leonardo might have changed the shape of modern cities.”	\N	9	130	Poor town planning is a major contributor to climate change.	true_false_not_given	2026-11-29 19:41:08.11642+07
"not_given"	2026-11-29 19:42:25.321031+07	2	3	“The rigour and method behind the conscious conception of a city had been largely missing in Western thought until the moment when prominent Renaissance men pushed forward large-scale urban projects in Italy, such as the reconfiguration of the town of Pienza and the expansion of the city of Ferrara.”	\N	9	131	In Renaissance times, local people fought against the changes to Pienza and Ferrara.	true_false_not_given	2026-11-29 19:42:25.321031+07
"false"	2026-11-29 19:42:58.330843+07	2	3	“It is not easy to identify a coordinated vision of Leonardo’s ideal city because of his disordered way of working with notes and sketches.”	\N	9	132	Leonardo da Vinci maintained organized documentation of his design work.	true_false_not_given	2026-11-29 19:42:58.330843+07
["transport"]	2026-11-29 19:48:40.552435+07	2	4	\N	\N	9	133	A collection of Leonardo da Vinci's paperwork reveals his design of a new city beside the Ticino River. This was to provide better 8 .................................... for trade and a less polluted environment.	gap_fill	2026-11-29 19:48:40.552435+07
["staircases"]	2026-11-29 19:49:20.82321+07	2	4	\N	\N	9	134	Although Leonardo da Vinci's city shared many of the ideals of his time, some of his innovations were considered unconventional in their design. They included features that can be seen in some tower blocks today, such as 9 .................................... on the exterior of a building.	gap_fill	2026-11-29 19:49:20.82321+07
["engineering"]	2026-11-29 19:49:57.905831+07	2	4	\N	\N	9	135	Leonardo da Vinci wasn't only an architect. His expertise in 10 .................................... was evident in his plans for artificial canals within his ideal city. He also believed that the height of houses should relate to the width of streets in case earthquakes occurred.	gap_fill	2026-11-29 19:49:57.905831+07
["rule"]	2026-11-29 19:51:04.303408+07	2	4	\N	\N	9	136	He also believed that the height of houses should relate to the width of streets in case earthquakes occurred. The design of many cities in Italy today follows this 11 .................................... .	gap_fill	2026-11-29 19:51:04.303408+07
["Roman"]	2026-11-29 19:51:30.174515+07	2	4	\N	\N	9	137	While some cities from 12 .................................... times have aspects that can also be found in Leonardo's designs, his ideas weren't put into practice until long after his death.	gap_fill	2026-11-29 19:51:30.174515+07
["Paris"]	2026-11-29 19:51:57.128194+07	2	4	\N	\N	9	138	13 .................................... is one example of a city that was redesigned in the 19th century in the way that Leonardo had envisaged.	gap_fill	2026-11-29 19:51:57.128194+07
["outwards"]	2026-11-29 19:53:14.095971+07	2	4	\N	\N	9	139	His ideas are also relevant to today's world, where building 14 .................................... no longer seems to be the best approach.	gap_fill	2026-11-29 19:53:14.095971+07
["training"]	2026-12-03 17:01:50.213873+07	2	3	\N	\N	10	140	Benefits: 1 ............................... provided for all staff	gap_fill	2026-12-03 17:01:50.213873+07
["discount"]	2026-12-03 17:02:19.649386+07	2	3	\N	\N	10	141	Benefits: 2 ............................... during weekdays at all Milo's Restaurants	gap_fill	2026-12-03 17:02:19.649386+07
["taxi"]	2026-12-03 17:02:45.619823+07	2	3	\N	\N	10	142	Benefits: 3 ............................... provided after midnight	gap_fill	2026-12-03 17:02:45.619823+07
["service"]	2026-12-03 17:03:57.610179+07	2	3	\N	\N	10	143	Person specification: must care about maintaining a high standard of 4 ...............................	gap_fill	2026-12-03 17:03:57.610179+07
["English"]	2026-12-03 17:04:13.186091+07	2	3	\N	\N	10	144	Person specification: must have a qualification in 5 ...............................	gap_fill	2026-12-03 17:04:13.186091+07
["Wivenhoe"]	2026-12-03 17:06:39.64004+07	2	3	\N	\N	10	145	Breakfast supervisor. Location: 6 ............... Street	gap_fill	2026-12-03 17:06:39.64004+07
["equipment"]	2026-12-03 17:07:02.888931+07	2	3	\N	\N	10	146	Breakfast supervisor. Responsibilities include: Making sure 7 ............... is clean	gap_fill	2026-12-03 17:07:02.888931+07
["9.75"]	2026-12-03 17:07:26.214528+07	2	3	\N	\N	10	147	Breakfast supervisor. Pay and conditions: Starting salary 8 £ ............... per hour	gap_fill	2026-12-03 17:07:26.214528+07
["deliveries"]	2026-12-03 17:07:50.519263+07	2	3	\N	\N	10	148	Junior chef. Responsibilities include: Maintaining stock and organising 9 ...............	gap_fill	2026-12-03 17:07:50.519263+07
["Sunday"]	2026-12-03 17:08:04.448866+07	2	3	\N	\N	10	149	Junior chef. Pay and conditions:  No work on a 10 ............... once a month	gap_fill	2026-12-03 17:08:04.448866+07
{"1": "ii", "2": "iii"}	2026-12-03 17:21:43.914553+07	2	3	\N	{"items": [{"id": "1", "text": "-"}, {"id": "2", "text": "-"}], "choices": [{"id": "i", "text": "A the facilities for cyclists"}, {"id": "ii", "text": "B the impact on the environment"}, {"id": "iii", "text": "C the encouragement of good relations between residents"}, {"id": "iv", "text": "D the low cost of all the accommodation"}, {"id": "v", "text": "E the rural location"}]}	\N	151	Questions 3 and 4\nChoose TWO letters, A-E.\n\nWhich TWO aspects of the planned housing development have people given positive feedback about?	matching	2026-12-03 17:21:43.914553+07
{"1": "ii", "2": "v"}	2026-12-03 17:19:24.866499+07	2	3	\N	{"items": [{"id": "1", "text": "-"}, {"id": "2", "text": "-"}], "choices": [{"id": "i", "text": "A. It has suitable geographical features."}, {"id": "ii", "text": "B. There is easy access to local facilities."}, {"id": "iii", "text": "C. It has good connections with the airport."}, {"id": "iv", "text": "D. The land is of little agricultural value."}, {"id": "v", "text": "E. It will be convenient for workers."}]}	\N	150	Question 1 and 2\nChoose TWO letters, A-E.\n\nWhat are the TWO main reasons why this site has been chosen for the housing development?	matching	2026-12-03 17:22:01.709403+07
{"1": "vii", "2": "iii", "3": "iv", "4": "ii", "5": "viii", "6": "i"}	2026-12-03 17:25:44.069545+07	2	4	\N	{"items": [{"id": "1", "text": "5"}, {"id": "2", "text": "6"}, {"id": "3", "text": "7"}, {"id": "4", "text": "8"}, {"id": "5", "text": "9"}, {"id": "6", "text": "10"}], "choices": [{"id": "i", "text": "A"}, {"id": "ii", "text": "B"}, {"id": "iii", "text": "C"}, {"id": "iv", "text": "D"}, {"id": "v", "text": "E"}, {"id": "vi", "text": "F"}, {"id": "vii", "text": "G"}, {"id": "viii", "text": "H"}, {"id": "ix", "text": "I"}]}	11	152	Questions 5-10\n\nLabel the map in the link below. \n<https://drive.google.com/file/d/1fMfw_21W14qB9NkBGZHlNIncezXbIXcF/view?usp=drive_link> \n\nMatch the correct letter, A–I, next to Items 5-10	matching	2026-12-03 17:25:44.069545+07
"A"	2026-12-03 17:37:37.232881+07	2	3	\N	[{"id": "A", "text": "the number of places producing them"}, {"id": "B", "text": "the contradictions in them"}, {"id": "C", "text": "the lack of scientific data to support them"}]	\N	154	What surprised Adam about observations made at the time?	multiple_choice	2026-12-03 17:37:37.232881+07
"C"	2026-12-03 17:34:34.431145+07	2	3	\N	[{"id": "A", "text": "It was the most severe eruption in modern times."}, {"id": "B", "text": "It led to the formal study of volcanoes."}, {"id": "C", "text": "It had a profound effect on society."}]	\N	153	Why do the students think the Laki eruption of 1783 is so important?	multiple_choice	2026-12-03 17:37:55.303109+07
"B"	2026-12-03 17:38:42.282198+07	2	3	\N	[{"id": "A", "text": "People thought it was similar to ordinary fog."}, {"id": "B", "text": "It was associated with health issues."}, {"id": "C", "text": "It completely blocked out the sun for weeks."}]	\N	155	According to Michelle, what did the contemporary sources say about the Laki haze?	multiple_choice	2026-12-03 17:38:42.282198+07
"B"	2026-12-03 17:39:11.177501+07	2	3	\N	[{"id": "A", "text": "came to the wrong conclusion about the cause of the haze."}, {"id": "B", "text": "was the first to identify the reason for the haze."}, {"id": "C", "text": "supported the opinions of other observers about the haze."}]	\N	156	Adam corrects Michelle when she claims that Benjamin Franklin	multiple_choice	2026-12-03 17:39:11.177501+07
{"1": "i", "2": "ii"}	2026-12-03 17:41:17.494349+07	2	3	\N	{"items": [{"id": "1", "text": "-"}, {"id": "2", "text": "-"}], "choices": [{"id": "i", "text": "A how widespread the effects were"}, {"id": "ii", "text": "B how long-lasting the effects were"}, {"id": "iii", "text": "C the number of deaths it caused"}, {"id": "iv", "text": "D the speed at which the volcanic ash cloud spread"}, {"id": "v", "text": "E how people ignored the warning signs"}]}	\N	157	Questions 5 and 6\nChoose TWO letters, A-E.\n\nWhich TWO issues following the Laki eruption surprised the students?	matching	2026-12-03 17:41:17.494349+07
{"1": "iv", "2": "i", "3": "iii", "4": "vi"}	2026-12-03 17:46:37.866571+07	2	3	\N	{"items": [{"id": "1", "text": "7. Iceland"}, {"id": "2", "text": "8. Egypt"}, {"id": "3", "text": "9. UK"}, {"id": "4", "text": "10. USA"}], "choices": [{"id": "i", "text": "A This country suffered the most severe loss of life."}, {"id": "ii", "text": "B The impact on agriculture was predictable."}, {"id": "iii", "text": "C There was a significant increase in deaths of young people."}, {"id": "iv", "text": "D Animals suffered from a sickness."}, {"id": "v", "text": "E This country saw the highest rise in food prices in the world."}, {"id": "vi", "text": "F It caused a particularly harsh"}]}	\N	158	Questions 7-10 \n \nChoose FOUR answers from the box and write the correct letter, A-F, next to items 7-10.	matching	2026-12-03 17:46:37.866571+07
["convenient"]	2026-12-03 17:50:46.930375+07	2	3	\N	\N	12	159	Reason for choice of subject\n• They are 1 ............................... but can be overlooked by consumers and designers.	gap_fill	2026-12-03 17:50:46.930375+07
["suits"]	2026-12-03 17:51:33.226185+07	2	4	\N	\N	12	160	Pockets in men's clothes: Men started to wear 2 ............................... in the 18th century.	gap_fill	2026-12-03 17:51:33.226185+07
["tailor"]	2026-12-03 17:51:59.063246+07	2	4	\N	\N	12	161	Pockets in men's clothes: A 3 ............................... sewed pockets into the lining of the garments.	gap_fill	2026-12-03 17:51:59.063246+07
["profession"]	2026-12-03 17:52:25.819769+07	2	4	\N	\N	12	162	Pockets in men's clothes:  Bigger pockets might be made for men who belonged to a certain type of 4 ............................... .	gap_fill	2026-12-03 17:52:25.819769+07
["visible"]	2026-12-03 17:53:10.258441+07	2	3	\N	\N	12	163	Pockets in women's clothes: Women's pockets were less 5 ............................... than men's.	gap_fill	2026-12-03 17:53:10.258441+07
["string", "strings"]	2026-12-03 17:53:43.489673+07	2	3	\N	\N	12	164	Pockets in women's clothes: Pockets were produced in pairs using 6 ............................... to link them together.	gap_fill	2026-12-03 17:53:43.489673+07
["waist", "waists"]	2026-12-03 17:54:06.052129+07	2	4	\N	\N	12	165	Pockets in women's clothes: Pockets hung from the women's 7 ............................... under skirts and petticoats.	gap_fill	2026-12-03 17:54:06.052129+07
["perfume"]	2026-12-03 17:54:23.979439+07	2	4	\N	\N	12	166	Pockets in women's clothes: Items such as 8 ............................... could be reached through a gap in the material.	gap_fill	2026-12-03 17:54:23.979439+07
["image"]	2026-12-03 17:54:38.295627+07	2	4	\N	\N	12	167	Pockets in women's clothes: When dresses changed shape, hidden pockets had a negative effect on the 9 ............................... of women.	gap_fill	2026-12-03 17:54:38.295627+07
["handbag"]	2026-12-03 17:55:02.123645+07	2	4	\N	\N	12	168	Pockets in women's clothes: Bags called 'pouches' became popular, before women carried a 10 ............................... .	gap_fill	2026-12-03 17:55:02.123645+07
["Write at least 150 words."]	2026-12-03 18:02:45.596391+07	2	4	\N	\N	13	169	Write at least 150 words.	gap_fill	2026-12-03 18:02:45.596391+07
["Write at least 250 words"]	2026-12-03 18:05:59.464031+07	2	5	\N	\N	14	170	Write at least 250 words	gap_fill	2026-12-03 18:05:59.464031+07
\.


--
-- Data for Name: quiz_attempts; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.quiz_attempts (attempt_id, completed_at, mastery_changes, max_score, quiz_id, started_at, total_score, user_id) FROM stdin;
1	\N	\N	1	5	2026-11-29 16:40:59.008961+07	\N	3
\.


--
-- Data for Name: quiz_questions; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.quiz_questions (order_index, question_id, quiz_id) FROM stdin;
0	1	1
1	2	1
2	3	1
3	4	1
4	5	1
5	6	1
6	7	1
7	8	1
8	9	1
9	10	1
10	11	1
11	12	1
12	13	1
13	14	1
14	15	1
15	16	1
16	17	1
17	18	1
18	19	1
19	20	1
20	21	1
21	22	1
22	23	1
23	24	1
24	25	1
25	26	1
26	27	1
27	28	1
28	29	1
29	30	1
0	31	2
1	32	2
2	33	2
3	34	2
0	35	3
1	36	3
2	37	3
3	38	3
0	39	4
1	40	4
2	41	4
3	42	4
0	43	5
0	126	8
1	127	8
2	128	8
3	129	8
4	130	8
5	131	8
6	132	8
7	133	8
8	134	8
9	135	8
10	136	8
11	137	8
12	138	8
13	139	8
0	153	11
1	154	11
2	155	11
3	156	11
4	157	11
5	158	11
0	115	7
1	116	7
2	117	7
3	118	7
4	119	7
5	120	7
6	121	7
7	122	7
8	123	7
9	124	7
10	125	7
0	140	9
1	141	9
2	142	9
3	143	9
4	144	9
5	145	9
0	102	6
1	103	6
2	104	6
3	105	6
4	106	6
5	107	6
6	108	6
7	109	6
8	110	6
9	111	6
10	112	6
11	113	6
12	114	6
6	146	9
7	147	9
8	148	9
9	149	9
0	150	10
1	151	10
2	152	10
0	159	12
1	160	12
2	161	12
3	162	12
4	163	12
5	164	12
6	165	12
7	166	12
8	167	12
9	168	12
0	169	13
0	170	14
\.


--
-- Data for Name: quizzes; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.quizzes (created_at, created_by_id, description, kind, lesson_id, quiz_id, time_limit_seconds, title, updated_at) FROM stdin;
2026-11-26 18:28:29.577535+07	1	30 questions across all four skills. Sets your starting skill profile.	diagnostic	\N	1	2700	IELTS placement test	2026-11-26 18:28:29.577535+07
2026-11-26 18:28:29.692016+07	2	\N	lesson	1	2	\N	Numbers and spelling check	2026-11-26 18:28:29.692016+07
2026-11-26 18:28:29.722448+07	2	\N	lesson	7	3	\N	True / False / Not Given practice	2026-11-26 18:28:29.722448+07
2026-11-26 18:28:29.754759+07	2	\N	lesson	14	4	\N	Inversion check	2026-11-26 18:28:29.754759+07
2026-11-27 10:18:13.564505+07	2	\N	lesson	22	5	1200	READING PASSAGE  1 check	2026-11-27 17:30:42.980923+07
2026-11-29 17:30:46.637772+07	2	\N	lesson	23	6	1200	READING check	2026-11-29 18:43:03.914569+07
2026-11-29 19:01:33.819952+07	2	\N	lesson	24	7	\N	READING PASSAGE  2 check	2026-11-29 19:01:33.819952+07
2026-11-29 19:35:09.126026+07	2	\N	lesson	25	8	\N	READING PASSAGE 3 check	2026-11-29 19:35:09.126026+07
2026-12-03 17:01:50.278583+07	2	\N	lesson	26	9	\N	Listening Part 1 check	2026-12-03 17:01:50.278583+07
2026-12-03 17:19:24.93743+07	2	\N	lesson	27	10	\N	Listening Part 2 check	2026-12-03 17:19:24.93743+07
2026-12-03 17:34:34.464421+07	2	\N	lesson	28	11	\N	Listening Part 3 check	2026-12-03 17:34:34.464421+07
2026-12-03 17:50:46.946918+07	2	\N	lesson	29	12	\N	Listening Part 4 check	2026-12-03 17:50:46.946918+07
2026-12-03 18:02:45.615774+07	2	\N	lesson	30	13	1200	Writing Task 1 check	2026-12-03 18:02:55.401534+07
2026-12-03 18:05:59.481558+07	2	\N	lesson	31	14	2400	Writing Task 2 check	2026-12-03 18:06:03.647631+07
\.


--
-- Data for Name: recommendations; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.recommendations (clicked_at, created_at, lesson_id, mastery_prob, quiz_id, rank, rationale, recommendation_id, score, skill_id, source_attempt_id, user_id) FROM stdin;
\.


--
-- Data for Name: skills; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.skills (category, created_at, description, name, skill_code, skill_id) FROM stdin;
listening	2026-11-26 18:28:29.553727+07	Catching names, numbers, dates and spellings while filling in a form.	Form and note completion	L_FORM_COMPLETION	1
listening	2026-11-26 18:28:29.556131+07	Picking out a precise fact from a longer stretch of speech.	Listening for specific detail	L_SPECIFIC_DETAIL	2
listening	2026-11-26 18:28:29.557537+07	Following directions and locations on a map or plan.	Map and plan labelling	L_MAP_LABELLING	3
listening	2026-11-26 18:28:29.55893+07	Understanding why someone is speaking and their overall point.	Main idea and speaker purpose	L_GIST	4
listening	2026-11-26 18:28:29.560122+07	Ignoring options a speaker mentions and then corrects or rejects.	Handling distractors	L_DISTRACTORS	5
reading	2026-11-26 18:28:29.561333+07	Matching paragraphs to headings by their main idea.	Skimming for headings	R_SKIM_HEADINGS	6
reading	2026-11-26 18:28:29.562923+07	Locating a specific fact or figure quickly.	Scanning for detail	R_SCAN_DETAIL	7
reading	2026-11-26 18:28:29.56402+07	Deciding whether the text confirms, contradicts or says nothing about a claim.	True / False / Not Given	R_TFNG	8
reading	2026-11-26 18:28:29.56513+07	Reading between the lines to identify implied meaning and attitude.	Inference and writer's view	R_INFERENCE	9
reading	2026-11-26 18:28:29.566103+07	Recognising paraphrase and working out meaning from context.	Vocabulary in context	R_VOCAB_CONTEXT	10
writing	2026-11-26 18:28:29.567112+07	Choosing the right tense and making subjects and verbs agree.	Grammar: tenses and agreement	W_TENSES	11
writing	2026-11-26 18:28:29.568194+07	Forming zero to third and mixed conditionals.	Grammar: conditionals	W_CONDITIONALS	12
writing	2026-11-26 18:28:29.569362+07	Inverting subject and auxiliary after negative adverbials and in conditionals.	Grammar: inversion	W_INVERSION	13
writing	2026-11-26 18:28:29.570291+07	Connecting ideas with the right linking words.	Cohesion and linking devices	W_COHESION	14
writing	2026-11-26 18:28:29.571271+07	Using natural word partnerships such as 'take measures'.	Vocabulary: collocations	W_COLLOCATIONS	15
speaking	2026-11-26 18:28:29.572219+07	Stressing the correct syllable in multi-syllable words.	Pronunciation: word stress	S_WORD_STRESS	16
speaking	2026-11-26 18:28:29.573178+07	Distinguishing vowel sounds and -ed endings.	Pronunciation: individual sounds	S_SOUNDS	17
speaking	2026-11-26 18:28:29.574187+07	Using stress and pitch to highlight meaning.	Intonation and sentence stress	S_INTONATION	18
speaking	2026-11-26 18:28:29.575219+07	Using markers like 'well' and 'to be honest' to sound fluent.	Fluency: discourse markers	S_DISCOURSE_MARKERS	19
speaking	2026-11-26 18:28:29.576187+07	Paraphrasing and using less common, natural vocabulary.	Lexical resource	S_LEXICAL_RANGE	20
\.


--
-- Data for Name: user_skill_mastery; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.user_skill_mastery (mastery_prob, observations, skill_id, updated_at, user_id) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: minhtam
--

COPY public.users (created_at, email, full_name, hashed_pass, is_active, role, target_band, updated_at, user_id) FROM stdin;
2026-11-26 18:28:29.54024+07	admin@ieltstudy.dev	Ada Admin	$2b$10$2dNQ1yl9GwspHhL.VmYB/eg.X30e/eiKBnLP8/Cxy3b8.77ntj2Au	t	admin	\N	2026-11-26 18:28:29.54024+07	1
2026-11-26 18:28:29.550141+07	instructor@ieltstudy.dev	Ian Instructor	$2b$10$2dNQ1yl9GwspHhL.VmYB/eg.X30e/eiKBnLP8/Cxy3b8.77ntj2Au	t	instructor	\N	2026-11-26 18:28:29.550141+07	2
2026-11-26 18:28:29.551854+07	learner@ieltstudy.dev	Lena Learner	$2b$10$2dNQ1yl9GwspHhL.VmYB/eg.X30e/eiKBnLP8/Cxy3b8.77ntj2Au	t	learner	6.5	2026-11-26 18:28:29.551854+07	3
\.


--
-- Name: ledger_id_seq; Type: SEQUENCE SET; Schema: prisma_contract; Owner: minhtam
--

SELECT pg_catalog.setval('prisma_contract.ledger_id_seq', 1, true);


--
-- Name: courses_course_id_seq; Type: SEQUENCE SET; Schema: public; Owner: minhtam
--

SELECT pg_catalog.setval('public.courses_course_id_seq', 8, true);


--
-- Name: lessons_lesson_id_seq; Type: SEQUENCE SET; Schema: public; Owner: minhtam
--

SELECT pg_catalog.setval('public.lessons_lesson_id_seq', 34, true);


--
-- Name: passages_media_passage_id_seq; Type: SEQUENCE SET; Schema: public; Owner: minhtam
--

SELECT pg_catalog.setval('public.passages_media_passage_id_seq', 14, true);


--
-- Name: question_responses_response_id_seq; Type: SEQUENCE SET; Schema: public; Owner: minhtam
--

SELECT pg_catalog.setval('public.question_responses_response_id_seq', 1, false);


--
-- Name: questions_question_id_seq; Type: SEQUENCE SET; Schema: public; Owner: minhtam
--

SELECT pg_catalog.setval('public.questions_question_id_seq', 170, true);


--
-- Name: quiz_attempts_attempt_id_seq; Type: SEQUENCE SET; Schema: public; Owner: minhtam
--

SELECT pg_catalog.setval('public.quiz_attempts_attempt_id_seq', 2, true);


--
-- Name: quizzes_quiz_id_seq; Type: SEQUENCE SET; Schema: public; Owner: minhtam
--

SELECT pg_catalog.setval('public.quizzes_quiz_id_seq', 14, true);


--
-- Name: recommendations_recommendation_id_seq; Type: SEQUENCE SET; Schema: public; Owner: minhtam
--

SELECT pg_catalog.setval('public.recommendations_recommendation_id_seq', 1, false);


--
-- Name: skills_skill_id_seq; Type: SEQUENCE SET; Schema: public; Owner: minhtam
--

SELECT pg_catalog.setval('public.skills_skill_id_seq', 20, true);


--
-- Name: users_user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: minhtam
--

SELECT pg_catalog.setval('public.users_user_id_seq', 3, true);


--
-- Name: contract contract_pkey; Type: CONSTRAINT; Schema: prisma_contract; Owner: minhtam
--

ALTER TABLE ONLY prisma_contract.contract
    ADD CONSTRAINT contract_pkey PRIMARY KEY (core_hash);


--
-- Name: ledger ledger_pkey; Type: CONSTRAINT; Schema: prisma_contract; Owner: minhtam
--

ALTER TABLE ONLY prisma_contract.ledger
    ADD CONSTRAINT ledger_pkey PRIMARY KEY (id);


--
-- Name: marker marker_pkey; Type: CONSTRAINT; Schema: prisma_contract; Owner: minhtam
--

ALTER TABLE ONLY prisma_contract.marker
    ADD CONSTRAINT marker_pkey PRIMARY KEY (space);


--
-- Name: courses courses_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_pkey PRIMARY KEY (course_id);


--
-- Name: enrollments enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_pkey PRIMARY KEY (user_id, course_id);


--
-- Name: lesson_progress lesson_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_pkey PRIMARY KEY (user_id, lesson_id);


--
-- Name: lesson_skills lesson_skills_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.lesson_skills
    ADD CONSTRAINT lesson_skills_pkey PRIMARY KEY (lesson_id, skill_id);


--
-- Name: lessons lessons_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_pkey PRIMARY KEY (lesson_id);


--
-- Name: passages_media passages_media_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.passages_media
    ADD CONSTRAINT passages_media_pkey PRIMARY KEY (passage_id);


--
-- Name: question_responses question_responses_attempt_id_attempt_order_key; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.question_responses
    ADD CONSTRAINT question_responses_attempt_id_attempt_order_key UNIQUE (attempt_id, attempt_order);


--
-- Name: question_responses question_responses_attempt_id_question_id_key; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.question_responses
    ADD CONSTRAINT question_responses_attempt_id_question_id_key UNIQUE (attempt_id, question_id);


--
-- Name: question_responses question_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.question_responses
    ADD CONSTRAINT question_responses_pkey PRIMARY KEY (response_id);


--
-- Name: question_skills question_skills_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.question_skills
    ADD CONSTRAINT question_skills_pkey PRIMARY KEY (question_id, skill_id);


--
-- Name: questions questions_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT questions_pkey PRIMARY KEY (question_id);


--
-- Name: quiz_attempts quiz_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_pkey PRIMARY KEY (attempt_id);


--
-- Name: quiz_questions quiz_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_pkey PRIMARY KEY (quiz_id, question_id);


--
-- Name: quizzes quizzes_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_pkey PRIMARY KEY (quiz_id);


--
-- Name: recommendations recommendations_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_pkey PRIMARY KEY (recommendation_id);


--
-- Name: skills skills_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_pkey PRIMARY KEY (skill_id);


--
-- Name: skills skills_skill_code_key; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_skill_code_key UNIQUE (skill_code);


--
-- Name: user_skill_mastery user_skill_mastery_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.user_skill_mastery
    ADD CONSTRAINT user_skill_mastery_pkey PRIMARY KEY (user_id, skill_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- Name: courses_instructor_id_idx_50db9bd8; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX courses_instructor_id_idx_50db9bd8 ON public.courses USING btree (instructor_id);


--
-- Name: courses_reviewed_by_id_idx_660e1779; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX courses_reviewed_by_id_idx_660e1779 ON public.courses USING btree (reviewed_by_id);


--
-- Name: courses_status_idx_e98638ab; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX courses_status_idx_e98638ab ON public.courses USING btree (status);


--
-- Name: enrollments_course_id_idx_297aaf4e; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX enrollments_course_id_idx_297aaf4e ON public.enrollments USING btree (course_id);


--
-- Name: lesson_progress_lesson_id_idx_0ab04b1c; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX lesson_progress_lesson_id_idx_0ab04b1c ON public.lesson_progress USING btree (lesson_id);


--
-- Name: lesson_skills_skill_id_idx_676c8389; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX lesson_skills_skill_id_idx_676c8389 ON public.lesson_skills USING btree (skill_id);


--
-- Name: lessons_course_id_order_index_idx_5402b12d; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX lessons_course_id_order_index_idx_5402b12d ON public.lessons USING btree (course_id, order_index);


--
-- Name: passages_media_created_by_id_idx_2b1d9a03; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX passages_media_created_by_id_idx_2b1d9a03 ON public.passages_media USING btree (created_by_id);


--
-- Name: passages_media_lesson_id_order_index_idx_f5ec59dc; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX passages_media_lesson_id_order_index_idx_f5ec59dc ON public.passages_media USING btree (lesson_id, order_index);


--
-- Name: question_responses_question_id_idx_fcfb223c; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX question_responses_question_id_idx_fcfb223c ON public.question_responses USING btree (question_id);


--
-- Name: question_responses_user_answer_gin_367f4d44; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX question_responses_user_answer_gin_367f4d44 ON public.question_responses USING gin (user_answer);


--
-- Name: question_skills_skill_id_idx_676c8389; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX question_skills_skill_id_idx_676c8389 ON public.question_skills USING btree (skill_id);


--
-- Name: questions_created_by_id_idx_2b1d9a03; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX questions_created_by_id_idx_2b1d9a03 ON public.questions USING btree (created_by_id);


--
-- Name: questions_passage_id_idx_732b1381; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX questions_passage_id_idx_732b1381 ON public.questions USING btree (passage_id);


--
-- Name: quiz_attempts_one_open_e8405198; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE UNIQUE INDEX quiz_attempts_one_open_e8405198 ON public.quiz_attempts USING btree (user_id, quiz_id) WHERE (completed_at IS NULL);


--
-- Name: quiz_attempts_quiz_id_idx_0bcad934; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX quiz_attempts_quiz_id_idx_0bcad934 ON public.quiz_attempts USING btree (quiz_id);


--
-- Name: quiz_attempts_user_id_quiz_id_idx_0b8f4336; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX quiz_attempts_user_id_quiz_id_idx_0b8f4336 ON public.quiz_attempts USING btree (user_id, quiz_id);


--
-- Name: quiz_questions_question_id_idx_fcfb223c; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX quiz_questions_question_id_idx_fcfb223c ON public.quiz_questions USING btree (question_id);


--
-- Name: quizzes_created_by_id_idx_2b1d9a03; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX quizzes_created_by_id_idx_2b1d9a03 ON public.quizzes USING btree (created_by_id);


--
-- Name: quizzes_lesson_id_idx_0ab04b1c; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX quizzes_lesson_id_idx_0ab04b1c ON public.quizzes USING btree (lesson_id);


--
-- Name: quizzes_single_diagnostic_a8c7f9b1; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE UNIQUE INDEX quizzes_single_diagnostic_a8c7f9b1 ON public.quizzes USING btree (kind) WHERE (kind = 'diagnostic'::text);


--
-- Name: recommendations_lesson_id_idx_0ab04b1c; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX recommendations_lesson_id_idx_0ab04b1c ON public.recommendations USING btree (lesson_id);


--
-- Name: recommendations_quiz_id_idx_0bcad934; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX recommendations_quiz_id_idx_0bcad934 ON public.recommendations USING btree (quiz_id);


--
-- Name: recommendations_skill_id_idx_676c8389; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX recommendations_skill_id_idx_676c8389 ON public.recommendations USING btree (skill_id);


--
-- Name: recommendations_source_attempt_id_idx_c1e7bc0d; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX recommendations_source_attempt_id_idx_c1e7bc0d ON public.recommendations USING btree (source_attempt_id);


--
-- Name: recommendations_user_id_created_at_idx_b562028f; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX recommendations_user_id_created_at_idx_b562028f ON public.recommendations USING btree (user_id, created_at);


--
-- Name: user_skill_mastery_skill_id_idx_676c8389; Type: INDEX; Schema: public; Owner: minhtam
--

CREATE INDEX user_skill_mastery_skill_id_idx_676c8389 ON public.user_skill_mastery USING btree (skill_id);


--
-- Name: courses courses_instructor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_instructor_id_fkey FOREIGN KEY (instructor_id) REFERENCES public.users(user_id);


--
-- Name: courses courses_reviewed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_reviewed_by_id_fkey FOREIGN KEY (reviewed_by_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: enrollments enrollments_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(course_id) ON DELETE CASCADE;


--
-- Name: enrollments enrollments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: lesson_progress lesson_progress_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(lesson_id) ON DELETE CASCADE;


--
-- Name: lesson_progress lesson_progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: lesson_skills lesson_skills_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.lesson_skills
    ADD CONSTRAINT lesson_skills_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(lesson_id) ON DELETE CASCADE;


--
-- Name: lesson_skills lesson_skills_skill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.lesson_skills
    ADD CONSTRAINT lesson_skills_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES public.skills(skill_id);


--
-- Name: lessons lessons_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(course_id) ON DELETE CASCADE;


--
-- Name: passages_media passages_media_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.passages_media
    ADD CONSTRAINT passages_media_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(user_id);


--
-- Name: passages_media passages_media_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.passages_media
    ADD CONSTRAINT passages_media_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(lesson_id) ON DELETE CASCADE;


--
-- Name: question_responses question_responses_attempt_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.question_responses
    ADD CONSTRAINT question_responses_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES public.quiz_attempts(attempt_id) ON DELETE CASCADE;


--
-- Name: question_responses question_responses_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.question_responses
    ADD CONSTRAINT question_responses_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(question_id);


--
-- Name: question_skills question_skills_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.question_skills
    ADD CONSTRAINT question_skills_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(question_id) ON DELETE CASCADE;


--
-- Name: question_skills question_skills_skill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.question_skills
    ADD CONSTRAINT question_skills_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES public.skills(skill_id);


--
-- Name: questions questions_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT questions_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(user_id);


--
-- Name: questions questions_passage_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT questions_passage_id_fkey FOREIGN KEY (passage_id) REFERENCES public.passages_media(passage_id) ON DELETE CASCADE;


--
-- Name: quiz_attempts quiz_attempts_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(quiz_id);


--
-- Name: quiz_attempts quiz_attempts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: quiz_questions quiz_questions_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(question_id) ON DELETE CASCADE;


--
-- Name: quiz_questions quiz_questions_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(quiz_id) ON DELETE CASCADE;


--
-- Name: quizzes quizzes_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(user_id);


--
-- Name: quizzes quizzes_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(lesson_id) ON DELETE CASCADE;


--
-- Name: recommendations recommendations_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(lesson_id) ON DELETE CASCADE;


--
-- Name: recommendations recommendations_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(quiz_id) ON DELETE CASCADE;


--
-- Name: recommendations recommendations_skill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES public.skills(skill_id);


--
-- Name: recommendations recommendations_source_attempt_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_source_attempt_id_fkey FOREIGN KEY (source_attempt_id) REFERENCES public.quiz_attempts(attempt_id) ON DELETE SET NULL;


--
-- Name: recommendations recommendations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_skill_mastery user_skill_mastery_skill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.user_skill_mastery
    ADD CONSTRAINT user_skill_mastery_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES public.skills(skill_id);


--
-- Name: user_skill_mastery user_skill_mastery_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: minhtam
--

ALTER TABLE ONLY public.user_skill_mastery
    ADD CONSTRAINT user_skill_mastery_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict bz5Nz5P76zNeDRrrdgofDexK1LYzMXzxtapbxjytK2XXUwAHLjdU1QqvmvJQsAd

