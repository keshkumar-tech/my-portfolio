import { Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminLayout";
import ChatWidget from "./components/ChatWidget";
import WhatsAppButton from "./components/WhatsAppButton";
import Preloader from "./components/Preloader";

import Home from "./pages/Home";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Skills from "./pages/Skills";
import Experience from "./pages/Experience";
import Education from "./pages/Education";
import Projects from "./pages/Projects";
import Achievements from "./pages/Achievements";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";

import Dashboard from "./pages/admin/Dashboard";
import ProjectsList from "./pages/admin/ProjectsList";
import AllFiles from "./pages/admin/AllFiles";
import CodeViewer from "./pages/admin/CodeViewer";
import AllLinks from "./pages/admin/AllLinks";
import Certificates from "./pages/admin/Certificates";
import ResumeManager from "./pages/admin/ResumeManager";
import Notes from "./pages/admin/Notes";
import ProfileSettings from "./pages/admin/ProfileSettings";
import FrontendContent from "./pages/admin/FrontendContent";
import FaqAdmin from "./pages/admin/FaqAdmin";
import SkillsAdmin from "./pages/admin/SkillsAdmin";
import ExperienceAdmin from "./pages/admin/ExperienceAdmin";
import EducationAdmin from "./pages/admin/EducationAdmin";
import ManageAccess from "./pages/admin/ManageAccess";
import Documents from "./pages/admin/Documents";

function PublicLayout({ children }) {
  return (
    <>
      <Navbar />
      {children}
      <Footer />
    </>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <Preloader />
      {/*
        Decorative, non-interactive colour field behind every page.
        `pointer-events: none` + negative z-index (set in index.css) mean it
        never intercepts clicks and never sits above content or text.
      */}
      <div className="page-mesh" aria-hidden="true">
        <span /><span /><span /><span />
      </div>
      <ScrollToTop />
      {/*
        The AI assistant lives here, outside <Routes>, so it follows the
        visitor onto every screen — the public pages and the admin dashboard.
      */}
      <ChatWidget />
      {/* Left-edge WhatsApp shortcut — the assistant owns the right corner. */}
      <WhatsAppButton />
      <Routes>
        {/* Public site */}
        <Route
          path="/"
          element={
            <PublicLayout>
              <Home />
            </PublicLayout>
          }
        />
        <Route
          path="/about"
          element={
            <PublicLayout>
              <About />
            </PublicLayout>
          }
        />
        <Route
          path="/contact"
          element={
            <PublicLayout>
              <Contact />
            </PublicLayout>
          }
        />
        <Route
          path="/skills"
          element={
            <PublicLayout>
              <Skills />
            </PublicLayout>
          }
        />
        <Route
          path="/experience"
          element={
            <PublicLayout>
              <Experience />
            </PublicLayout>
          }
        />
        <Route
          path="/education"
          element={
            <PublicLayout>
              <Education />
            </PublicLayout>
          }
        />
        <Route
          path="/projects"
          element={
            <PublicLayout>
              <Projects />
            </PublicLayout>
          }
        />
        <Route
          path="/achievements"
          element={
            <PublicLayout>
              <Achievements />
            </PublicLayout>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Admin dashboard (protected) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route
            path="projects"
            element={<ProjectsList title="All Projects" />}
          />
          <Route
            path="projects/web"
            element={<ProjectsList typeFilter="web" title="Web Projects" />}
          />
          <Route
            path="projects/app"
            element={<ProjectsList typeFilter="app" title="App Projects" />}
          />
          <Route
            path="projects/active"
            element={
              <ProjectsList statusFilter="active" title="Active Projects" />
            }
          />
          <Route
            path="projects/in-progress"
            element={
              <ProjectsList
                statusFilter="in_progress"
                title="In-Progress Projects"
              />
            }
          />
          <Route
            path="projects/completed"
            element={
              <ProjectsList
                statusFilter="completed"
                title="Completed Projects"
              />
            }
          />
          <Route path="files" element={<AllFiles />} />
          <Route path="code-viewer" element={<CodeViewer />} />
          <Route path="links" element={<AllLinks />} />
          <Route path="certificates" element={<Certificates />} />
          <Route path="experience" element={<ExperienceAdmin />} />
          <Route path="education" element={<EducationAdmin />} />
          <Route path="resume" element={<ResumeManager />} />
          <Route path="notes" element={<Notes />} />
          <Route path="documents" element={<Documents />} />
          <Route path="profile" element={<ProfileSettings />} />
          <Route path="content" element={<FrontendContent />} />
          <Route path="faqs" element={<FaqAdmin />} />
          <Route path="skills" element={<SkillsAdmin />} />
          <Route path="access" element={<ProtectedRoute adminOnly><ManageAccess /></ProtectedRoute>} />
        </Route>
      </Routes>
    </>
  );
}
