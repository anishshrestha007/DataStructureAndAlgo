// All CV data lives in one place and only changes through these actions.
// Every case returns a NEW object instead of changing `state`, because React
// only re-renders when it gets a different object back.

export const emptyCv = {
  personalInformation: {
    firstName: "",
    lastName: "",
    title: "",
    address: "",
    phone: "",
    email: "",
    description: "",
    photo: "",
    github: "",
    linkedin: "",
  },
  experienceList: [],
  educationList: [],
  skills: [],
  // "classic" = two columns with a sidebar; "single" = one column, easiest for ATS software to read
  layout: "classic",
};

export const MAX_SKILLS = 30;

const LISTS = { experience: "experienceList", education: "educationList" };

export default function reducer(state, action) {
  switch (action.type) {
    case "personal/update":
      return {
        ...state,
        personalInformation: { ...state.personalInformation, [action.field]: action.value },
      };

    case "list/add": {
      const key = LISTS[action.list];
      return { ...state, [key]: [...state[key], action.item] };
    }

    case "list/update": {
      const key = LISTS[action.list];
      return {
        ...state,
        [key]: state[key].map((item) => (item.id === action.item.id ? action.item : item)),
      };
    }

    case "list/remove": {
      const key = LISTS[action.list];
      return { ...state, [key]: state[key].filter((item) => item.id !== action.id) };
    }

    case "skills/add": {
      // Ignore blanks and duplicates (case-insensitive), and keep to the limit.
      const skill = action.skill.trim().replace(/s+/g, " ");
      const exists = state.skills.some((s) => s.toLowerCase() === skill.toLowerCase());
      if (!skill || exists || state.skills.length >= MAX_SKILLS) return state;
      return { ...state, skills: [...state.skills, skill] };
    }

    case "skills/remove":
      return { ...state, skills: state.skills.filter((s) => s !== action.skill) };

    case "layout/set":
      return { ...state, layout: action.layout === "single" ? "single" : "classic" };

    case "reset":
      return action.data;

    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

// ---------- Saving the draft ----------

const STORAGE_KEY = "cv-creator:draft";

export function loadDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.personalInformation) {
      // Drafts saved by older versions have no skills or layout yet, so fill in defaults.
      return {
        ...emptyCv,
        ...saved,
        personalInformation: { ...emptyCv.personalInformation, ...saved.personalInformation },
        skills: Array.isArray(saved.skills) ? saved.skills.filter((s) => typeof s === "string") : [],
        layout: saved.layout === "single" ? "single" : "classic",
      };
    }
  } catch (e) {
    /* ignore broken or blocked storage */
  }
  return emptyCv;
}

// Returns false when the browser refused to save (private mode, storage full).
export function saveDraft(cv) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cv));
    return true;
  } catch (e) {
    return false;
  }
}

export function hasContent(cv) {
  const p = cv.personalInformation;
  return Boolean(
    p.firstName || p.lastName || p.email || cv.experienceList.length || cv.educationList.length || cv.skills.length
  );
}

let counter = 0;
export function newId() {
  counter += 1;
  return `${Date.now().toString(36)}-${counter}`;
}
