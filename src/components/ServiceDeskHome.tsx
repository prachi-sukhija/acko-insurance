import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Interaction, InteractionFilters } from '../types/interaction';
import ApiService from '../services/api';
import './ServiceDeskHome.css';

const ServiceDeskHome: React.FC = () => {
  const navigate = useNavigate();
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<InteractionFilters>({
    status: '',
    createdDate: '',
    interactionWith: '',
    interactionChannel: '',
    assignedTo: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  useEffect(() => {
    loadInteractions();
  }, []);

  const loadInteractions = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getInteractions();
      // Ensure data is an array before setting it
      const interactions = Array.isArray(data) ? data : [];
      setInteractions(interactions);
      setTotalRecords(interactions.length);
    } catch (error) {
      console.error('Failed to load interactions:', error);
      // Set empty array on error to prevent map errors
      setInteractions([]);
      setTotalRecords(0);
    } finally {
      setLoading(false);
    }
  };

  const handleRowClick = (interaction: Interaction) => {
    console.log('Opening MER capture for interaction:', interaction.interactionNumber);
    navigate(`/interaction/${interaction.interactionNumber}`);
  };

  const handleNewInteraction = async () => {
    try {
      const newInteraction = await ApiService.createInteraction({
        status: 'PENDING',
        interactionWith: 'CUSTOMER',
        interactionChannel: 'PHONE',
        assignedTo: 'test01@blinkhealth.com'
      });
      
      console.log('Created new interaction:', newInteraction);
      
      // Navigate to the new interaction
      navigate(`/interaction/${newInteraction.interactionNumber}`);
      
      // Refresh the list
      await loadInteractions();
    } catch (error) {
      console.error('Failed to create new interaction:', error);
      alert('Failed to create new interaction. Please try again.');
    }
  };

  const handleFilterChange = (filterName: keyof InteractionFilters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
  };

  const getStatusBadge = (status: string) => {
    const statusClass = status.toLowerCase().replace('_', '-');
    return <span className={`status-badge status-${statusClass}`}>{status}</span>;
  };

  if (loading) {
    return <div className="loading">Loading interactions...</div>;
  }

  return (
    <div className="service-desk-container">
      {/* Header */}
      <div className="header">
        <div className="header-left">
          <div className="menu-icon">☰</div>
          <div className="logo">Acko Insurance</div>
        </div>
        <div className="header-right">
          <div className="header-icons">
            <span className="work-indicator">💼 Work</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <div className="content-header">
          <h1>Interaction Records</h1>
        </div>

        {/* Search and Filters */}
        <div className="search-filter-section">
          <div className="search-bar">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search by Interaction No. or Order ID"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <span className="help-icon">❓</span>
          </div>

          <div className="filters">
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="filter-select"
            >
              <option value="">Status</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={filters.createdDate}
              onChange={(e) => handleFilterChange('createdDate', e.target.value)}
              className="filter-select"
            >
              <option value="">Created Date</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="last7days">Last 7 days</option>
            </select>

            <select
              value={filters.interactionWith}
              onChange={(e) => handleFilterChange('interactionWith', e.target.value)}
              className="filter-select"
            >
              <option value="">Interaction With</option>
              <option value="customer">Customer</option>
              <option value="doctor">Doctor</option>
              <option value="pharmacy">Pharmacy</option>
            </select>

            <select
              value={filters.interactionChannel}
              onChange={(e) => handleFilterChange('interactionChannel', e.target.value)}
              className="filter-select"
            >
              <option value="">Interaction Channel</option>
              <option value="phone">Phone</option>
              <option value="email">Email</option>
              <option value="chat">Chat</option>
            </select>

            <select
              value={filters.assignedTo}
              onChange={(e) => handleFilterChange('assignedTo', e.target.value)}
              className="filter-select"
            >
              <option value="">Assigned To</option>
              <option value="test01@blinkhealth.com">test01@blinkhealth.com</option>
            </select>
          </div>

          <div className="filter-by">
            <span>Filter by:</span>
          </div>
        </div>

        {/* Action Bar */}
        <div className="action-bar">
          <button className="new-interaction-btn" onClick={handleNewInteraction}>New Interaction Record</button>
          <div className="pagination-info">
            {currentPage} of {Math.ceil(totalRecords / 10)} ← →
          </div>
        </div>

        {/* Table */}
        <div className="table-container">
          <table className="interactions-table">
            <thead>
              <tr>
                <th>Interaction Number</th>
                <th>Status</th>
                <th>Created Date ↓</th>
                <th>Interaction With</th>
                <th>Interaction Channel</th>
                <th>Assigned To</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(interactions) && interactions.length > 0 ? (
                interactions.map((interaction) => (
                  <tr
                    key={interaction.id}
                    className="interaction-row"
                    onClick={() => handleRowClick(interaction)}
                  >
                    <td className="interaction-number">{interaction.interactionNumber}</td>
                    <td>{getStatusBadge(interaction.status)}</td>
                    <td>{interaction.createdDate}</td>
                    <td>{interaction.interactionWith || '-'}</td>
                    <td>{interaction.interactionChannel || '-'}</td>
                    <td>{interaction.assignedTo}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '20px' }}>
                    {loading ? 'Loading...' : 'No interactions found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ServiceDeskHome;
