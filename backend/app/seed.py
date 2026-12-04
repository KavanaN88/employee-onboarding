"""Demo data. Fictional company 'Nimbus Dynamics'. All scores/users are SAMPLE data."""
from datetime import date, timedelta
from .db import SessionLocal, engine, Base
from . import models as m
from .security import hash_pw

def seed_jobs(db):
    if db.query(m.JobOpening).count() > 0:
        return
    jobs = [
        m.JobOpening(title="Senior Frontend Developer", department="Frontend Engineering",
            description="Build and maintain high-performance React applications for NEXO's digital platform.",
            skills=["React", "TypeScript", "Tailwind CSS"], experience="4+ years",
            employment_type="Full-time", location="London, UK"),
        m.JobOpening(title="AI/ML Engineer", department="AI & Machine Learning",
            description="Design and deploy machine learning models for intelligent automation.",
            skills=["Python", "TensorFlow", "PyTorch"], experience="3+ years",
            employment_type="Full-time", location="London, UK"),
        m.JobOpening(title="Data Analyst", department="Data Science & Analytics",
            description="Analyse complex datasets to drive business decisions and reporting.",
            skills=["SQL", "Python", "Power BI"], experience="2+ years",
            employment_type="Full-time", location="Remote"),
        m.JobOpening(title="DevOps Engineer", department="Platform & DevOps",
            description="Manage CI/CD pipelines and cloud infrastructure for high availability.",
            skills=["AWS", "Docker", "Kubernetes", "CI/CD"], experience="3+ years",
            employment_type="Full-time", location="London, UK"),
        m.JobOpening(title="HR Manager", department="People Operations",
            description="Lead talent acquisition, employee relations, and HR policy implementation.",
            skills=["Talent Acquisition", "Employee Relations"], experience="5+ years",
            employment_type="Full-time", location="London, UK"),
        m.JobOpening(title="Cybersecurity Analyst", department="Cybersecurity",
            description="Monitor, detect, and respond to security threats across NEXO infrastructure.",
            skills=["Threat Analysis", "SIEM", "Incident Response"], experience="3+ years",
            employment_type="Full-time", location="London, UK"),
        m.JobOpening(title="Marketing Executive", department="Marketing & Sales",
            description="Drive digital marketing campaigns and grow NEXO's brand presence.",
            skills=["Digital Marketing", "SEO", "Content Strategy"], experience="2+ years",
            employment_type="Full-time", location="Hybrid"),
        m.JobOpening(title="Research Scientist", department="Research & Development",
            description="Conduct applied research and prototype next-generation technology solutions.",
            skills=["Innovation", "Prototyping", "Applied Research"], experience="5+ years",
            employment_type="Full-time", location="London, UK"),
    ]
    db.add_all(jobs)
    db.commit()

def run():
    Base.metadata.drop_all(engine); Base.metadata.create_all(engine); db = SessionLocal()
    deps = [m.Department(code=c, name=n, description=d) for c, n, d in [("BACKEND", "Backend Engineering", "APIs, services and data."), ("FRONT", "Frontend Engineering", "Web experiences."), ("DEVOPS", "Platform & DevOps", "CI/CD and infrastructure."), ("HR", "People Operations", "Hiring and culture.")]]
    db.add_all(deps); db.commit(); pw = hash_pw("Demo@1234")
    hr = m.User(email="hr@demo.io", name="Hana Rao (HR)", role="hr", active=True, password_hash=pw, department_id=deps[3].id)
    mg = m.User(email="manager@demo.io", name="Marcus Lee (Manager)", role="manager", active=True, password_hash=pw, department_id=deps[0].id, employee_code="EMP-0100")
    db.add_all([hr, mg]); db.commit()
    dev = m.User(email="dev@demo.io", name="Dev Patel (New hire)", role="employee", active=True, password_hash=pw, department_id=deps[0].id, manager_id=mg.id, employee_code="EMP-0101", joined_on=date.today())
    db.add(dev); db.commit()
    for s, l in [("Java", 90), ("SQL", 85), ("Git", 90), ("Docker", 45), ("API debugging", 80)]: db.add(m.SkillProfile(user_id=dev.id, skill=s, level=l, evaluated=True, is_demo=True))
    db.add_all([m.OnboardingTask(user_id=dev.id, title=t, day=d, done=x) for t, d, x in [("Orientation session", "Day 1", True), ("Meet the Backend team", "Day 1", True), ("Set up repo & Docker", "Day 2", False), ("Run Project Shadow tutorial", "Day 2", False)]])
    db.add_all([m.CompanyDocument(title="Leave Policy v3", content="Employees accrue 1.5 days of paid leave per month.\nLeave requests are approved by the reporting manager."),
        m.CompanyDocument(title="Onboarding Handbook", content="Week one covers orientation, department introductions and technical setup.\nYour onboarding buddy helps with laptop and repository access."),
        m.CompanyDocument(title="Engineering Guide", content="Use short-lived feature branches and open a pull request with one reviewer.\nRun docker compose up to start PostgreSQL locally; the service is named postgres on port 5432."),
        m.CompanyDocument(title="Manager Handbook", content="Managers review daily reports and assign training.", audience="manager,hr"),
        m.CompanyDocument(title="Hiring Rubric", content="Candidates are assessed on skills evidence only; HR approves every hire.", audience="hr")])
    db.add_all([m.Simulation(slug="db-conn", title="Database connection failure", difficulty="medium", incident="The Orders API will not start after the latest deploy. Find the cause and correct the datasource URL.",
        logs="ERROR HikariPool-1 - Connection refused: localhost:5433\nCaused by: org.postgresql.util.PSQLException: Connection to localhost:5433 refused\ndocker ps -> service 'postgres' listening on 5432",
        files={"application.yml": "spring:\n  datasource:\n    url: jdbc:postgresql://localhost:5433/orders"}, hints=["Compare the port in the log with the port Docker reports.", "Inside docker compose, services reach each other by service name, not localhost."]),
        m.Simulation(slug="env-var", title="Incorrect environment variable", difficulty="hard", incident="The container starts but cannot reach PostgreSQL. Fix the environment configuration.",
        logs="WARN Using default datasource url jdbc:postgresql://localhost:5432/orders\nERROR Connection refused", files={".env": "SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/orders"}, hints=["Which host should a container use to reach another service?"])])
    db.add_all([m.TrainingModule(skill="Docker", title="Docker fundamentals", description="Images, containers, volumes and networks.", kind="course"), m.TrainingModule(skill="Docker", title="Container configuration exercise", description="Fix a compose file so two services communicate.", kind="exercise")])
    db.add_all([m.WorkTask(title="Fix order-total rounding bug", assignee_id=dev.id, assigner_id=mg.id, priority="high", due=date.today() + timedelta(days=2)), m.WorkTask(title="Add GET /orders/{id} endpoint", assignee_id=dev.id, assigner_id=mg.id, due=date.today() + timedelta(days=5))])
    db.add_all([m.OrgIssue(title="Leave approval steps conflict between Handbook and HR memo", evidence="Two documents name different approvers", severity="high", process="Leave"), m.OrgIssue(title="Docker setup guide is outdated", evidence="Referenced in 4 employee questions", severity="medium", process="Onboarding")])
    db.add(m.Notification(user_id=dev.id, title="Welcome to Nimbus Dynamics", body="Start with your onboarding checklist.")); db.commit()
    seed_jobs(db)
    db.close()
    print("Seeded. Logins: hr@demo.io / manager@demo.io / dev@demo.io  password Demo@1234")
if __name__ == "__main__": run()
