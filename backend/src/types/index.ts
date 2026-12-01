// Database ENUMs matching PostgreSQL definitions
export type UserRole = 'Student' | 'Teacher' | 'Admin';
export type EvaluationStatus = 'Pending' | 'Processing' | 'Success' | 'Failed';
export type SubmissionStatus = 'Draft' | 'Locked' | 'Evaluating' | 'Evaluated' | 'Approved';

// Database Models
export interface User {
  user_id: string; // Firebase UID
  email: string;
  full_name: string | null;
  role: UserRole;
  registration_number: string | null;
  created_at: Date;
}

export interface Class {
  class_id: string;
  teacher_id: string;
  department: string;
  subject_code: string;
  subject_name: string;
  status: string;
  join_code: string;
  created_at: Date;
}

export interface Enrollment {
  enrollment_id: string;
  class_id: string;
  student_id: string;
  status: string;
}

export interface Assignment {
  assignment_id: string;
  class_id: string;
  title: string;
  description: string | null;
  objectives: string | null;
  deadline: Date | null;
  status: string;
  created_at: Date;
}

export interface RubricBand {
  min_score: number;
  max_score: number;
  label: string;
  description: string;
}

export interface Rubric {
  rubric_id: string;
  assignment_id: string;
  criterion_name: string;
  weight_percentage: number;
  band_descriptions: RubricBand[] | Record<string, unknown>;
}

export interface Submission {
  submission_id: string;
  assignment_id: string;
  student_id: string;
  status: SubmissionStatus;
  final_approved_score: number | null;
  marks_released: boolean;
  feedback_released: boolean;
  created_at: Date;
}

export interface ConversationMessage {
  role: 'student' | 'ai';
  text: string;
  timestamp?: string;
}

export interface Conversation {
  conversation_id: string;
  submission_id: string;
  source_type: string;
  import_status: string;
  message_array: ConversationMessage[];
  created_at: Date;
}

export interface Evaluation {
  evaluation_id: string;
  submission_id: string;
  evaluator_version: string;
  status: EvaluationStatus;
  error_log: string | null;
  overall_summary: string | null;
  teacher_overall_feedback: string | null;
  is_approved: boolean;
  created_at: Date;
}

export interface CriterionScore {
  score_id: string;
  evaluation_id: string;
  rubric_id: string;
  is_ie: boolean; // Insufficient Evidence
  ai_score: number | null;
  ai_reasoning: string;
  evidence_excerpts: string[];
  teacher_adjusted_score: number | null;
  teacher_feedback: string | null;
}

// Request / Response DTOs
export interface ClassWithDetails extends Class {
  teacher_name?: string | null;
  teacher_email?: string;
  enrolled_count?: number;
}

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name?: string | null;
  role: UserRole;
  registration_number?: string | null;
}

// Global declaration for Express Request
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

