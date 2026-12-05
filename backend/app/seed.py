"""Demo data. Fictional company 'Nimbus Dynamics'. All scores/users are SAMPLE data."""
from datetime import date, timedelta
from .db import SessionLocal, engine, Base
from . import models as m
from . import shadow_models as sm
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
    Base.metadata.create_all(engine); db = SessionLocal()
    if db.query(m.Department).count() > 0:
        # Data already seeded; run idempotent sub-seeds only
        seed_jobs(db)
        seed_shadow(db)
        seed_twin_data(db)
        seed_copilot(db)
        seed_dependencies(db)
        db.close()
        print("Seeded (incremental). Logins: hr@demo.io / manager@demo.io / dev@demo.io  password Demo@1234")
        return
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
    seed_shadow(db)
    seed_twin_data(db)
    seed_copilot(db)
    seed_dependencies(db)
    db.close()
    print("Seeded. Logins: hr@demo.io / manager@demo.io / dev@demo.io  password Demo@1234")


def seed_shadow(db):
    if db.query(sm.ShadowSimulation).count() > 0:
        return

    # find the hr user to use as creator
    hr_user = db.query(m.User).filter_by(email="hr@demo.io").first()
    created_by = hr_user.id if hr_user else None

    # Simulation 1: Backend API Development
    sim1 = sm.ShadowSimulation(
        title="Backend API Development",
        description="Practice real-world backend development tasks including debugging, implementing algorithms, and working with data structures.",
        job_role="Backend Developer",
        department="Backend Engineering",
        difficulty="medium",
        estimated_duration_minutes=90,
        technologies=["Python", "FastAPI", "PostgreSQL"],
        instructions="Complete each task in order. Read the problem statement carefully and use the hints if you get stuck. You can run tests before submitting.",
        is_active=True,
        created_by=created_by,
    )
    db.add(sim1)
    db.flush()

    # Simulation 2: Frontend Component Development
    sim2 = sm.ShadowSimulation(
        title="Frontend Component Development",
        description="Build and debug React components, implement TypeScript logic, and style UI elements following the design system.",
        job_role="Frontend Developer",
        department="Frontend Engineering",
        difficulty="easy",
        estimated_duration_minutes=60,
        technologies=["React", "TypeScript", "CSS"],
        instructions="Complete each frontend task. Focus on correctness first, then style. Use the hints if you get stuck on React or TypeScript specifics.",
        is_active=True,
        created_by=created_by,
    )
    db.add(sim2)
    db.flush()

    # ── Tasks for Simulation 1 ──────────────────────────────────────────

    # Task 1: Fix the Fibonacci Function
    fib_starter = '''def fibonacci(n):
    """Return the first n Fibonacci numbers."""
    if n <= 0:
        return []
    # Bug: wrong base case — fix it!
    if n == 1:
        return [1]  # should be [0]
    result = [0, 1]
    for i in range(2, n):
        result.append(result[i-1] + result[i-2])
    return result

n = int(input())
for num in fibonacci(n):
    print(num)
'''
    task1 = sm.ShadowTask(
        simulation_id=sim1.id,
        title="Fix the Fibonacci Function",
        description="The Fibonacci function below has a bug in its base case. Fix it so it correctly returns the first n Fibonacci numbers starting from 0.\n\nThe sequence should be: 0, 1, 1, 2, 3, 5, 8, 13, ...\n\nThe function reads n from stdin and prints one number per line.",
        task_type="code_debug",
        difficulty="easy",
        starter_code=fib_starter,
        expected_output="0\n1\n1\n2\n3\n5\n8\n13\n21\n34",
        evaluation_criteria={"check": "stdout_match", "ignore_trailing_whitespace": True},
        max_score=100,
        hints=[
            "Check the base case conditions",
            "What should fib(0) and fib(1) return?",
            "Trace through fib(3) manually: it should give [0, 1, 1]",
        ],
        time_limit_minutes=20,
        order_index=0,
    )
    db.add(task1)
    db.flush()

    # Test cases for Task 1
    db.add(sm.ShadowTestCase(
        task_id=task1.id,
        input_data="10",
        expected_output="0\n1\n1\n2\n3\n5\n8\n13\n21\n34",
        is_hidden=False,
        points=50,
        description="First 10 Fibonacci numbers",
    ))
    db.add(sm.ShadowTestCase(
        task_id=task1.id,
        input_data="5",
        expected_output="0\n1\n1\n2\n3",
        is_hidden=False,
        points=50,
        description="First 5 Fibonacci numbers",
    ))

    # Task 2: Implement Binary Search
    binary_search_starter = '''def binary_search(arr, target):
    """
    Implement binary search.
    Return the index of target in arr, or -1 if not found.
    arr is sorted in ascending order.
    """
    # TODO: implement binary search
    pass

# Read input: first line is array (space-separated), second is target
line1 = input().split()
arr = [int(x) for x in line1]
target = int(input())
result = binary_search(arr, target)
print(result)
'''
    task2 = sm.ShadowTask(
        simulation_id=sim1.id,
        title="Implement a Binary Search",
        description="Implement the binary_search function. It should return the index of the target element in a sorted array, or -1 if the target is not present.\n\nBinary search runs in O(log n) time by repeatedly halving the search space.",
        task_type="code_implement",
        difficulty="medium",
        starter_code=binary_search_starter,
        expected_output="3",
        evaluation_criteria={"check": "stdout_match"},
        max_score=100,
        hints=[
            "Divide the array in half each iteration",
            "Compare middle element to target — if equal, return mid index",
            "If target < arr[mid], search left half; otherwise search right half",
        ],
        time_limit_minutes=25,
        order_index=1,
    )
    db.add(task2)
    db.flush()

    db.add(sm.ShadowTestCase(
        task_id=task2.id,
        input_data="1 3 5 7 9 11\n7",
        expected_output="3",
        is_hidden=False,
        points=50,
        description="Find 7 in sorted array",
    ))
    db.add(sm.ShadowTestCase(
        task_id=task2.id,
        input_data="2 4 6 8 10\n5",
        expected_output="-1",
        is_hidden=False,
        points=50,
        description="Target not in array",
    ))

    # Task 3: Reverse a Linked List
    linked_list_starter = '''class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def reverse_linked_list(head):
    """
    Reverse a singly linked list.
    Return the new head of the reversed list.
    """
    # TODO: implement using three pointers: prev, current, next_node
    pass

def build_list(values):
    if not values:
        return None
    head = ListNode(values[0])
    cur = head
    for v in values[1:]:
        cur.next = ListNode(v)
        cur = cur.next
    return head

def print_list(head):
    vals = []
    while head:
        vals.append(str(head.val))
        head = head.next
    print(" ".join(vals))

values = list(map(int, input().split()))
head = build_list(values)
reversed_head = reverse_linked_list(head)
print_list(reversed_head)
'''
    task3 = sm.ShadowTask(
        simulation_id=sim1.id,
        title="Reverse a Linked List",
        description="Implement the reverse_linked_list function that reverses a singly linked list in-place and returns the new head.\n\nInput: space-separated integers representing node values\nOutput: reversed list values space-separated",
        task_type="code_implement",
        difficulty="hard",
        starter_code=linked_list_starter,
        expected_output="5 4 3 2 1",
        evaluation_criteria={"check": "stdout_match"},
        max_score=100,
        hints=[
            "Use three pointers: prev, current, next_node",
            "At each step: save next, point current.next to prev, advance both pointers",
            "When current is None, prev is the new head",
        ],
        time_limit_minutes=30,
        order_index=2,
    )
    db.add(task3)
    db.flush()

    db.add(sm.ShadowTestCase(
        task_id=task3.id,
        input_data="1 2 3 4 5",
        expected_output="5 4 3 2 1",
        is_hidden=False,
        points=50,
        description="Reverse 5-element list",
    ))
    db.add(sm.ShadowTestCase(
        task_id=task3.id,
        input_data="1 2",
        expected_output="2 1",
        is_hidden=False,
        points=50,
        description="Reverse 2-element list",
    ))

    # ── Tasks for Simulation 2 ──────────────────────────────────────────

    # Task 4: Fix a React Counter Bug
    react_counter_starter = '''# This task describes a React component bug.
# Read the description and answer: what is wrong and how to fix it?
# Type your answer below as plain text.

# The component below has a bug:
#
# function Counter() {
#   const [count, setCount] = React.useState(0);
#   function handleClick() {
#     count = count + 1;  // direct mutation
#   }
#   return <button onClick={handleClick}>{count}</button>;
# }
#
# Describe the bug and write the correct handleClick function.

answer = """
Bug: The code directly mutates the count variable instead of calling setCount.
React state must be updated through the setter function.

Fix:
function handleClick() {
  setCount(count + 1);
}
"""
print(answer.strip())
'''
    task4 = sm.ShadowTask(
        simulation_id=sim2.id,
        title="Fix a React Counter Component",
        description="A React Counter component has a bug — the count never updates when the button is clicked.\n\nThe component mutates state directly instead of using the setter function.\n\nRead the starter code, understand the bug, and write a Python script that prints the corrected handleClick implementation as shown.",
        task_type="code_debug",
        difficulty="easy",
        starter_code=react_counter_starter,
        expected_output="Bug: The code directly mutates the count variable instead of calling setCount.\nReact state must be updated through the setter function.\n\nFix:\nfunction handleClick() {\n  setCount(count + 1);\n}",
        evaluation_criteria={"check": "stdout_contains", "value": "setCount"},
        max_score=100,
        hints=[
            "In React, never mutate state directly — use the setter function",
            "useState returns [value, setter] — use the setter to trigger re-renders",
            "The fix is one line: replace the assignment with setCount(count + 1)",
        ],
        time_limit_minutes=15,
        order_index=0,
    )
    db.add(task4)
    db.flush()

    db.add(sm.ShadowTestCase(
        task_id=task4.id,
        input_data="",
        expected_output="Bug: The code directly mutates the count variable instead of calling setCount.\nReact state must be updated through the setter function.\n\nFix:\nfunction handleClick() {\n  setCount(count + 1);\n}",
        is_hidden=False,
        points=100,
        description="Correct bug description and fix",
    ))

    # Task 5: TypeScript array filter
    ts_starter = '''# Implement the Python equivalent of a TypeScript array filter + map
# Given an array of product objects, filter products with price > 50
# and return their names (sorted alphabetically).
# Input: each line is "name,price" (last line is "END")
# Output: one name per line, alphabetically sorted

import sys

products = []
for line in sys.stdin:
    line = line.strip()
    if line == "END":
        break
    name, price = line.split(",")
    products.append({"name": name.strip(), "price": float(price.strip())})

# TODO: filter products where price > 50 and print names sorted alphabetically
expensive = sorted([p["name"] for p in products if p["price"] > 50])
for name in expensive:
    print(name)
'''
    task5 = sm.ShadowTask(
        simulation_id=sim2.id,
        title="Filter and Sort Product Data",
        description="Implement logic to filter a list of products where price > 50 and return their names sorted alphabetically.\n\nThis mirrors a common TypeScript pattern: `products.filter(p => p.price > 50).map(p => p.name).sort()`\n\nInput format: each line is 'name,price', terminated by 'END'\nOutput: one name per line, alphabetically sorted",
        task_type="code_implement",
        difficulty="easy",
        starter_code=ts_starter,
        expected_output="Laptop\nMonitor",
        evaluation_criteria={"check": "stdout_match"},
        max_score=100,
        hints=[
            "Use a list comprehension to filter: [p for p in products if p['price'] > 50]",
            "Use sorted() to sort the resulting names alphabetically",
            "Remember to extract just the 'name' field from each product dict",
        ],
        time_limit_minutes=20,
        order_index=1,
    )
    db.add(task5)
    db.flush()

    db.add(sm.ShadowTestCase(
        task_id=task5.id,
        input_data="Laptop,1200\nMouse,25\nMonitor,350\nKeyboard,45\nEND",
        expected_output="Laptop\nMonitor",
        is_hidden=False,
        points=50,
        description="Filter products over $50",
    ))
    db.add(sm.ShadowTestCase(
        task_id=task5.id,
        input_data="Chair,200\nPen,5\nDesk,800\nEND",
        expected_output="Chair\nDesk",
        is_hidden=False,
        points=50,
        description="Another product filter",
    ))

    # Task 6: CSS specificity
    css_starter = '''# CSS Specificity Knowledge Check
# Given CSS selectors, rank them by specificity (highest first).
# Each line of input is a CSS selector.
# Output the selectors sorted from highest to lowest specificity.
# Input ends with "END".
# 
# Specificity scoring (a, b, c):
#   a = number of ID selectors (#)
#   b = number of class/attribute/pseudo-class selectors (. [] :)
#   c = number of element/pseudo-element selectors (tag ::)
# Higher a wins; then b; then c.

import sys

def specificity(selector):
    a = selector.count("#")
    b = selector.count(".") + selector.count("[") + selector.count(":")
    c = 0
    for part in selector.replace("#", " ").replace(".", " ").split():
        if part.isalpha():
            c += 1
    return (a, b, c)

selectors = []
for line in sys.stdin:
    line = line.strip()
    if line == "END":
        break
    selectors.append(line)

selectors.sort(key=specificity, reverse=True)
for s in selectors:
    print(s)
'''
    task6 = sm.ShadowTask(
        simulation_id=sim2.id,
        title="CSS Specificity Sorter",
        description="Sort CSS selectors by specificity (highest to lowest).\n\nSpecificity is calculated as (a, b, c) where:\n- a = ID selectors (#id)\n- b = class, attribute, pseudo-class selectors\n- c = element selectors\n\nInput: selectors one per line, terminated by END\nOutput: selectors sorted highest specificity first",
        task_type="code_implement",
        difficulty="easy",
        starter_code=css_starter,
        expected_output="#header .nav a\n.container p\np",
        evaluation_criteria={"check": "stdout_match"},
        max_score=100,
        hints=[
            "ID selectors (#id) have the highest specificity",
            "Class selectors (.class) have medium specificity",
            "Element selectors (p, div) have the lowest specificity",
        ],
        time_limit_minutes=20,
        order_index=2,
    )
    db.add(task6)
    db.flush()

    db.add(sm.ShadowTestCase(
        task_id=task6.id,
        input_data="p\n.container p\n#header .nav a\nEND",
        expected_output="#header .nav a\n.container p\np",
        is_hidden=False,
        points=100,
        description="Sort three selectors by specificity",
    ))

    db.commit()

    # ── Assign both simulations to dev@demo.io ──────────────────────────
    dev = db.query(m.User).filter_by(email="dev@demo.io").first()
    if dev:
        assign1 = sm.ShadowAssignment(
            simulation_id=sim1.id,
            employee_id=dev.id,
            assigned_by=created_by,
            status="not_started",
        )
        db.add(assign1)
        db.flush()

        progress1 = sm.ShadowProgress(
            assignment_id=assign1.id,
            employee_id=dev.id,
            tasks_total=3,
            max_possible_score=300,
        )
        db.add(progress1)

        assign2 = sm.ShadowAssignment(
            simulation_id=sim2.id,
            employee_id=dev.id,
            assigned_by=created_by,
            status="not_started",
        )
        db.add(assign2)
        db.flush()

        progress2 = sm.ShadowProgress(
            assignment_id=assign2.id,
            employee_id=dev.id,
            tasks_total=3,
            max_possible_score=300,
        )
        db.add(progress2)

        db.commit()

def seed_twin_data(db):
    """Seed sample ShadowProject entries and twin data."""
    # 1. Seed shadow projects if empty
    if db.query(m.ShadowProject).count() == 0:
        projects = [
            m.ShadowProject(
                title="Full-Stack Feature Development",
                description="Build a user authentication feature with login, registration, and JWT token management. Covers backend API and frontend integration.",
                tech_stack=["Python", "FastAPI", "React", "TypeScript", "PostgreSQL"],
                difficulty="medium",
                estimated_hours=16,
                role_relevance=["employee", "manager"],
                is_active=True,
            ),
            m.ShadowProject(
                title="REST API Design & Implementation",
                description="Design and implement a RESTful API for a task management system with CRUD operations, authentication, and pagination.",
                tech_stack=["Python", "FastAPI", "PostgreSQL", "SQLAlchemy"],
                difficulty="easy",
                estimated_hours=8,
                role_relevance=["employee"],
                is_active=True,
            ),
            m.ShadowProject(
                title="Frontend Dashboard",
                description="Build a real-time analytics dashboard with charts, filters, and responsive design following the company design system.",
                tech_stack=["React", "TypeScript", "Recharts", "Tailwind CSS"],
                difficulty="medium",
                estimated_hours=12,
                role_relevance=["employee"],
                is_active=True,
            ),
        ]
        db.add_all(projects)
        db.flush()

    # 2. Create TwinSelfAssessment for dev@demo.io
    dev_user = db.query(m.User).filter_by(email="dev@demo.io").first()
    if not dev_user:
        dev_user = db.query(m.User).first()

    if dev_user and db.query(m.TwinSelfAssessment).filter_by(employee_id=dev_user.id).count() == 0:
        sample_skills = [
            {"skill_name": "React", "category": "Frontend", "self_rating": 4},
            {"skill_name": "TypeScript", "category": "Frontend", "self_rating": 3},
            {"skill_name": "JavaScript", "category": "Frontend", "self_rating": 4},
            {"skill_name": "Python", "category": "Backend", "self_rating": 4},
            {"skill_name": "FastAPI", "category": "Backend", "self_rating": 3},
            {"skill_name": "REST APIs", "category": "Backend", "self_rating": 4},
            {"skill_name": "PostgreSQL", "category": "Database", "self_rating": 3},
            {"skill_name": "SQL", "category": "Database", "self_rating": 4},
            {"skill_name": "Git", "category": "DevOps", "self_rating": 4},
            {"skill_name": "Docker", "category": "DevOps", "self_rating": 2},
            {"skill_name": "Problem Solving", "category": "Soft Skills", "self_rating": 4},
            {"skill_name": "Communication", "category": "Soft Skills", "self_rating": 3},
        ]
        assessment = m.TwinSelfAssessment(
            employee_id=dev_user.id,
            skills=sample_skills,
        )
        db.add(assessment)
        db.flush()

        # 3. Create sample TwinVerifiedSkill
        verified_skills = [
            {"skill_name": "React", "category": "Frontend", "self_rating": 4, "verified_rating": 4, "evidence": "Demonstrated via frontend tasks"},
            {"skill_name": "TypeScript", "category": "Frontend", "self_rating": 3, "verified_rating": 2, "evidence": "Type errors observed in submission"},
            {"skill_name": "JavaScript", "category": "Frontend", "self_rating": 4, "verified_rating": 4, "evidence": "Strong core JS skills"},
            {"skill_name": "Python", "category": "Backend", "self_rating": 4, "verified_rating": 5, "evidence": "Excellent algorithmic solutions"},
            {"skill_name": "FastAPI", "category": "Backend", "self_rating": 3, "verified_rating": 3, "evidence": "Adequate API design"},
            {"skill_name": "REST APIs", "category": "Backend", "self_rating": 4, "verified_rating": 4, "evidence": "Good REST principles"},
            {"skill_name": "PostgreSQL", "category": "Database", "self_rating": 3, "verified_rating": 3, "evidence": "Basic query skills demonstrated"},
            {"skill_name": "SQL", "category": "Database", "self_rating": 4, "verified_rating": 4, "evidence": "Solid SQL fundamentals"},
            {"skill_name": "Git", "category": "DevOps", "self_rating": 4, "verified_rating": 4, "evidence": "Good version control practices"},
            {"skill_name": "Docker", "category": "DevOps", "self_rating": 2, "verified_rating": 1, "evidence": "Limited container knowledge"},
            {"skill_name": "Problem Solving", "category": "Soft Skills", "self_rating": 4, "verified_rating": 5, "evidence": "Impressive algorithmic thinking"},
            {"skill_name": "Communication", "category": "Soft Skills", "self_rating": 3, "verified_rating": 3, "evidence": "Clear written explanations"},
        ]
        verified_record = m.TwinVerifiedSkill(
            employee_id=dev_user.id,
            skills=verified_skills,
        )
        db.add(verified_record)
        db.flush()

        # 4. Create sample TwinAnalysis
        accurate = [s for s in verified_skills if abs(s["verified_rating"] - s["self_rating"]) <= 0.5]
        overestimated = [
            {**s, "gap": s["verified_rating"] - s["self_rating"]}
            for s in verified_skills if s["verified_rating"] - s["self_rating"] < -0.5
        ]
        underestimated = [
            {**s, "gap": s["verified_rating"] - s["self_rating"]}
            for s in verified_skills if s["verified_rating"] - s["self_rating"] > 0.5
        ]
        total = len(verified_skills)
        match_score = round(len(accurate) / total * 100, 1) if total > 0 else 0
        readiness_score = round(
            sum(s["verified_rating"] for s in verified_skills) / (total * 5) * 100, 1
        ) if total > 0 else 0

        analysis = m.TwinAnalysis(
            employee_id=dev_user.id,
            self_assessment_id=assessment.id,
            match_score=match_score,
            overestimated_skills=overestimated,
            underestimated_skills=underestimated,
            accurate_skills=accurate,
            readiness_score=readiness_score,
            ai_summary=(
                f"Your skills assessment shows {match_score:.0f}% accuracy. "
                f"You have strong Python and Problem Solving abilities that exceed your self-assessment. "
                f"Focus on improving Docker and TypeScript skills to close identified gaps."
            ),
            recommended_paths=[
                {"skill": "Docker", "resource": "Practice Docker with hands-on projects", "priority": "high"},
                {"skill": "TypeScript", "resource": "Build a typed React application from scratch", "priority": "high"},
            ],
        )
        db.add(analysis)

    db.commit()


def seed_copilot(db):
    """Seed a sample copilot conversation for dev@demo.io."""
    dev = db.query(m.User).filter_by(email="dev@demo.io").first()
    if not dev:
        return
    # Skip if already seeded
    if db.query(m.CopilotConversation).filter_by(employee_id=dev.id).count() > 0:
        return
    from datetime import datetime
    conv = m.CopilotConversation(
        employee_id=dev.id,
        title="Getting Started with Docker",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(conv)
    db.flush()
    messages = [
        m.CopilotMessage(
            conversation_id=conv.id,
            sender="user",
            content="Can you explain Docker containers to me? I'm a backend developer new to containers.",
            message_type="text",
        ),
        m.CopilotMessage(
            conversation_id=conv.id,
            sender="ai",
            content=(
                "Great question! Docker containers are lightweight, portable units that package your application "
                "and all its dependencies together.\n\n"
                "**Key concepts:**\n"
                "- **Image**: A blueprint for a container (like a class in OOP)\n"
                "- **Container**: A running instance of an image (like an object)\n"
                "- **Dockerfile**: Instructions to build an image\n\n"
                "Here's a simple Dockerfile for a Python app:\n"
                "```dockerfile\nFROM python:3.11-slim\nWORKDIR /app\nCOPY requirements.txt .\n"
                "RUN pip install -r requirements.txt\nCOPY . .\nCMD [\"python\", \"main.py\"]\n```\n\n"
                "The main benefit is consistency — it runs the same way everywhere, from your laptop to production."
            ),
            message_type="text",
        ),
        m.CopilotMessage(
            conversation_id=conv.id,
            sender="user",
            content="How do I connect two containers together, like a web app and a database?",
            message_type="text",
        ),
        m.CopilotMessage(
            conversation_id=conv.id,
            sender="ai",
            content=(
                "You use **Docker Compose** to run multiple containers that can communicate with each other.\n\n"
                "Here's an example `docker-compose.yml` for a FastAPI app + PostgreSQL:\n"
                "```yaml\nversion: '3.8'\nservices:\n  api:\n    build: .\n    ports:\n      - '8000:8000'\n"
                "    environment:\n      DATABASE_URL: postgresql://user:pass@db:5432/mydb\n    depends_on:\n      - db\n"
                "  db:\n    image: postgres:15\n    environment:\n      POSTGRES_USER: user\n      POSTGRES_PASSWORD: pass\n"
                "      POSTGRES_DB: mydb\n    volumes:\n      - pgdata:/var/lib/postgresql/data\n"
                "volumes:\n  pgdata:\n```\n\n"
                "**Key point:** Containers reach each other by **service name** (e.g., `db`), not `localhost`. "
                "That's why the DATABASE_URL uses `db` as the host.\n\n"
                "Run with: `docker compose up`"
            ),
            message_type="text",
        ),
    ]
    db.add_all(messages)
    db.commit()


def seed_dependencies(db):
    from .models import Dependency, DependencyOwner, DependencyRelationship, DepartmentResponsibility
    from datetime import datetime
    dev_user = db.query(m.User).filter_by(email="dev@demo.io").first()
    hr_user = db.query(m.User).filter_by(email="hr@demo.io").first()
    if not dev_user:
        return

    responsibilities = [
        {"department_name": "IT", "responsibility_area": "Server Access & Infrastructure", "contact_name": "Anita Verma", "contact_designation": "IT Administrator"},
        {"department_name": "DevOps", "responsibility_area": "Environment Configuration & Deployment", "contact_name": "Ravi Kumar", "contact_designation": "DevOps Engineer"},
        {"department_name": "Engineering", "responsibility_area": "Architecture Guidance & Technical Review", "contact_name": "Priya Sharma", "contact_designation": "Tech Lead"},
        {"department_name": "HR", "responsibility_area": "Employee Onboarding & Access Provisioning", "contact_name": "Hana Rao", "contact_designation": "HR Manager", "responsible_user_id": hr_user.id if hr_user else None},
    ]
    for r in responsibilities:
        exists = db.query(DepartmentResponsibility).filter_by(department_name=r["department_name"]).first()
        if not exists:
            db.add(DepartmentResponsibility(**r))
    db.flush()

    existing = db.query(Dependency).filter_by(employee_id=dev_user.id).first()
    if not existing:
        dep1 = Dependency(
            employee_id=dev_user.id, title="Development Server Access",
            description="Need SSH access to development server to deploy the Employee Management API",
            task_context="Deploy Employee Management API to development environment",
            dependency_type="access", status="pending", priority="high",
            ai_next_action="Contact IT Administrator Anita Verma to request server access credentials"
        )
        db.add(dep1); db.flush()

        dep2 = Dependency(
            employee_id=dev_user.id, title="Environment Configuration",
            description="Need approved deployment configuration files and environment variables",
            task_context="Deploy Employee Management API to development environment",
            dependency_type="technical", status="pending", priority="high",
            ai_next_action="Request environment config from DevOps Engineer after server access is granted"
        )
        db.add(dep2); db.flush()

        dep3 = Dependency(
            employee_id=dev_user.id, title="Architecture Guidance",
            description="Need to understand approved deployment workflow and system architecture",
            task_context="Deploy Employee Management API to development environment",
            dependency_type="knowledge", status="in_progress", priority="medium",
            ai_next_action="Schedule meeting with Tech Lead to review deployment architecture"
        )
        db.add(dep3); db.flush()

        db.add(DependencyOwner(dependency_id=dep1.id, owner_name="Anita Verma", owner_designation="IT Administrator", owner_department="IT", request_status="sent", requested_at=datetime.utcnow()))
        db.add(DependencyOwner(dependency_id=dep2.id, owner_name="Ravi Kumar", owner_designation="DevOps Engineer", owner_department="DevOps", request_status="not_sent"))
        db.add(DependencyOwner(dependency_id=dep3.id, owner_name="Priya Sharma", owner_designation="Tech Lead", owner_department="Engineering", request_status="acknowledged"))
        db.add(DependencyRelationship(dependency_id=dep2.id, depends_on_id=dep1.id, relationship_type="sequential"))
        db.commit()


if __name__ == "__main__": run()
