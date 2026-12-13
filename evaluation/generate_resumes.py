"""Deterministic generator for 45 detailed fictional PeoplePulse resumes.

Phase 3, Task 2: Reads `datasets/employees/employee_profiles_300.csv`, selects 45
representative employees, renders varied-quality `resumeText` (`detailed`,
`concise`, `imperfect`), and writes `datasets/resumes/fictional_resumes_45.json`.
Every structured skill, role, project, and certification is grounded in `resumeText`.
"""

from __future__ import annotations

import csv
import json
import random
import sys
from pathlib import Path

SEED = 20261213
TOTAL_RESUMES = 45

ROOT_DIR = Path(__file__).resolve().parent.parent
EMPLOYEES_CSV = ROOT_DIR / "datasets" / "employees" / "employee_profiles_300.csv"
OUTPUT_JSON = ROOT_DIR / "datasets" / "resumes" / "fictional_resumes_45.json"

REQUIRED_KEYS = [
    "resumeId",
    "employeeId",
    "fullName",
    "education",
    "skills",
    "workExperience",
    "projects",
    "certifications",
    "resumeText",
]

FICTIONAL_COMPANIES = [
    "PeoplePulse Labs, Pune",
    "Sahyadri Cloud Systems, Pune",
    "DeccanFin Technologies, Pune",
    "Kothrud DataWorks Pvt Ltd, Pune",
    "VimanTech Digital, Pune",
    "BanerByte Solutions, Pune",
]

QUALITY_STYLES = ["detailed", "concise", "imperfect"]


def load_employees(csv_path: Path) -> dict[str, dict[str, str]]:
    with csv_path.open("r", newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        return {row["employeeId"]: row for row in reader}


def parse_education(edu_str: str, years_exp: float, rng: random.Random) -> dict[str, str]:
    parts = [p.strip() for p in edu_str.split(",", 1)]
    degree = parts[0]
    institution = parts[1] if len(parts) > 1 else "Pune University"
    grad_year = max(2012, min(2025, 2026 - int(round(years_exp)) - rng.randint(0, 1)))
    return {
        "degree": degree,
        "institution": institution,
        "graduationYear": str(grad_year),
    }


def render_resume_text(
    style: str,
    full_name: str,
    location: str,
    education: list[dict[str, str]],
    skills: list[str],
    work_exp: list[dict[str, object]],
    projects: list[dict[str, str]],
    certifications: list[str],
) -> str:
    edu = education[0]
    exp = work_exp[0]
    skills_line = ", ".join(skills)

    if style == "detailed":
        lines = [
            f"{full_name}",
            f"Location: {location}",
            "",
            "PROFESSIONAL SUMMARY",
            f"{exp['role']} with {exp['years']} years of hands-on experience delivering production solutions in {skills_line}.",
            "",
            "TECHNICAL SKILLS",
            f"- {skills_line}",
            "",
            "WORK EXPERIENCE",
            f"{exp['role']} | {exp['company']} ({exp['duration']})",
            *[f"  * {h}" for h in exp["highlights"]],
            "",
            "PROJECTS",
            *[f"- {p['name']}: {p['description']}" for p in projects],
            "",
            "EDUCATION",
            f"{edu['degree']} — {edu['institution']} ({edu['graduationYear']})",
        ]
        if certifications:
            lines.extend(["", "CERTIFICATIONS", *[f"- {c}" for c in certifications]])
        return "\n".join(lines)

    if style == "concise":
        lines = [
            f"{full_name} ({location})",
            f"Skills: {skills_line}",
            f"Experience: {exp['role']} at {exp['company']} [{exp['duration']}] - {exp['highlights'][0]}",
            f"Projects: " + "; ".join(f"{p['name']} ({p['description']})" for p in projects),
            f"Education: {edu['degree']}, {edu['institution']} ({edu['graduationYear']})",
        ]
        if certifications:
            lines.append("Certifications: " + ", ".join(certifications))
        return "\n".join(lines)

    # style == "imperfect": informal spacing, mixed casing headers, minimal formatting
    lines = [
        f"NAME: {full_name} - {location}",
        f"skills -- {' / '.join(skills)}",
        f"work: {exp['role']} @ {exp['company']} ({exp['duration']}). {exp['highlights'][0]}",
        "projects: " + " | ".join(f"{p['name']} - {p['description']}" for p in projects),
        f"edu: {edu['degree']} | {edu['institution']} {edu['graduationYear']}",
    ]
    if certifications:
        lines.append("certs: " + "; ".join(certifications))
    return "\n".join(lines)


def generate_resumes(employees: dict[str, dict[str, str]], seed: int = SEED) -> list[dict[str, object]]:
    rng = random.Random(seed)
    emp_ids = sorted(employees.keys())
    selected_emp_ids = rng.sample(emp_ids, k=TOTAL_RESUMES)

    resumes: list[dict[str, object]] = []
    for idx, emp_id in enumerate(selected_emp_ids, start=1):
        emp = employees[emp_id]
        resume_id = f"RES-{idx:03d}"
        years_exp = float(emp["yearsExperience"])
        style = QUALITY_STYLES[(idx - 1) % len(QUALITY_STYLES)]

        skills = [s.strip() for s in emp["skills"].split(";") if s.strip()]
        raw_projects = [p.strip() for p in emp["projects"].split(";") if p.strip()]
        education = [parse_education(emp["education"], years_exp, rng)]

        company = rng.choice(FICTIONAL_COMPANIES)
        start_year = max(2014, 2026 - max(1, int(round(years_exp))))
        duration = f"{start_year} - Present"

        highlight = (
            f"Delivered {emp['department']} initiatives using {', '.join(skills[:3])} "
            f"across {emp['location']} teams."
        )
        work_exp = [
            {
                "role": emp["currentRole"],
                "company": company,
                "location": emp["location"],
                "duration": duration,
                "years": years_exp,
                "highlights": [highlight],
            }
        ]

        projects = [
            {
                "name": proj_name,
                "description": f"Applied {skills[0]} and {skills[min(1, len(skills) - 1)]} in {emp['department']} delivery.",
            }
            for proj_name in raw_projects
        ]

        cert_str = emp["certifications"].strip()
        certifications = [] if cert_str.lower() == "none" else [cert_str]

        # For imperfect resumes, occasionally omit optional certifications in both structured field and text
        if style == "imperfect" and idx % 2 == 0:
            certifications = []

        resume_text = render_resume_text(
            style=style,
            full_name=emp["fullName"],
            location=emp["location"],
            education=education,
            skills=skills,
            work_exp=work_exp,
            projects=projects,
            certifications=certifications,
        )

        resumes.append(
            {
                "resumeId": resume_id,
                "employeeId": emp_id,
                "fullName": emp["fullName"],
                "resumeQuality": style,
                "education": education,
                "skills": skills,
                "workExperience": work_exp,
                "projects": projects,
                "certifications": certifications,
                "resumeText": resume_text,
            }
        )

    return resumes


def validate_resumes(json_path: Path, employees: dict[str, dict[str, str]]) -> dict[str, object]:
    with json_path.open("r", encoding="utf-8") as f:
        data = json.load(f)

    if not isinstance(data, list) or len(data) != TOTAL_RESUMES:
        raise ValueError(f"Expected {TOTAL_RESUMES} resumes, found {len(data) if isinstance(data, list) else type(data)}")

    seen_resume_ids: set[str] = set()
    seen_emp_ids: set[str] = set()
    style_counts: dict[str, int] = {"detailed": 0, "concise": 0, "imperfect": 0}

    for i, item in enumerate(data, start=1):
        for key in REQUIRED_KEYS:
            if key not in item:
                raise ValueError(f"Resume index {i}: missing key '{key}'")

        expected_res_id = f"RES-{i:03d}"
        if item["resumeId"] != expected_res_id:
            raise ValueError(f"Expected {expected_res_id}, got {item['resumeId']}")
        if item["resumeId"] in seen_resume_ids:
            raise ValueError(f"Duplicate resumeId: {item['resumeId']}")
        seen_resume_ids.add(item["resumeId"])

        emp_id = item["employeeId"]
        if emp_id not in employees:
            raise ValueError(f"{item['resumeId']}: unknown employeeId {emp_id}")
        if emp_id in seen_emp_ids:
            raise ValueError(f"Duplicate employeeId reference: {emp_id}")
        seen_emp_ids.add(emp_id)

        if item["fullName"] != employees[emp_id]["fullName"]:
            raise ValueError(f"{item['resumeId']}: fullName mismatch with {emp_id}")

        text = item["resumeText"]
        if not isinstance(text, str) or len(text.strip()) < 40:
            raise ValueError(f"{item['resumeId']}: resumeText too short")

        # Evidence grounding check: structured fields must be supported by resumeText
        for skill in item["skills"]:
            if skill not in text:
                raise ValueError(f"{item['resumeId']}: skill '{skill}' not grounded in resumeText")
        for exp in item["workExperience"]:
            if exp["role"] not in text or exp["company"] not in text:
                raise ValueError(f"{item['resumeId']}: workExperience not grounded in resumeText")
        for proj in item["projects"]:
            if proj["name"] not in text:
                raise ValueError(f"{item['resumeId']}: project '{proj['name']}' not grounded in resumeText")
        for cert in item["certifications"]:
            if cert not in text:
                raise ValueError(f"{item['resumeId']}: certification '{cert}' not grounded in resumeText")

        style = item.get("resumeQuality", "unknown")
        style_counts[style] = style_counts.get(style, 0) + 1

    return {
        "record_count": len(data),
        "unique_resume_ids": len(seen_resume_ids),
        "unique_employee_links": len(seen_emp_ids),
        "quality_distribution": style_counts,
        "status": "PASSED",
    }


def main() -> int:
    employees = load_employees(EMPLOYEES_CSV)
    resumes = generate_resumes(employees, SEED)

    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_JSON.open("w", encoding="utf-8") as f:
        json.dump(resumes, f, indent=2, ensure_ascii=False)

    report = validate_resumes(OUTPUT_JSON, employees)
    print(f"Generated: {OUTPUT_JSON}")
    print(f"Records: {report['record_count']}")
    print(f"Unique Resume IDs: {report['unique_resume_ids']}")
    print(f"Valid Employee Links: {report['unique_employee_links']}")
    print(f"Quality Distribution: {report['quality_distribution']}")
    print(f"Validation: {report['status']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
