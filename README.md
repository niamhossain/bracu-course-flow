# BRACU Course Flow & Prerequisite Planner

An interactive web application designed to help BRAC University Computer Science and Engineering (CSE) students visualize their degree curriculum, track completed courses, and plan future semesters while automatically enforcing prerequisite and General Education (GenEd) stream constraints.

## Overview

Navigating university course prerequisites, thesis sequences, and GenEd stream requirements can be complex. This application provides an intuitive, visual flowchart interface that dynamically locks or unlocks courses based on your academic progress, ensuring valid course selection at every step.

## Key Features

- **Dynamic Prerequisite Enforcement:** Automatically validates sequential locks across core courses and thesis tracks (including Pre-Thesis 1, Pre-Thesis 2, CSE-400, and CSE400-deff).
- **Interactive GenEd Stream Management:** Keeps compulsory courses intact while organizing selectable courses into an interactive dropdown within GenEd cards. Enforces stream limits, minimum course thresholds (11 courses), and the 2-elective rule across Streams 2–5 and non-CSE electives.
- **Real-Time Eligibility Feedback:** Visually indicates locked courses with disabled click states and custom cursor indicators (`not-allowed`) to prevent invalid selections.
- **Theme Support:** Built with clean, responsive UI components supporting light and emerald themes.

## Tech Stack

- **Frontend:** React 19, Vite
- **Styling:** Tailwind CSS v4, DaisyUI v5
- **Deployment:** GitHub Pages via GitHub Actions

## Local Setup & Installation

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/niamhossain/](https://github.com/niamhossain/)<your-repo-name>.git
   cd <your-repo-name>