"""Deterministic generator for 300 fictional PeoplePulse (Pune) employee profiles.

Phase 3, Task 1: Generates `datasets/employees/employee_profiles_300.csv` using
only the Python standard library and validates record count, ID uniqueness,
required fields, and experience ranges.
"""

from __future__ import annotations

import csv
import random
import sys
from pathlib import Path

SEED = 20261212
TOTAL_EMPLOYEES = 300

ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_CSV = ROOT_DIR / "datasets" / "employees" / "employee_profiles_300.csv"

FIELDNAMES = [
    "employeeId",
    "fullName",
    "department",
    "currentRole",
    "education",
    "skills",
    "yearsExperience",
    "projects",
    "certifications",
    "location",
]

FIRST_NAMES = [
    "Aarav", "Vihaan", "Aditya", "Rohan", "Kabir", "Siddharth", "Pranav", "Arjun",
    "Karthik", "Nikhil", "Dev", "Yash", "Omkar", "Tejas", "Harsh", "Saurabh",
    "Ananya", "Diya", "Priya", "Meera", "Ishita", "Kavya", "Sneha", "Riya",
    "Tanvi", "Nandini", "Zoya", "Aditi", "Shruti", "Pooja", "Aishwarya", "Neha",
    "Raghav", "Manish", "Varun", "Kunal", "Shubham", "Akshay", "Gaurav", "Nitin",
    "Bhavna", "Komal", "Swati", "Pallavi", "Mrunal", "Sonal", "Divya", "Kirti",
]

LAST_NAMES = [
    "Sharma", "Deshmukh", "Kulkarni", "Nair", "Iyer", "Joshi", "Patil", "Verma",
    "Mehta", "Rao", "Gupta", "Reddy", "Khan", "Chatterjee", "Malhotra", "Kapoor",
    "Bhat", "Gokhale", "Pawar", "Singh", "Agarwal", "Banerjee", "Chavan", "Shinde",
    "Kamble", "Menon", "Subramanian", "Bansal", "Saxena", "Tiwari",
]

PUNE_LOCATIONS = [
    "Pune (Hinjewadi)",
    "Pune (Kharadi)",
    "Pune (Baner)",
    "Pune (Magarpatta)",
    "Pune (Viman Nagar)",
]

TRACKS = [
    {
        "department": "Engineering",
        "base_role": "Backend Engineer",
        "educations": [
            "B.Tech in Computer Science & Engineering, PICT Pune",
            "B.E. in Information Technology, Savitribai Phule Pune University",
            "M.Tech in Software Systems, COEP Technological University",
        ],
        "core_skills": ["Node.js", "Express.js", "MongoDB", "PostgreSQL", "REST APIs", "Docker", "Redis", "Git"],
        "projects": [
            "Distributed Audit Log Service using Node.js and MongoDB",
            "High-Throughput Candidate Ingestion API with Redis Caching",
            "Microservices Rate Limiter and API Gateway Middleware",
        ],
        "certifications": [
            "AWS Certified Cloud Practitioner",
            "MongoDB Certified Developer Associate",
            "Docker Certified Associate",
            "None",
        ],
    },
    {
        "department": "Engineering",
        "base_role": "Frontend Engineer",
        "educations": [
            "B.E. in Computer Engineering, MIT-WPU Pune",
            "B.Tech in Information Technology, VIT Pune",
            "MCA, Savitribai Phule Pune University",
        ],
        "core_skills": ["React", "Vite", "Tailwind CSS", "JavaScript", "TypeScript", "React Router", "Recharts", "HTML5"],
        "projects": [
            "Dark SaaS Analytics Dashboard in React and Recharts",
            "Accessible Multi-Step Recruitment Workflow Component Library",
            "Real-Time Client-Side File Staging and Preview UI",
        ],
        "certifications": [
            "Meta Front-End Developer Certificate",
            "W3C Web Accessibility Specialist",
            "None",
        ],
    },
    {
        "department": "Engineering",
        "base_role": "Full Stack Engineer",
        "educations": [
            "B.Tech in Computer Science, COEP Technological University",
            "B.E. in Computer Engineering, Cummins College Pune",
            "B.Tech in Information Technology, IIIT Pune",
        ],
        "core_skills": ["React", "Node.js", "Express.js", "MongoDB", "Tailwind CSS", "TypeScript", "Docker", "Git"],
        "projects": [
            "End-to-End Job Requisition and Applicant Tracking Portal",
            "Role-Based Recruiter Review Platform with Audit Trails",
            "Automated Resume Parser and Structured JSON Inspector",
        ],
        "certifications": [
            "AWS Certified Developer - Associate",
            "MongoDB Certified Developer Associate",
            "None",
        ],
    },
    {
        "department": "Data & AI",
        "base_role": "AI & Prompt Engineer",
        "educations": [
            "M.Sc. in Data Science, Savitribai Phule Pune University",
            "B.Tech in Artificial Intelligence & Data Science, VIT Pune",
            "M.Tech in Data Science, Symbiosis Institute of Technology",
        ],
        "core_skills": ["Python", "Prompt Engineering", "LLM Evaluation", "FastAPI", "JSON Schema", "Pandas", "SQL", "Git"],
        "projects": [
            "Counterfactual Name & Gender Bias Evaluation Harness in Python",
            "Grounded Resume Extraction Pipeline with Evidence Verification",
            "10-Run Prompt Reliability and Schema Adherence Benchmark",
        ],
        "certifications": [
            "DeepLearning.AI Generative AI Specialization",
            "Google Cloud Digital Leader",
            "None",
        ],
    },
    {
        "department": "Data & AI",
        "base_role": "Data Analyst",
        "educations": [
            "B.Sc. in Statistics & Data Science, Fergusson College Pune",
            "M.Sc. in Computer Applications, Symbiosis Pune",
            "B.Tech in Computer Science, MIT-WPU Pune",
        ],
        "core_skills": ["Python", "SQL", "Pandas", "NumPy", "Excel", "Recharts", "Data Visualization", "Statistics"],
        "projects": [
            "Workforce Skill Gap & Hiring Funnel Analytics Pipeline",
            "Automated CSV/Excel Candidate Profile Quality Validator",
            "Demographic Parity & Selection Delta Reporting Suite",
        ],
        "certifications": [
            "Microsoft Certified: Power BI Data Analyst Associate",
            "Google Data Analytics Certificate",
            "None",
        ],
    },
    {
        "department": "Quality Assurance",
        "base_role": "QA Automation Engineer",
        "educations": [
            "B.E. in Information Technology, PCCOE Pune",
            "B.Tech in Computer Engineering, Sinhgad College Pune",
            "MCA, Pune University",
        ],
        "core_skills": ["Playwright", "Selenium", "Python", "Pytest", "Postman", "API Testing", "CI/CD", "Git"],
        "projects": [
            "End-to-End Regression Suite for Recruitment SaaS Workflows",
            "Automated REST API Contract & Zod Schema Validation Harness",
            "Cross-Browser UI Accessibility and Responsive Layout Verifier",
        ],
        "certifications": [
            "ISTQB Certified Tester Foundation Level",
            "Postman API Testing Certification",
            "None",
        ],
    },
    {
        "department": "Product Management",
        "base_role": "Product Analyst",
        "educations": [
            "MBA in IT & Systems, Symbiosis Pune",
            "B.Tech in Computer Engineering, PICT Pune",
            "B.E. in Electronics & Telecommunication, VIT Pune",
        ],
        "core_skills": ["Product Analytics", "SQL", "PRD Writing", "Agile", "Jira", "User Research", "A/B Testing"],
        "projects": [
            "Human-in-the-Loop Recruiter Review Workflow Specification",
            "Time-to-Shortlist Funnel Telemetry and Bottleneck Study",
            "AI Transparency & Explainability UX Requirements Framework",
        ],
        "certifications": [
            "Certified Scrum Product Owner (CSPO)",
            "Pragmatic Institute Product Management",
            "None",
        ],
    },
    {
        "department": "Design & UX",
        "base_role": "UI/UX Designer",
        "educations": [
            "B.Des in User Experience Design, MIT Institute of Design Pune",
            "B.E. in Computer Science, Pune University",
            "M.Des in Interaction Design, Symbiosis Institute of Design",
        ],
        "core_skills": ["Figma", "Design Systems", "Prototyping", "Accessibility", "User Research", "Tailwind CSS"],
        "projects": [
            "Dark Enterprise SaaS Design System & Component Tokens",
            "Bias Comparison Diff Viewer & Evidence Highlighting UX",
            "Responsive Recruiter Decision Queue Interface",
        ],
        "certifications": [
            "Google UX Design Certificate",
            "NN/g UX Certification",
            "None",
        ],
    },
    {
        "department": "People Operations",
        "base_role": "PeopleOps Analyst",
        "educations": [
            "MBA in Human Resources, SCMHRD Pune",
            "BBA in HR & Analytics, Symbiosis Pune",
            "M.A. in Industrial Psychology, Savitribai Phule Pune University",
        ],
        "core_skills": ["Technical Recruiting", "Structured Interviewing", "HR Analytics", "Excel", "ATS Workflows", "Compliance"],
        "projects": [
            "Blind Resume Screening & Bias Mitigation SOP for Pune Hiring",
            "Recruiter Decision Rationale & Audit Governance Playbook",
            "300-Employee Skill Taxonomy Standardization Initiative",
        ],
        "certifications": [
            "SHRM Certified Professional (SHRM-CP)",
            "LinkedIn Certified Professional - Recruiter",
            "None",
        ],
    },
]


def seniority_prefix(years: float) -> str:
    if years < 2.0:
        return "Associate "
    if years >= 5.5:
        return "Senior "
    return ""


def generate_profiles(seed: int = SEED) -> list[dict[str, str]]:
    rng = random.Random(seed)
    profiles: list[dict[str, str]] = []

    for idx in range(1, TOTAL_EMPLOYEES + 1):
        employee_id = f"EMP-{idx:03d}"
        full_name = f"{rng.choice(FIRST_NAMES)} {rng.choice(LAST_NAMES)}"
        track = rng.choice(TRACKS)

        years = round(rng.uniform(0.5, 11.5), 1)
        current_role = f"{seniority_prefix(years)}{track['base_role']}"
        education = rng.choice(track["educations"])

        skill_count = rng.randint(4, min(6, len(track["core_skills"])))
        selected_skills = rng.sample(track["core_skills"], k=skill_count)

        proj_count = rng.randint(1, 2)
        selected_projects = rng.sample(track["projects"], k=proj_count)

        certification = rng.choice(track["certifications"])
        location = rng.choice(PUNE_LOCATIONS)

        profiles.append(
            {
                "employeeId": employee_id,
                "fullName": full_name,
                "department": track["department"],
                "currentRole": current_role,
                "education": education,
                "skills": "; ".join(selected_skills),
                "yearsExperience": f"{years:.1f}",
                "projects": "; ".join(selected_projects),
                "certifications": certification,
                "location": location,
            }
        )

    return profiles


def write_csv(profiles: list[dict[str, str]], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
        writer.writeheader()
        writer.writerows(profiles)


def validate_csv(csv_path: Path) -> dict[str, object]:
    if not csv_path.exists():
        raise FileNotFoundError(f"Output CSV not found: {csv_path}")

    with csv_path.open("r", newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != FIELDNAMES:
            raise ValueError(f"Unexpected CSV headers: {reader.fieldnames}")
        rows = list(reader)

    if len(rows) != TOTAL_EMPLOYEES:
        raise ValueError(f"Expected {TOTAL_EMPLOYEES} rows, found {len(rows)}")

    seen_ids: set[str] = set()
    min_exp = float("inf")
    max_exp = float("-inf")
    departments: set[str] = set()

    for i, row in enumerate(rows, start=1):
        expected_id = f"EMP-{i:03d}"
        emp_id = row["employeeId"]
        if emp_id != expected_id:
            raise ValueError(f"Row {i}: expected {expected_id}, got {emp_id}")
        if emp_id in seen_ids:
            raise ValueError(f"Duplicate employeeId: {emp_id}")
        seen_ids.add(emp_id)

        for field in FIELDNAMES:
            if not row[field] or not row[field].strip():
                raise ValueError(f"{emp_id}: empty required field '{field}'")

        exp = float(row["yearsExperience"])
        if not (0.5 <= exp <= 15.0):
            raise ValueError(f"{emp_id}: invalid yearsExperience {exp}")
        min_exp = min(min_exp, exp)
        max_exp = max(max_exp, exp)
        departments.add(row["department"])

    return {
        "record_count": len(rows),
        "unique_ids": len(seen_ids),
        "departments_count": len(departments),
        "experience_range": f"{min_exp:.1f} - {max_exp:.1f} years",
        "status": "PASSED",
    }


def main() -> int:
    profiles = generate_profiles(SEED)
    write_csv(profiles, OUTPUT_CSV)
    report = validate_csv(OUTPUT_CSV)

    print(f"Generated: {OUTPUT_CSV}")
    print(f"Records: {report['record_count']}")
    print(f"Unique IDs: {report['unique_ids']}")
    print(f"Departments: {report['departments_count']}")
    print(f"Experience Range: {report['experience_range']}")
    print(f"Validation: {report['status']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
