export interface MERFormData {
  patientName: string;
  patientAge: string;
  patientGender: 'Male' | 'Female' | 'Other' | '';
  patientPhone: string;
  chiefComplaint: string;
  symptomsDescription: string;
  medicalHistory: string;
  currentMedications: string;
  assessment: string;
  recommendedTreatment: string;
  claimEligibility: 'Eligible' | 'Not Eligible' | 'Pending Review' | '';
  doctorReview: string;
  transcript_data?: string[];
  ai_summary?: AISummary;
}

export interface AISummary {
  MERSummary?: string;
  KeyMedicalDetails?: string[];
  FollowUpQuestions?: string[];
  SuspiciousInputs?: string[];
}

export interface TranscriptMessage {
  id: string;
  timestamp: string;
  speaker: 'Doctor' | 'Patient' | 'System';
  message: string;
  confidence?: number;
}

export interface CallSummary {
  keyPoints: string[];
  diagnosis: string;
  recommendedActions: string[];
  urgencyLevel: 'Low' | 'Medium' | 'High';
  lastUpdated: string;
}

export interface MERSession {
  interactionId: string;
  callStartTime: string;
  callStatus: 'Active' | 'Paused' | 'Ended';
  transcript: TranscriptMessage[];
  summary: CallSummary;
  formData: MERFormData;
}
