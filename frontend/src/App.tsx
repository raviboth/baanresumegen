import { BrowserRouter, Routes, Route } from "react-router-dom";
import ErrorBoundary from "@/components/ErrorBoundary";
import AppLayout from "@/components/layout/AppLayout";
import Dashboard from "@/pages/Dashboard";
import ExperienceManager from "@/pages/ExperienceManager";
import SkillsManager from "@/pages/SkillsManager";
import TemplateManager from "@/pages/TemplateManager";
import ResumeList from "@/pages/ResumeList";
import ResumeBuilder from "@/pages/ResumeBuilder";
import SnippetManager from "@/pages/SnippetManager";
import JobOptimizer from "@/pages/JobOptimizer";
import VariantComparison from "@/pages/VariantComparison";
import Settings from "@/pages/Settings";

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/experiences" element={<ExperienceManager />} />
            <Route path="/skills" element={<SkillsManager />} />
            <Route path="/snippets" element={<SnippetManager />} />
            <Route path="/templates" element={<TemplateManager />} />
            <Route path="/resumes" element={<ResumeList />} />
            <Route path="/resumes/:id" element={<ResumeBuilder />} />
            <Route path="/resumes/:id/optimize" element={<JobOptimizer />} />
            <Route path="/resumes/:id/compare" element={<VariantComparison />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
