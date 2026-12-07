# BRAC CourseFlow

An interactive degree planner and prerequisite visualizer built for **BRAC University** **CSE** and **CS** students (`ENG091 + MAT092` combination). Plan your semesters, validate Hard and Soft Prerequisites in real time, configure GenEd streams and CS electives, calculate your CGPA, and export a print-ready degree roadmap.

<img width="800" height="430" alt="brac-courseflow" src="https://github.com/user-attachments/assets/9b007583-2edb-48c5-af4c-4708bf8edc15" />


## Key Features

- **CSE & CS Program Switcher:** Toggle seamlessly between the **12-semester CSE** curriculum and the **11-semester CS** curriculum from the top navigation bar, with separate `localStorage` persistence for each program.
- **Interactive Prerequisite Graph & Inspector:** Hover or tap any course card to highlight its **Hard Prerequisites (HP)**, **Soft Prerequisites (SP)**, and downstream **Unlocked Courses**. Downstream courses automatically lock until required HPs are passed.
- **Smart GenEd Stream Selector:** Choose courses directly inside the 5 GenEd slots across Streams 2–5 or add custom Outside-CSE electives, automatically enforcing stream caps and minimum stream requirements.
- **CS Elective Planner (7 Slots):** Configure `ELECTIVE-1` through `ELECTIVE-7` in the CS track with active CSE electives at the top, unselectable inactive courses listed at the bottom, dynamic HP/SP prerequisite enforcement, the "at least 1 CSE elective" rule, and a department + custom course input for Outside-CSE electives.
- **Live CGPA Calculator & Planner:** Track earned credits, degree completion percentage, and current CGPA on a 4.00 scale, or run target-CGPA and "What-If" grade projections across remaining semesters.
- **Catalog-Wide Search & Filters:** Filter by *All Courses*, *Available Next*, *Completed*, or *Locked*, and search across course codes, titles, GenEd stream options, and CS electives.
- **Data Persistence, Global Reset & PDF Export:** Automatically saves progress locally in the browser, includes a top-bar **Reset** button with confirmation dialog to clear saved data, and exports a clean light-theme layout via **Save as PDF**.

## Tech Stack

- **Frontend:** React 19, Vite
- **Styling:** Tailwind CSS v4, DaisyUI v5 (`cflow-dark` & `cflow-light` themes)
- **Typography:** Plus Jakarta Sans & JetBrains Mono (`@fontsource-variable`)
- **Deployment:** GitHub Pages / Static Hosting

## Project Structure

```text
bracu-course-flow/
├── public/
│   └── logo.png
├── src/
│   ├── components/
│   │   ├── courseflow/
│   │   │   ├── CgpaPlanner.jsx
│   │   │   ├── CourseCard.jsx
│   │   │   ├── FilterControls.jsx
│   │   │   ├── GradePicker.jsx
│   │   │   ├── InspectorBar.jsx
│   │   │   ├── SemesterRow.jsx
│   │   │   └── StatsHeader.jsx
│   │   ├── Cse.jsx
│   │   ├── FallingDots.jsx
│   │   ├── Footer.jsx
│   │   ├── Icons.jsx
│   │   └── Navbar.jsx
│   ├── data/
│   │   ├── csData.js
│   │   └── cseData.js
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
└── package.json
```

## Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/niamhossain/bracu-course-flow.git
   cd bracu-course-flow
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Build for production**
   ```bash
   npm run build
   ```

## Author & Acknowledgments

- **Created & Developed by:** **MD. Niam Hossain** ([@niamhossain](https://github.com/niamhossain)) — architecture, curriculum data modeling, state management, prerequisite & stream validation rules, and deployment.
- **AI Assistance Disclosure:**
  - **Google Gemini** assisted with application logic, prerequisite/elective validation algorithms, and curriculum data structuring.
  - **Anthropic Claude** assisted with UI/UX layout refinements, theme styling, and visual polish.

## Disclaimer

This is an unofficial student-built planning tool. Always verify course offerings, prerequisites, and graduation requirements with your BRAC University academic advisor and official USIS/Connect records.

## License

This project is open source and available under the terms of the [LICENSE](./LICENSE) file.
