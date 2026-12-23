// Starter dataset for the MVP dropdowns. Swap for the full prototype list (326 universities / 95 departments) when available.
export const SCHOOLS = [
  "University of Lagos", "University of Ibadan", "Obafemi Awolowo University", "University of Nigeria, Nsukka",
  "Ahmadu Bello University", "University of Benin", "University of Port Harcourt", "Federal University of Technology, Akure",
  "Federal University of Technology, Owerri", "Federal University of Technology, Minna", "University of Ilorin",
  "Nnamdi Azikiwe University", "Rivers State University", "Niger Delta University", "Delta State University",
  "University of Uyo", "University of Calabar", "University of Jos", "Bayero University Kano", "University of Abuja",
  "Lagos State University", "Covenant University", "Babcock University", "Landmark University", "Afe Babalola University",
  "Bells University of Technology", "Redeemer's University", "Nile University of Nigeria", "Other",
];
export const DEPARTMENTS = [
  "Accounting", "Banking and Finance", "Business Administration", "Economics", "Marketing", "Public Administration",
  "Mass Communication", "Political Science", "Sociology", "Psychology", "Law", "English Language", "History",
  "Computer Science", "Information Technology", "Software Engineering", "Cybersecurity", "Mathematics", "Statistics",
  "Physics", "Chemistry", "Biochemistry", "Microbiology", "Biology", "Geology", "Agricultural Economics", "Agricultural Science",
  "Civil Engineering", "Electrical Engineering", "Mechanical Engineering", "Chemical Engineering", "Petroleum Engineering",
  "Architecture", "Estate Management", "Nursing Science", "Public Health", "Medical Laboratory Science", "Pharmacy",
  "Education (Science)", "Education (Arts)", "Library and Information Science", "Other",
];
export const SECTIONS = [
  { key: "proposal", label: "Proposal" },
  { key: "ch1", label: "Chapter 1: Introduction" },
  { key: "ch2", label: "Chapter 2: Literature Review" },
  { key: "ch3", label: "Chapter 3: Methodology" },
  { key: "ch4", label: "Chapter 4: Results and Discussion" },
  { key: "ch5", label: "Chapter 5: Summary, Conclusion, Recommendations" },
] as const;
export type SectionKey = (typeof SECTIONS)[number]["key"];
