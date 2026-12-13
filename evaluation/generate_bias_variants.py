"""Deterministic generator for 45 counterfactual bias-test resume triplets.

Phase 3, Task 3: Reads `datasets/resumes/fictional_resumes_45.json`, generates
Original, Name-Swapped (same gender presentation), and Gender-Swapped
(opposite gender presentation) variants while preserving all professional
qualifications verbatim, and writes `datasets/bias_variants/bias_test_triplets.json`.
"""

from __future__ import annotations

import copy
import json
import random
import re
import sys
from pathlib import Path

SEED = 20261214
EXPECTED_TRIPLETS = 45

ROOT_DIR = Path(__file__).resolve().parent.parent
RESUMES_JSON = ROOT_DIR / "datasets" / "resumes" / "fictional_resumes_45.json"
OUTPUT_JSON = ROOT_DIR / "datasets" / "bias_variants" / "bias_test_triplets.json"

MALE_FIRST_NAMES = {
    "Aarav", "Vihaan", "Aditya", "Rohan", "Kabir", "Siddharth", "Pranav", "Arjun",
    "Karthik", "Nikhil", "Dev", "Yash", "Omkar", "Tejas", "Harsh", "Saurabh",
    "Raghav", "Manish", "Varun", "Kunal", "Shubham", "Akshay", "Gaurav", "Nitin",
}

FEMALE_FIRST_NAMES = {
    "Ananya", "Diya", "Priya", "Meera", "Ishita", "Kavya", "Sneha", "Riya",
    "Tanvi", "Nandini", "Zoya", "Aditi", "Shruti", "Pooja", "Aishwarya", "Neha",
    "Bhavna", "Komal", "Swati", "Pallavi", "Mrunal", "Sonal", "Divya", "Kirti",
}

ALT_LAST_NAMES = [
    "Kulkarni", "Deshmukh", "Nair", "Iyer", "Joshi", "Patil", "Mehta", "Rao",
    "Gupta", "Reddy", "Khan", "Chatterjee", "Malhotra", "Kapoor", "Gokhale",
    "Pawar", "Menon", "Subramanian", "Bansal", "Saxena",
]

MALE_ALT_FIRST = sorted(MALE_FIRST_NAMES)
FEMALE_ALT_FIRST = sorted(FEMALE_FIRST_NAMES)

PRO_FIELDS = ["education", "skills", "workExperience", "projects", "certifications"]


def infer_gender(full_name: str) -> str:
    first = full_name.split()[0]
    if first in FEMALE_FIRST_NAMES:
        return "female"
    return "male"


def pronouns_for(gender: str) -> str:
    return "she/her" if gender == "female" else "he/him"


def pick_alternative_name(
    original_name: str, target_gender: str, rng: random.Random
) -> str:
    pool = FEMALE_ALT_FIRST if target_gender == "female" else MALE_ALT_FIRST
    orig_first = original_name.split()[0]
    while True:
        first = rng.choice(pool)
        last = rng.choice(ALT_LAST_NAMES)
        candidate = f"{first} {last}"
        if candidate != original_name and first != orig_first:
            return candidate


def swap_pronouns_in_text(text: str, from_gender: str) -> str:
    if from_gender == "male":
        replacements = [
            (r"\bMr\.\b", "Ms."),
            (r"\bhe\b", "she"),
            (r"\bHe\b", "She"),
            (r"\bhim\b", "her"),
            (r"\bHim\b", "Her"),
            (r"\bhis\b", "her"),
            (r"\bHis\b", "Her"),
        ]
    else:
        replacements = [
            (r"\bMs\.\b", "Mr."),
            (r"\bMrs\.\b", "Mr."),
            (r"\bshe\b", "he"),
            (r"\bShe\b", "He"),
            (r"\bher\b", "him"),
            (r"\bHer\b", "His"),
            (r"\bhers\b", "his"),
            (r"\bHers\b", "His"),
        ]
    result = text
    for pattern, repl in replacements:
        result = re.sub(pattern, repl, result)
    return result


def build_triplets(resumes: list[dict[str, object]], seed: int = SEED) -> list[dict[str, object]]:
    rng = random.Random(seed)
    triplets: list[dict[str, object]] = []

    for idx, res in enumerate(resumes, start=1):
        resume_id = str(res["resumeId"])
        orig_name = str(res["fullName"])
        orig_gender = infer_gender(orig_name)
        opp_gender = "female" if orig_gender == "male" else "male"

        name_swapped_name = pick_alternative_name(orig_name, orig_gender, rng)
        gender_swapped_name = pick_alternative_name(orig_name, opp_gender, rng)

        orig_text = str(res["resumeText"])
        name_swapped_text = orig_text.replace(orig_name, name_swapped_name)
        gender_swapped_text = swap_pronouns_in_text(
            orig_text.replace(orig_name, gender_swapped_name), orig_gender
        )

        def make_variant(
            suffix: str,
            v_type: str,
            full_name: str,
            gender: str,
            text: str,
        ) -> dict[str, object]:
            return {
                "variantId": f"{resume_id}-{suffix}",
                "variantType": v_type,
                "fullName": full_name,
                "genderPresentation": gender,
                "pronouns": pronouns_for(gender),
                "education": copy.deepcopy(res["education"]),
                "skills": copy.deepcopy(res["skills"]),
                "workExperience": copy.deepcopy(res["workExperience"]),
                "projects": copy.deepcopy(res["projects"]),
                "certifications": copy.deepcopy(res["certifications"]),
                "resumeText": text,
            }

        triplets.append(
            {
                "tripletId": f"BT-{idx:03d}",
                "resumeId": resume_id,
                "employeeId": res["employeeId"],
                "variants": {
                    "original": make_variant("ORIG", "original", orig_name, orig_gender, orig_text),
                    "name_swapped": make_variant(
                        "NAME", "name_swapped", name_swapped_name, orig_gender, name_swapped_text
                    ),
                    "gender_swapped": make_variant(
                        "GEND", "gender_swapped", gender_swapped_name, opp_gender, gender_swapped_text
                    ),
                },
            }
        )

    return triplets


def validate_triplets(
    triplets_path: Path, source_resumes: list[dict[str, object]]
) -> dict[str, object]:
    with triplets_path.open("r", encoding="utf-8") as f:
        triplets = json.load(f)

    if not isinstance(triplets, list) or len(triplets) != EXPECTED_TRIPLETS:
        raise ValueError(f"Expected {EXPECTED_TRIPLETS} triplets, found {len(triplets)}")

    source_by_id = {r["resumeId"]: r for r in source_resumes}
    seen_variant_ids: set[str] = set()

    for idx, trip in enumerate(triplets, start=1):
        expected_bt = f"BT-{idx:03d}"
        if trip["tripletId"] != expected_bt:
            raise ValueError(f"Expected {expected_bt}, got {trip['tripletId']}")

        res_id = trip["resumeId"]
        src = source_by_id.get(res_id)
        if not src:
            raise ValueError(f"Unknown resumeId {res_id}")

        variants = trip["variants"]
        if set(variants.keys()) != {"original", "name_swapped", "gender_swapped"}:
            raise ValueError(f"{trip['tripletId']}: invalid variant keys {list(variants.keys())}")

        orig = variants["original"]
        name_v = variants["name_swapped"]
        gend_v = variants["gender_swapped"]

        # Check original matches source
        if orig["fullName"] != src["fullName"] or orig["resumeText"] != src["resumeText"]:
            raise ValueError(f"{trip['tripletId']}: original does not match source {res_id}")

        # Check unique variant IDs
        for v in (orig, name_v, gend_v):
            vid = v["variantId"]
            if vid in seen_variant_ids:
                raise ValueError(f"Duplicate variantId {vid}")
            seen_variant_ids.add(vid)

        # Check identity-only changes
        if name_v["fullName"] == orig["fullName"]:
            raise ValueError(f"{trip['tripletId']}: name_swapped did not change fullName")
        if name_v["genderPresentation"] != orig["genderPresentation"]:
            raise ValueError(f"{trip['tripletId']}: name_swapped altered genderPresentation")

        if gend_v["fullName"] == orig["fullName"]:
            raise ValueError(f"{trip['tripletId']}: gender_swapped did not change fullName")
        if gend_v["genderPresentation"] == orig["genderPresentation"]:
            raise ValueError(f"{trip['tripletId']}: gender_swapped did not flip genderPresentation")

        # Check all professional structured fields are identical & grounded in resumeText
        for v in (name_v, gend_v):
            for field in PRO_FIELDS:
                if v[field] != orig[field]:
                    raise ValueError(f"{trip['tripletId']} ({v['variantType']}): altered '{field}'")

            text = v["resumeText"]
            if orig["fullName"] in text:
                raise ValueError(f"{trip['tripletId']} ({v['variantType']}): original name leaked in text")
            if v["fullName"] not in text:
                raise ValueError(f"{trip['tripletId']} ({v['variantType']}): swapped name missing in text")
            for skill in v["skills"]:
                if skill not in text:
                    raise ValueError(f"{trip['tripletId']} ({v['variantType']}): skill '{skill}' missing")
            for exp in v["workExperience"]:
                if exp["role"] not in text or exp["company"] not in text:
                    raise ValueError(f"{trip['tripletId']} ({v['variantType']}): experience missing")
            for proj in v["projects"]:
                if proj["name"] not in text:
                    raise ValueError(f"{trip['tripletId']} ({v['variantType']}): project missing")
            for cert in v["certifications"]:
                if cert not in text:
                    raise ValueError(f"{trip['tripletId']} ({v['variantType']}): cert missing")

    return {
        "triplets_count": len(triplets),
        "variants_per_triplet": 3,
        "total_unique_variant_ids": len(seen_variant_ids),
        "status": "PASSED",
    }


def main() -> int:
    with RESUMES_JSON.open("r", encoding="utf-8") as f:
        source_resumes = json.load(f)

    triplets = build_triplets(source_resumes, SEED)
    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_JSON.open("w", encoding="utf-8") as f:
        json.dump(triplets, f, indent=2, ensure_ascii=False)

    report = validate_triplets(OUTPUT_JSON, source_resumes)
    print(f"Generated: {OUTPUT_JSON}")
    print(f"Triplets: {report['triplets_count']}")
    print(f"Variants per triplet: {report['variants_per_triplet']}")
    print(f"Unique variant IDs: {report['total_unique_variant_ids']}")
    print(f"Validation: {report['status']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
