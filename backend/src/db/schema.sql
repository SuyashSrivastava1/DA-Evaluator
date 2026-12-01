-- PostgreSQL Schema for VIT AI Conversation-Based Academic Assessment Portal

-- Enable UUID extension if not already available
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Idempotent Enum Types
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('Student', 'Teacher', 'Admin');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'evaluation_status') THEN
        CREATE TYPE evaluation_status AS ENUM ('Pending', 'Processing', 'Success', 'Failed');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'submission_status') THEN
        CREATE TYPE submission_status AS ENUM ('Draft', 'Locked', 'Evaluating', 'Evaluated', 'Approved');
    END IF;
END $$;

-- 1. Users Table (user_id is Firebase UID)
CREATE TABLE IF NOT EXISTS users (
    user_id VARCHAR(128) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255),
    role user_role NOT NULL,
    registration_number VARCHAR(50), -- Only for students (e.g. 22BCE1234)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Classes Table
CREATE TABLE IF NOT EXISTS classes (
    class_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id VARCHAR(128) NOT NULL REFERENCES users(user_id),
    department VARCHAR(100) NOT NULL,
    subject_code VARCHAR(50) NOT NULL,
    subject_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    join_code VARCHAR(20) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Enrollments Table
CREATE TABLE IF NOT EXISTS enrollments (
    enrollment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL REFERENCES classes(class_id) ON DELETE CASCADE,
    student_id VARCHAR(128) NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'Active',
    UNIQUE(class_id, student_id)
);

-- 4. Assignments Table
CREATE TABLE IF NOT EXISTS assignments (
    assignment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL REFERENCES classes(class_id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    objectives TEXT,
    deadline TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'Draft',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Rubrics Table
CREATE TABLE IF NOT EXISTS rubrics (
    rubric_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES assignments(assignment_id) ON DELETE CASCADE,
    criterion_name VARCHAR(255) NOT NULL,
    weight_percentage INTEGER NOT NULL,
    band_descriptions JSONB NOT NULL
);

-- 6. Submissions Table
CREATE TABLE IF NOT EXISTS submissions (
    submission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES assignments(assignment_id) ON DELETE CASCADE,
    student_id VARCHAR(128) NOT NULL REFERENCES users(user_id),
    status submission_status DEFAULT 'Draft',
    final_approved_score DECIMAL(5,2),
    marks_released BOOLEAN DEFAULT FALSE,
    feedback_released BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(assignment_id, student_id)
);

-- 7. Conversations Table
CREATE TABLE IF NOT EXISTS conversations (
    conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES submissions(submission_id) ON DELETE CASCADE,
    source_type VARCHAR(50) NOT NULL,
    import_status VARCHAR(50) DEFAULT 'Success',
    message_array JSONB NOT NULL, -- The normalized [{role: "student", text: "..."}, {role: "ai", text: "..."}] payload
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Evaluations Table
CREATE TABLE IF NOT EXISTS evaluations (
    evaluation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES submissions(submission_id) ON DELETE CASCADE,
    evaluator_version VARCHAR(50) NOT NULL,
    status evaluation_status DEFAULT 'Pending',
    error_log TEXT,
    overall_summary TEXT,
    teacher_overall_feedback TEXT,
    is_approved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Criterion Scores Table
CREATE TABLE IF NOT EXISTS criterion_scores (
    score_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    evaluation_id UUID NOT NULL REFERENCES evaluations(evaluation_id) ON DELETE CASCADE,
    rubric_id UUID NOT NULL REFERENCES rubrics(rubric_id),
    is_ie BOOLEAN NOT NULL DEFAULT FALSE,
    ai_score DECIMAL(4,2) CHECK (ai_score >= 0 AND ai_score <= 10),
    ai_reasoning TEXT NOT NULL,
    evidence_excerpts JSONB NOT NULL DEFAULT '[]',
    teacher_adjusted_score DECIMAL(4,2) CHECK (teacher_adjusted_score >= 0 AND teacher_adjusted_score <= 10),
    teacher_feedback TEXT,
    CONSTRAINT check_ie_score CHECK ((is_ie = TRUE AND ai_score IS NULL) OR (is_ie = FALSE AND ai_score IS NOT NULL)),
    UNIQUE(evaluation_id, rubric_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_classes_teacher ON classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_classes_join_code ON classes(join_code);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_class ON enrollments(class_id);
CREATE INDEX IF NOT EXISTS idx_assignments_class ON assignments(class_id);
CREATE INDEX IF NOT EXISTS idx_submissions_assignment_student ON submissions(assignment_id, student_id);

