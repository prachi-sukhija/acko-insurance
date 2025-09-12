import React, { useState, useEffect, useRef } from 'react';
import type { MERFormData, TranscriptMessage, CallSummary, MERSession } from '../types/mer';
import type { Interaction } from '../types/interaction';
import ApiService from '../services/api';
import WebSocketService from '../services/websocket';
import './MERCapture.css';

interface MERCaptureProps {
  interaction: Interaction;
  onClose: () => void;
}

const MERCapture: React.FC<MERCaptureProps> = ({ interaction, onClose }) => {
  const [formData, setFormData] = useState<MERFormData>({
    patientName: '',
    patientAge: '',
    patientGender: '',
    patientPhone: '',
    chiefComplaint: '',
    symptomsDescription: '',
    medicalHistory: '',
    currentMedications: '',
    assessment: '',
    recommendedTreatment: '',
    claimEligibility: '',
    doctorReview: ''
  });

  const [transcript, setTranscript] = useState<TranscriptMessage[]>([
    {
      id: '1',
      timestamp: new Date().toLocaleTimeString(),
      speaker: 'System',
      message: 'Call started. Connecting to patient...',
      confidence: 100
    }
  ]);

  const [summary, setSummary] = useState<CallSummary>({
    keyPoints: ['Call initiated'],
    diagnosis: 'Pending assessment',
    recommendedActions: ['Complete patient evaluation'],
    urgencyLevel: 'Medium',
    lastUpdated: new Date().toLocaleTimeString()
  });

  const [aiSummary, setAiSummary] = useState<any>(null);

  const [callStatus, setCallStatus] = useState<'Active' | 'Paused' | 'Ended'>('Active');
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isWebSocketConnected, setIsWebSocketConnected] = useState(false);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocketService | null>(null);

  // Load existing MER data on component mount
  useEffect(() => {
    const loadMERData = async () => {
      try {
        const merData = await ApiService.getMERData(interaction.interactionNumber);
        setFormData(merData);
        
        // Set AI summary if available
        if (merData.ai_summary) {
          setAiSummary(merData.ai_summary);
        }
      } catch (error) {
        console.error('Failed to load MER data:', error);
        // Continue with empty form if loading fails
      }
    };

    loadMERData();
  }, [interaction.interactionNumber]);

  useEffect(() => {
    const loadTranscriptData = async () => {
      // If interaction is IN_PROGRESS, use WebSocket for real-time updates
      if (interaction.status === 'IN_PROGRESS') {
        initializeWebSocket();
      } else {
        // For other statuses, load stored transcript from MER data
        await loadStoredTranscript();
      }
    };

    const initializeWebSocket = () => {
      try {
        wsRef.current = new WebSocketService(interaction.interactionNumber);
        
        wsRef.current.on('connected', () => {
          console.log('WebSocket connected for interaction:', interaction.interactionNumber);
          setIsWebSocketConnected(true);
          setTranscript([{
            id: 'system-connected',
            timestamp: new Date().toLocaleTimeString(),
            speaker: 'System',
            message: 'Connected to live transcript feed...',
            confidence: 100
          }]);
        });
        
        wsRef.current.on('transcript', (transcriptMessage: TranscriptMessage) => {
          console.log('Received transcript message:', transcriptMessage);
          
          setTranscript(prev => {
            // Check if this message already exists (avoid duplicates)
            const exists = prev.some(msg => 
              msg.timestamp === transcriptMessage.timestamp && 
              msg.message === transcriptMessage.message &&
              msg.speaker === transcriptMessage.speaker
            );
            
            if (exists) return prev;
            
            // Insert message in correct chronological order
            const newTranscript = [...prev, transcriptMessage];
            return newTranscript.sort((a, b) => {
              // Sort by timestamp if available, otherwise by insertion order
              if (a.timestamp && b.timestamp) {
                return new Date(`2000-01-01 ${a.timestamp}`).getTime() - 
                       new Date(`2000-01-01 ${b.timestamp}`).getTime();
              }
              return 0;
            });
          });
        });
        
        wsRef.current.on('status_update', (statusData: any) => {
          console.log('Received status update:', statusData);
          if (statusData.call_ended) {
            setCallStatus('Ended');
            setIsWebSocketConnected(false);
          }
        });
        
        wsRef.current.on('ai_summary', (summaryData: any) => {
          console.log('Received AI summary update:', summaryData);
          if (summaryData.ai_summary) {
            setAiSummary(summaryData.ai_summary);
          }
        });
        
        wsRef.current.on('disconnected', () => {
          console.log('WebSocket disconnected');
          setIsWebSocketConnected(false);
        });
        
        wsRef.current.on('error', (error: any) => {
          console.error('WebSocket error:', error);
          setIsWebSocketConnected(false);
        });
        
      } catch (error) {
        console.error('Failed to initialize WebSocket:', error);
      }
    };

    const loadStoredTranscript = async () => {
      try {
        const merData = await ApiService.getMERData(interaction.interactionNumber);
        
        // Check if there's stored transcript data
        if (merData && merData.transcript_data && Array.isArray(merData.transcript_data)) {
          const storedTranscript = merData.transcript_data;
          
          // Convert stored transcript (string array) to TranscriptMessage format
          const transcriptMessages: TranscriptMessage[] = storedTranscript.map((line: string, index: number) => {
            // Parse the transcript line format: "SPEAKER: message"
            const colonIndex = line.indexOf(':');
            let speaker = 'System';
            let message = line;
            
            if (colonIndex > 0) {
              const speakerPart = line.substring(0, colonIndex).trim();
              message = line.substring(colonIndex + 1).trim();
              
              // Map speakers to our format
              if (speakerPart === 'AGENT') {
                speaker = 'Doctor';
              } else if (speakerPart === 'CUSTOMER') {
                speaker = 'Patient';
              } else {
                speaker = speakerPart;
              }
            }
            
            return {
              id: `stored-${index}`,
              timestamp: '', // No timestamps for stored data
              speaker: speaker as 'Doctor' | 'Patient' | 'System',
              message: message
            };
          });
          
          setTranscript([
            {
              id: 'system-stored',
              timestamp: '',
              speaker: 'System',
              message: 'Loaded stored transcript data'
            },
            ...transcriptMessages
          ]);
        } else {
          setTranscript([{
            id: 'system-no-data',
            timestamp: '',
            speaker: 'System',
            message: 'No transcript data available for this interaction'
          }]);
        }
      } catch (error) {
        console.error('Failed to load stored transcript:', error);
        setTranscript([{
          id: 'system-error',
          timestamp: '',
          speaker: 'System',
          message: 'Failed to load transcript data'
        }]);
      }
    };

    loadTranscriptData();

    return () => {
      if (wsRef.current) {
        wsRef.current.disconnect();
        wsRef.current = null;
      }
    };
  }, [interaction.interactionNumber, interaction.status]);

  useEffect(() => {
    // Auto-scroll transcript to bottom
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const handleFormChange = (field: keyof MERFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save MER data to backend (keep status as PENDING)
      await ApiService.saveMERData(interaction.interactionNumber, formData);
      console.log('MER data saved successfully:', formData);
      alert('MER data saved successfully!');
    } catch (error) {
      console.error('Failed to save MER data:', error);
      alert('Failed to save MER data. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Save MER data first
      await ApiService.saveMERData(interaction.interactionNumber, formData);
      
      // Update interaction status to COMPLETED
      await ApiService.updateInteraction(interaction.interactionNumber, { status: 'COMPLETED' });
      
      console.log('MER data submitted and interaction completed');
      alert('MER data submitted successfully! Interaction status updated to COMPLETED.');
    } catch (error) {
      console.error('Failed to submit MER data:', error);
      alert('Failed to submit MER data. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCallControl = (action: 'pause' | 'resume' | 'end') => {
    switch (action) {
      case 'pause':
        setCallStatus('Paused');
        break;
      case 'resume':
        setCallStatus('Active');
        break;
      case 'end':
        setCallStatus('Ended');
        break;
    }
  };

  const getSpeakerIcon = (speaker: string) => {
    switch (speaker.toLowerCase()) {
      case 'doctor':
      case 'agent': return '👨‍⚕️';
      case 'patient':
      case 'customer': return '🧑‍🤝‍🧑';
      case 'system': return '🤖';
      default: return '💬';
    }
  };

  const getUrgencyColor = (level: string) => {
    switch (level) {
      case 'High': return '#e74c3c';
      case 'Medium': return '#f39c12';
      case 'Low': return '#27ae60';
      default: return '#95a5a6';
    }
  };

  return (
    <div className="mer-capture-container">
      {/* Header */}
      <div className="mer-header">
        <div className="mer-header-left">
          <h1>Medical Encounter Record</h1>
          <div className="interaction-info">
            <span>Interaction #{interaction.interactionNumber}</span>
            <span className={`call-status status-${callStatus.toLowerCase()}`}>
              {callStatus}
            </span>
          </div>
        </div>
        <div className="mer-header-right">
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="btn-save"
          >
            {isSaving ? '💾 Saving...' : '💾 Save'}
          </button>
          <button 
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="btn-submit"
          >
            {isSubmitting ? '📤 Submitting...' : '📤 Submit'}
          </button>
          <button onClick={onClose} className="btn-close">Exit</button>
        </div>
      </div>

      {/* Main Content */}
      <div className="mer-content">
        {/* Left Panel - Editable Form */}
        <div className="mer-left-panel">
          <div className="form-section">
            <h2>Patient Information</h2>
            <div className="form-grid">
              <div className="form-group">
                <label>Patient Name</label>
                <input
                  type="text"
                  value={formData.patientName}
                  onChange={(e) => handleFormChange('patientName', e.target.value)}
                  placeholder="Enter patient name"
                />
              </div>
              <div className="form-group">
                <label>Age</label>
                <input
                  type="text"
                  value={formData.patientAge}
                  onChange={(e) => handleFormChange('patientAge', e.target.value)}
                  placeholder="Enter age"
                />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select
                  value={formData.patientGender}
                  onChange={(e) => handleFormChange('patientGender', e.target.value)}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  value={formData.patientPhone}
                  onChange={(e) => handleFormChange('patientPhone', e.target.value)}
                  placeholder="Enter phone number"
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h2>Medical Information</h2>
            <div className="form-group">
              <label>Chief Complaint</label>
              <textarea
                value={formData.chiefComplaint}
                onChange={(e) => handleFormChange('chiefComplaint', e.target.value)}
                placeholder="Primary reason for consultation"
                rows={2}
              />
            </div>
            <div className="form-group">
              <label>Symptoms Description</label>
              <textarea
                value={formData.symptomsDescription}
                onChange={(e) => handleFormChange('symptomsDescription', e.target.value)}
                placeholder="Detailed description of symptoms"
                rows={3}
              />
            </div>
            <div className="form-group">
              <label>Medical History</label>
              <textarea
                value={formData.medicalHistory}
                onChange={(e) => handleFormChange('medicalHistory', e.target.value)}
                placeholder="Relevant medical history"
                rows={2}
              />
            </div>
            <div className="form-group">
              <label>Current Medications</label>
              <textarea
                value={formData.currentMedications}
                onChange={(e) => handleFormChange('currentMedications', e.target.value)}
                placeholder="Current medications and dosages"
                rows={2}
              />
            </div>
          </div>

          <div className="form-section">
            <h2>Assessment & Insurance</h2>
            <div className="form-group">
              <label>Medical Assessment</label>
              <textarea
                value={formData.assessment}
                onChange={(e) => handleFormChange('assessment', e.target.value)}
                placeholder="Clinical assessment and diagnosis"
                rows={3}
              />
            </div>
            <div className="form-group">
              <label>Recommended Treatment</label>
              <textarea
                value={formData.recommendedTreatment}
                onChange={(e) => handleFormChange('recommendedTreatment', e.target.value)}
                placeholder="Treatment recommendations"
                rows={2}
              />
            </div>
            <div className="form-group">
              <label>Claim Eligibility</label>
              <select
                value={formData.claimEligibility}
                onChange={(e) => handleFormChange('claimEligibility', e.target.value)}
              >
                <option value="">Select eligibility status</option>
                <option value="Eligible">Eligible</option>
                <option value="Not Eligible">Not Eligible</option>
                <option value="Pending Review">Pending Review</option>
              </select>
            </div>
          </div>

          <div className="form-section">
            <h2>Doctor Review</h2>
            <div className="form-group">
              <label>Free Text Review</label>
              <textarea
                value={formData.doctorReview}
                onChange={(e) => handleFormChange('doctorReview', e.target.value)}
                placeholder="Doctor's comprehensive review, notes, and additional observations..."
                rows={4}
                className="doctor-review-textarea"
              />
            </div>
          </div>
        </div>

        {/* Right Panel - AI Mode */}
        <div className="mer-right-panel">
          {/* Top Right - Transcript */}
          <div className="transcript-section">
            <div className="section-header">
              <h3>
                {interaction.status === 'IN_PROGRESS' ? 'Live Transcript' : 'Stored Transcript'}
              </h3>
              <div className="transcript-status">
                <span className={`status-dot ${
                  interaction.status === 'IN_PROGRESS' 
                    ? (isWebSocketConnected ? 'active' : 'paused')
                    : 'ended'
                }`}></span>
                {interaction.status === 'IN_PROGRESS' 
                  ? (isWebSocketConnected ? 'Connected' : 'Connecting...')
                  : interaction.status
                }
              </div>
            </div>
            <div className="transcript-content">
              {transcript.map((message) => (
                <div key={message.id} className={`transcript-message ${message.speaker.toLowerCase()}`}>
                  <div className="message-header">
                    <span className="speaker">
                      {getSpeakerIcon(message.speaker)} {message.speaker}
                    </span>
                    {message.timestamp && (
                      <span className="timestamp">{message.timestamp}</span>
                    )}
                  </div>
                  <div className="message-content">{message.message}</div>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          </div>

          {/* Bottom Right - AI Summary */}
          <div className="summary-section">
            <div className="section-header">
              <h3>AI Summary</h3>
              {aiSummary && (
                <div className="summary-status">
                  ✅ Analysis Complete
                </div>
              )}
            </div>
            <div className="summary-content">
              {aiSummary ? (
                <>
                  {aiSummary.MERSummary && (
                    <div className="summary-item">
                      <h4>Medical Summary</h4>
                      <p className="summary-text">{aiSummary.MERSummary}</p>
                    </div>
                  )}
                  
                  {aiSummary.KeyMedicalDetails && aiSummary.KeyMedicalDetails.length > 0 && (
                    <div className="summary-item">
                      <h4>Key Medical Details</h4>
                      <ul className="medical-details-list">
                        {aiSummary.KeyMedicalDetails.map((detail: string, index: number) => (
                          <li key={index}>{detail}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {aiSummary.FollowUpQuestions && aiSummary.FollowUpQuestions.length > 0 && (
                    <div className="summary-item">
                      <h4>Follow-up Questions</h4>
                      <ul className="followup-questions-list">
                        {aiSummary.FollowUpQuestions.map((question: string, index: number) => (
                          <li key={index}>{question}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {aiSummary.SuspiciousInputs && aiSummary.SuspiciousInputs.length > 0 && (
                    <div className="summary-item suspicious-inputs">
                      <h4>⚠️ Suspicious Inputs</h4>
                      <ul className="suspicious-inputs-list">
                        {aiSummary.SuspiciousInputs.map((input: string, index: number) => (
                          <li key={index}>{input}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <div className="no-ai-summary">
                  <div className="summary-item">
                    <h4>Key Points</h4>
                    <ul>
                      {summary.keyPoints.map((point, index) => (
                        <li key={index}>{point}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="summary-item">
                    <h4>Working Diagnosis</h4>
                    <p>{summary.diagnosis}</p>
                  </div>
                  <div className="summary-item">
                    <h4>Recommended Actions</h4>
                    <ul>
                      {summary.recommendedActions.map((action, index) => (
                        <li key={index}>{action}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="summary-footer">
                    <small>Last updated: {summary.lastUpdated}</small>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MERCapture;
