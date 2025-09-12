import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Interaction } from '../types/interaction';
import ApiService from '../services/api';
import MERCapture from './MERCapture';

const MERCapturePage: React.FC = () => {
  const { interactionId } = useParams<{ interactionId: string }>();
  const navigate = useNavigate();
  const [interaction, setInteraction] = useState<Interaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadInteraction = async () => {
      if (!interactionId) {
        setError('No interaction ID provided');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        // Try to get the specific interaction
        const interactionData = await ApiService.getInteractionById(interactionId);
        
        if (interactionData) {
          setInteraction(interactionData);
        } else {
          // If not found, try to find it in the list (for demo purposes)
          const allInteractions = await ApiService.getInteractions();
          const foundInteraction = allInteractions.find(
            (int) => int.id === interactionId || int.interactionNumber === interactionId
          );
          
          if (foundInteraction) {
            setInteraction(foundInteraction);
          } else {
            setError(`Interaction ${interactionId} not found`);
          }
        }
      } catch (err) {
        console.error('Failed to load interaction:', err);
        setError('Failed to load interaction data');
      } finally {
        setLoading(false);
      }
    };

    loadInteraction();
  }, [interactionId]);

  const handleClose = () => {
    navigate('/');
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading">Loading interaction {interactionId}...</div>
      </div>
    );
  }

  if (error || !interaction) {
    return (
      <div className="error-container">
        <div className="error">
          <h2>Error</h2>
          <p>{error || 'Interaction not found'}</p>
          <button onClick={handleClose} className="btn-back">
            ← Back to Interactions
          </button>
        </div>
      </div>
    );
  }

  return <MERCapture interaction={interaction} onClose={handleClose} />;
};

export default MERCapturePage;
