import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PeoplePulseProvider } from './context/PeoplePulseContext';
import { DashboardLayout } from './components/layout/DashboardLayout';
import BiasTestingPage from './pages/BiasTestingPage';
import DashboardPage from './pages/DashboardPage';
import EvaluationReportsPage from './pages/EvaluationReportsPage';
import JobGeneratorPage from './pages/JobGeneratorPage';
import MatchingPage from './pages/MatchingPage';
import RecruiterReviewPage from './pages/RecruiterReviewPage';
import ResumeScreeningPage from './pages/ResumeScreeningPage';
import SkillExtractionPage from './pages/SkillExtractionPage';

export default function App() {
  return (
    <PeoplePulseProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/job-generator" element={<JobGeneratorPage />} />
            <Route path="/resume-screening" element={<ResumeScreeningPage />} />
            <Route path="/skill-extraction" element={<SkillExtractionPage />} />
            <Route path="/employee-matching" element={<MatchingPage />} />
            <Route path="/bias-testing" element={<BiasTestingPage />} />
            <Route path="/recruiter-review" element={<RecruiterReviewPage />} />
            <Route path="/evaluation-reports" element={<EvaluationReportsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </PeoplePulseProvider>
  );
}
