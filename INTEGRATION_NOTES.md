# Frontend-Backend Integration Notes

## Changes Made

### 1. Updated API Service (`src/services/api.ts`)
- Changed base URL from `localhost:3001` to `localhost:8000` (Django backend)
- Added proper error handling with response text
- Added MER (Medical Encounter Record) CRUD operations:
  - `getMERData(interactionId)` - Load existing MER data
  - `saveMERData(interactionId, data)` - Save/update MER data
  - `createMERData(interactionId, data)` - Create new MER data
- Updated all endpoints to match Django REST API format (trailing slashes)

### 2. Updated MERCapture Component (`src/components/MERCapture.tsx`)
- Added automatic loading of existing MER data on component mount
- Updated save functionality to use real backend API
- Maintained backward compatibility with mock data for development

### 3. Updated ServiceDeskHome Component (`src/components/ServiceDeskHome.tsx`)
- Added "New Interaction" functionality that creates real interactions
- Updated interaction creation to use proper field names matching backend
- Added error handling for interaction creation

### 4. Backend API Endpoints Used
- `GET /api/interactions/` - List all interactions
- `POST /api/interactions/` - Create new interaction
- `GET /api/interactions/{id}/` - Get specific interaction
- `PUT /api/interactions/{id}/` - Update interaction
- `GET /api/interactions/{id}/medical-record/` - Get MER data
- `PUT /api/interactions/{id}/medical-record/` - Save MER data
- `POST /api/interactions/{id}/medical-record/` - Create MER data

## Testing

### Backend Requirements
1. Django backend should be running on `http://localhost:8000`
2. CORS should be configured to allow frontend requests
3. Authentication can be disabled for testing (or implement proper auth)

### Frontend Testing
1. Start backend: `python manage.py runserver`
2. Start frontend: `npm run dev`
3. Test interaction list loading
4. Test creating new interactions
5. Test opening and saving MER data

### API Test Script
Run `src/test-api.js` in browser console to verify API connectivity.

## Environment Variables
Create `.env.development` file:
```
VITE_API_BASE_URL=http://localhost:8000/api
```

## Webhooks
As requested, webhooks continue to use dummy data for now. Real webhook integration can be added later.

## Error Handling
- Graceful fallback to mock data if backend is unavailable
- User-friendly error messages for failed operations
- Console logging for debugging

## Next Steps
1. Implement proper authentication
2. Add real-time webhook integration
3. Add data validation
4. Implement proper loading states
5. Add pagination for large datasets
