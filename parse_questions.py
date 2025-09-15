import json
import os
import re

def clean_text(text):
    """Removes leading/trailing whitespace, spurious tabs, and markdown."""
    text = re.sub(r'\[.*?\]', '', text)  # Remove bracketed text like [important]
    text = re.sub(r'#+\s*', '', text)  # Remove markdown headers
    text = re.sub(r'[`*_/]', '', text) # Remove markdown formatting
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def parse_option(option_text):
    """Extracts the option text, removing the leading letter."""
    match = re.match(r'^[A-D]\s*[.]\s*(.*)', option_text.strip(), re.IGNORECASE)
    if match:
        return clean_text(match.group(1))
    return clean_text(option_text)

def parse_answer_from_explanation(explanation, options):
    """Tries to infer the correct answer from the explanation text."""
    # A simple heuristic: check if an option is quoted or mentioned.
    for option in options:
        if f'"{parse_option(option)}"' in explanation or f"'{parse_option(option)}'" in explanation:
            return parse_option(option)
    return "Unknown"


def parse_files(file_paths):
    questions_data = []
    question_id = 1

    for file_path in file_paths:
        if not os.path.exists(file_path):
            print(f"File not found: {file_path}")
            continue

        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
        except Exception as e:
            print(f"Could not read file {file_path}: {e}")
            continue

        # Split content by questions, handling various prefixes
        question_blocks = re.split(r'###\s*(?:\[.*?\]\s*)?Questions?\s*#\s*[\d.]+\s*-', content)[1:]

        for block in question_blocks:
            lines = block.strip().split('\n')

            question_lines = []
            options = []
            answer_text = ""

            # State machine to parse block
            # 0: question, 1: options, 2: answer
            state = 0
            for line in lines:
                line = line.strip()
                if not line:
                    continue

                if re.match(r'^[A-D]\.', line, re.IGNORECASE):
                    state = 1

                if line.lower().startswith('answer:'):
                    state = 2

                if state == 0:
                    question_lines.append(line)
                elif state == 1:
                    if re.match(r'^[A-D]\.', line, re.IGNORECASE):
                         options.append(line)
                elif state == 2:
                    answer_text += " " + line


            question = clean_text(' '.join(question_lines))
            options = [opt for opt in options if opt][:4] # Take first 4 valid options

            answer = "Unknown"
            answer_match = re.search(r'Answer:\s*([A-D])', answer_text, re.IGNORECASE)

            if answer_match:
                answer_letter = answer_match.group(1).upper()
                option_map = {opt[0]: parse_option(opt) for opt in options if opt}
                answer = option_map.get(answer_letter, "Unknown")
            else: # If letter is missing, try to infer
                answer = parse_answer_from_explanation(answer_text, options)


            if question and len(options) == 4 and answer != "Unknown":
                questions_data.append({
                    "id": question_id,
                    "question": question,
                    "options": [parse_option(o) for o in options],
                    "answer": answer
                })
                question_id += 1

    return questions_data

if __name__ == "__main__":
    file_paths = [
        "CCSP Practice Tests/CCSP Practice Test 2.md",
        "CCSP Practice Tests/CCSP Practice Test 3.md",
        "CCSP Practice Tests/Practice Test 1.md",
        "Domain 1 - Cloud Security/Domain 1 Important Questions 1.md",
        "Domain 1 - Cloud Security/Domain 1 Important Questions 2.md",
        "Domain 1 - Cloud Security/Domain 1 Important Questions 3.md",
        "Domain 2 - Cloud Data Security/Domain 2 Important Questions  1.md",
        "Domain 2 - Cloud Data Security/Domain 2 Important Questions 2.md",
        "Domain 2 - Cloud Data Security/Domain 2 Important Questions 3.md",
        "Domain 2 - Cloud Data Security/Domain_2_Important_Questions.md",
        "Domain 3 - Cloud Platform and Infrastructure Security/Domain 3 Important Questions 1.md",
        "Domain 3 - Cloud Platform and Infrastructure Security/Domain 3 Important Questions 2.md",
        "Domain 3 - Cloud Platform and Infrastructure Security/Domain 3 Important Questions 3.md",
        "Domain 4 - Cloud Applications Security/Domain 4 Important Questions 1.md",
        "Domain 4 - Cloud Applications Security/Domain 4 Important Questions 2.md",
        "Domain 4 - Cloud Applications Security/Domain 4 Important Questions 3.md",
        "Domain 4 - Cloud Applications Security/Domain 4 Questions & Use Cases.md",
        "Domain 5 - Operations Domain/Domain 5 Important Questions 1.md",
        "Domain 5 - Operations Domain/Domain 5 Important Questions 2.md",
        "Domain 5 - Operations Domain/Domain 5 Important Questions 3.md",
        "Domain 6 - Legal, Risk and Compliance/Domain 6 Important Questions 1.md",
        "Domain 6 - Legal, Risk and Compliance/Domain 6 Important Questions 2.md",
        "Domain 6 - Legal, Risk and Compliance/Domain 6 Important Questions 3.md",
        "Domain 6 - Legal, Risk and Compliance/Question 3 copy.md",
        "Certification/Domain1.md",
    ]

    all_questions = parse_files(file_paths)

    with open('questions.json', 'w') as f:
        json.dump(all_questions, f, indent=2)

    print(f"Successfully generated questions.json with {len(all_questions)} questions.")
