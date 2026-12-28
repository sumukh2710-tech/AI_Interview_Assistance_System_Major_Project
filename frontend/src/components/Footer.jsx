import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronUp, Github, Instagram, Linkedin, Twitter, Globe } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Footer() {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer>
      <div className="back-to-top-bar" onClick={scrollToTop} role="button" tabIndex={0} onKeyDown={scrollToTop}>
        Back to top <ChevronUp size={15} style={{ verticalAlign: 'middle' }} />
      </div>

      <div className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-col">
              <h4>Get to Know Us</h4>
              <ul>
                <li><Link to="/#features">About Platform</Link></li>
                <li><Link to="/demo">How It Works</Link></li>
                <li><Link to="/pricing">Academic Plans</Link></li>
                <li><Link to="/dashboard">AI Research</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Connect With Us</h4>
              <ul>
                <li><a href="https://linkedin.com" target="_blank" rel="noreferrer"><Linkedin size={15} /> LinkedIn</a></li>
                <li><a href="https://x.com" target="_blank" rel="noreferrer"><Twitter size={15} /> Twitter / X</a></li>
                <li><a href="https://github.com" target="_blank" rel="noreferrer"><Github size={15} /> GitHub</a></li>
                <li><a href="https://instagram.com" target="_blank" rel="noreferrer"><Instagram size={15} /> Instagram</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Platform Features</h4>
              <ul>
                <li><Link to="/resume-analyzer">Resume Analyzer</Link></li>
                <li><Link to="/aptitude-test">Aptitude Testing</Link></li>
                <li><Link to="/coding-round">Coding Interview</Link></li>
                <li><Link to="/ai-interview">3D AI Interviewer</Link></li>
                <li><Link to="/report">Performance Reports</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Support</h4>
              <ul>
                <li><Link to="/dashboard">Your Account</Link></li>
                <li><Link to="/demo">Help Center</Link></li>
                <li><Link to="/login">Candidate Login</Link></li>
                <li><Link to="/signup">Create Account</Link></li>
                <li><Link to="/admin">Administrator Portal</Link></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom-brand">
            <BrandLogo size={36} darkText />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="footer-select" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Globe size={14} /> English
              </span>
              <span className="footer-select">India</span>
            </div>
            <div className="footer-socials">
              <a className="footer-social-btn" href="https://linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={14} /></a>
              <a className="footer-social-btn" href="https://x.com" target="_blank" rel="noreferrer" aria-label="Twitter"><Twitter size={14} /></a>
              <a className="footer-social-btn" href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={14} /></a>
              <a className="footer-social-btn" href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={14} /></a>
            </div>
          </div>

          <p className="footer-copy">
            © {new Date().getFullYear()} <strong>Complete Interview Assistant</strong>. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
