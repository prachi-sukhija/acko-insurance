import type { Interaction } from '../types/interaction';
import type { MERFormData } from '../types/mer';

// Default to Django backend running on port 8000
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export class ApiService {
  private static async fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
    const defaultOptions: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        // TODO: Add authentication headers when auth is implemented
        // 'Authorization': `Bearer ${getAuthToken()}`,
      },
      ...options,
    };

    try {
      const response = await fetch(`${API_BASE_URL}${url}`, defaultOptions);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
      }
      
      return response;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  static async getInteractions(): Promise<Interaction[]> {
    try {
      const response = await this.fetchWithAuth('/interactions/');
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to fetch interactions:', error);
      // Return mock data for development
      return this.getMockInteractions();
    }
  }

  static async getInteractionById(id: string): Promise<Interaction | null> {
    try {
      const response = await this.fetchWithAuth(`/interactions/${id}/`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to fetch interaction:', error);
      // Fallback to mock data for development
      const mockData = this.getMockInteractions();
      return mockData.find(interaction => 
        interaction.id === id || interaction.interactionNumber === id
      ) || null;
    }
  }

  static async createInteraction(interaction: Partial<Interaction>): Promise<Interaction> {
    try {
      const response = await this.fetchWithAuth('/interactions/create/', {
        method: 'POST',
        body: JSON.stringify(interaction),
      });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to create interaction:', error);
      throw error;
    }
  }

  static async updateInteraction(id: string, interaction: Partial<Interaction>): Promise<Interaction> {
    try {
      const response = await this.fetchWithAuth(`/interactions/${id}/update/`, {
        method: 'PUT',
        body: JSON.stringify(interaction),
      });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to update interaction:', error);
      throw error;
    }
  }

  // MER (Medical Encounter Record) API methods
  static async getMERData(interactionId: string): Promise<MERFormData> {
    try {
      const response = await this.fetchWithAuth(`/interactions/${interactionId}/medical-record/`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to fetch MER data:', error);
      // Return empty form data as fallback
      return {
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
      };
    }
  }

  static async saveMERData(interactionId: string, merData: Partial<MERFormData>): Promise<MERFormData> {
    try {
      const response = await this.fetchWithAuth(`/interactions/${interactionId}/medical-record/`, {
        method: 'PUT',
        body: JSON.stringify(merData),
      });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to save MER data:', error);
      throw error;
    }
  }

  static async createMERData(interactionId: string, merData: MERFormData): Promise<MERFormData> {
    try {
      const response = await this.fetchWithAuth(`/interactions/${interactionId}/medical-record/`, {
        method: 'POST',
        body: JSON.stringify(merData),
      });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to create MER data:', error);
      throw error;
    }
  }

  // Mock data for development/demo purposes
  private static getMockInteractions(): Interaction[] {
    const mockData: Interaction[] = [];
    
    for (let i = 1; i <= 20; i++) {
      const interactionNumber = (4400 + i).toString();
      const date = new Date();
      date.setHours(date.getHours() - i);
      
      mockData.push({
        id: i.toString(),
        interactionNumber,
        status: i % 4 === 0 ? 'COMPLETED' : i % 3 === 0 ? 'IN_PROGRESS' : 'PENDING',
        createdDate: date.toLocaleString(),
        interactionWith: i % 3 === 0 ? 'Customer' : i % 4 === 0 ? 'Doctor' : '',
        interactionChannel: i % 2 === 0 ? 'Phone' : i % 3 === 0 ? 'Email' : '',
        assignedTo: 'test01@blinkhealth.com',
        summary: `Interaction ${interactionNumber} summary`,
        name: `Customer ${i}`,
      });
    }
    
    return mockData.reverse(); // Most recent first
  }
}

export default ApiService;
