import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import ServiceDeskHome from './components/ServiceDeskHome'
import MERCapturePage from './components/MERCapturePage'
import './App.css'

function App() {
  return (
    <div className="App">
      <Router>
        <Routes>
          <Route path="/" element={<ServiceDeskHome />} />
          <Route path="/interaction/:interactionId" element={<MERCapturePage />} />
        </Routes>
      </Router>
    </div>
  )
}

export default App
