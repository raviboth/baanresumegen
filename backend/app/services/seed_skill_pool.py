"""Seed the global skill pool with common skills."""

import logging

from sqlalchemy.orm import Session

from app.models.skill_pool import SkillPool

logger = logging.getLogger(__name__)

DEFAULT_SKILLS: list[str] = [
    # Programming Languages
    "Python", "JavaScript", "TypeScript", "Java", "C#", "C++", "C", "Go",
    "Rust", "Ruby", "PHP", "Swift", "Kotlin", "Scala", "R", "MATLAB",
    "Perl", "Lua", "Haskell", "Elixir", "Dart", "Objective-C",
    # Web Frontend
    "React", "Angular", "Vue.js", "Next.js", "Svelte", "HTML", "CSS",
    "Tailwind CSS", "Bootstrap", "SASS/SCSS", "jQuery", "Redux",
    "Webpack", "Vite",
    # Web Backend
    "Node.js", "Express.js", "Django", "Flask", "FastAPI", "Spring Boot",
    "ASP.NET", "Ruby on Rails", "Laravel", "NestJS",
    # Mobile
    "React Native", "Flutter", "SwiftUI", "Android SDK", "iOS Development",
    # Databases
    "PostgreSQL", "MySQL", "SQLite", "MongoDB", "Redis", "Elasticsearch",
    "DynamoDB", "Cassandra", "Oracle DB", "SQL Server", "Firebase",
    # Cloud & DevOps
    "AWS", "Azure", "Google Cloud", "Docker", "Kubernetes", "Terraform",
    "Jenkins", "GitHub Actions", "CI/CD", "Ansible", "Nginx", "Linux",
    # Data & ML
    "Pandas", "NumPy", "Scikit-learn", "TensorFlow", "PyTorch", "Keras",
    "Spark", "Hadoop", "Tableau", "Power BI", "Jupyter", "SQL",
    "Data Analysis", "Machine Learning", "Deep Learning", "NLP",
    "Computer Vision", "Statistics",
    # Design
    "Figma", "Sketch", "Adobe Photoshop", "Adobe Illustrator",
    "Adobe XD", "InDesign", "UI/UX Design", "Wireframing",
    "Prototyping", "User Research", "Design Systems",
    # Marketing & Business
    "Google Analytics", "SEO", "SEM", "Content Marketing",
    "Social Media Marketing", "Email Marketing", "Copywriting",
    "Market Research", "A/B Testing", "HubSpot", "Salesforce",
    "CRM", "Google Ads", "Facebook Ads",
    # Project Management & Office
    "Agile", "Scrum", "Kanban", "Jira", "Confluence", "Trello",
    "Asana", "Monday.com", "Microsoft Excel", "Microsoft Word",
    "Microsoft PowerPoint", "Google Sheets", "Google Docs",
    "Notion", "Slack",
    # Version Control & Tools
    "Git", "GitHub", "GitLab", "Bitbucket", "VS Code",
    # Testing
    "Jest", "Pytest", "Selenium", "Cypress", "Unit Testing",
    "Integration Testing", "TDD",
    # APIs & Protocols
    "REST APIs", "GraphQL", "gRPC", "WebSockets", "OAuth",
    # Soft Skills / General
    "Technical Writing", "Public Speaking", "Team Leadership",
    "Cross-functional Collaboration", "Problem Solving",
    "Strategic Planning", "Data-Driven Decision Making",
    "Stakeholder Management", "Mentoring",
]


def seed_default_skill_pool(db: Session) -> None:
    """Ensure all default skills exist in the pool.

    Idempotent: only inserts skills whose names are not already present.
    """
    existing_names = {row.name for row in db.query(SkillPool.name).all()}
    to_add = [name for name in DEFAULT_SKILLS if name not in existing_names]
    if not to_add:
        logger.info("All %d default skills already in pool, skipping seed.", len(DEFAULT_SKILLS))
        return

    for name in to_add:
        db.add(SkillPool(name=name))
    db.commit()
    logger.info("Seeded %d new default skills into skill pool (total defaults: %d).", len(to_add), len(DEFAULT_SKILLS))
