/**
 * Two short "which one do I need?" questionnaires, as plain data and one pure function.
 *
 * Kept free of React so the rules can be tested: each rule lists the answers it
 * needs, the first rule that matches wins, and the last has no conditions. The
 * recommendations only ever name a plan the catalogue already carries.
 */

export type PickerQuestion = {
  id: string;
  label: string;
  options: { value: string; label: string }[];
};

export type PickerRule = { when: Record<string, string>; result: string };

export type PickerConfig = {
  questions: PickerQuestion[];
  rules: PickerRule[];
};

const YES_NO = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

export function pick(config: PickerConfig, answers: Record<string, string>): string | null {
  if (config.questions.some((question) => !answers[question.id])) return null;
  const rule = config.rules.find((candidate) =>
    Object.entries(candidate.when).every(([id, value]) => answers[id] === value),
  );
  return rule?.result ?? null;
}

export const M365_PICKER: PickerConfig = {
  questions: [
    {
      id: "people",
      label: "How many people will use it?",
      options: [
        { value: "small", label: "Up to 300" },
        { value: "large", label: "More than 300" },
      ],
    },
    { id: "apps", label: "Do people need the installed Word, Excel and PowerPoint apps on their computers?", options: YES_NO },
    { id: "security", label: "Do you need to secure and manage company laptops and phones (device management, advanced threat protection)?", options: YES_NO },
    { id: "sensitive", label: "Do you handle client or regulated data that needs extra protection?", options: YES_NO },
  ],
  rules: [
    { when: { people: "large" }, result: "microsoft-365-e3" },
    { when: { security: "yes" }, result: "microsoft-365-business-premium" },
    { when: { sensitive: "yes" }, result: "microsoft-365-business-premium" },
    { when: { apps: "yes" }, result: "microsoft-365-business-standard" },
    { when: {}, result: "microsoft-365-business-basic" },
  ],
};

export const AUTOCAD_PICKER: PickerConfig = {
  questions: [
    { id: "threed", label: "Do you create or edit 3D models?", options: YES_NO },
    { id: "specialised", label: "Do you need industry toolsets (architecture, mechanical, electrical, map 3D) or the AutoCAD web and mobile apps?", options: YES_NO },
    { id: "automation", label: "Do you use or plan to use custom scripts, LISP or add-ons to automate drawings?", options: YES_NO },
  ],
  rules: [
    { when: { threed: "yes" }, result: "autocad" },
    { when: { specialised: "yes" }, result: "autocad" },
    { when: { automation: "yes" }, result: "autocad" },
    { when: {}, result: "autocad-lt" },
  ],
};
