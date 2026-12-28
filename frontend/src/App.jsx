import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import AuthResumePage from './pages/AuthResumePage';
import DemoPage from './pages/DemoPage';
import PricingPage from './pages/PricingPage';
import CandidateDashboard from './candidate/CandidateDashboard';
import ResumeAnalyzerPage from './resume/ResumeAnalyzerPage';
import AptitudeTestPage from './aptitude/AptitudeTestPage';
import CodingRoundPage from './coding/CodingRoundPage';
import InterviewPage from './interview/InterviewPage';
import ReportPage from './reports/ReportPage';
import AdminDashboard from './admin/AdminDashboard';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Navbar />
          <main style={{ flex: 1 }}>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<AuthResumePage mode="login" />} />
              <Route path="/signup" element={<AuthResumePage mode="signup" />} />
              <Route path="/demo" element={<DemoPage />} />
              <Route path="/pricing" element={<PricingPage />} />

              {/* Protected Candidate Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <CandidateDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/resume-analyzer"
                element={
                  <ProtectedRoute>
                    <ResumeAnalyzerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/aptitude-test"
                element={
                  <ProtectedRoute>
                    <AptitudeTestPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/coding-round"
                element={
                  <ProtectedRoute>
                    <CodingRoundPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ai-interview"
                element={
                  <ProtectedRoute>
                    <InterviewPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/report"
                element={
                  <ProtectedRoute>
                    <ReportPage />
                  </ProtectedRoute>
                }
              />

              {/* Strictly Protected Admin Route */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
