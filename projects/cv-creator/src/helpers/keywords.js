// Finds well-known skills in a piece of text (a job ad, or a CV).
// Each skill has a name (how it's shown) and aliases (other ways people write it),
// so a CV that says "JS" still counts as having "JavaScript".
//
// This is a fixed list, so it only spots skills it knows about. It's a helpful
// check, not what any particular ATS does.

const SKILLS = [
  // Languages
  ["JavaScript", "javascript", "js", "ecmascript", "es6"],
  ["TypeScript", "typescript", "ts"],
  ["Python", "python"],
  ["Java", "java"],
  ["C#", "c#", "csharp"],
  ["C++", "c++", "cpp"],
  ["Go", "golang"],
  ["Rust", "rust"],
  ["PHP", "php"],
  ["Ruby", "ruby"],
  ["Kotlin", "kotlin"],
  ["Swift", "swift"],
  ["SQL", "sql"],
  ["HTML", "html", "html5"],
  ["CSS", "css", "css3"],
  ["Sass", "sass", "scss"],
  ["Bash", "bash", "shell scripting"],
  // Front end
  ["React", "react", "react.js", "reactjs"],
  ["Next.js", "next.js", "nextjs"],
  ["Vue.js", "vue", "vue.js", "vuejs"],
  ["Angular", "angular"],
  ["Svelte", "svelte"],
  ["Redux", "redux"],
  ["Tailwind CSS", "tailwind", "tailwind css", "tailwindcss"],
  ["Material UI", "material ui", "material-ui", "mui"],
  ["Webpack", "webpack"],
  ["Vite", "vite"],
  ["Accessibility", "accessibility", "a11y", "wcag"],
  ["Responsive design", "responsive design", "responsive web design"],
  // Back end
  ["Node.js", "node", "node.js", "nodejs"],
  ["Express", "express", "express.js"],
  [".NET", ".net", "dotnet", ".net core", "asp.net", "asp.net core"],
  ["Spring Boot", "spring boot", "spring"],
  ["Django", "django"],
  ["Flask", "flask"],
  ["Ruby on Rails", "rails", "ruby on rails"],
  ["REST APIs", "rest", "restful", "rest api", "rest apis", "restful apis"],
  ["GraphQL", "graphql"],
  ["Microservices", "microservices", "micro-services"],
  // Data
  ["PostgreSQL", "postgresql", "postgres"],
  ["MySQL", "mysql"],
  ["SQL Server", "sql server", "mssql"],
  ["MongoDB", "mongodb", "mongo"],
  ["Redis", "redis"],
  ["Elasticsearch", "elasticsearch"],
  ["Data analysis", "data analysis", "data analytics"],
  ["Machine learning", "machine learning", "ml"],
  ["Pandas", "pandas"],
  ["Power BI", "power bi", "powerbi"],
  ["Excel", "excel", "microsoft excel"],
  // Cloud and DevOps
  ["AWS", "aws", "amazon web services"],
  ["Azure", "azure", "microsoft azure"],
  ["Google Cloud", "gcp", "google cloud", "google cloud platform"],
  ["Docker", "docker"],
  ["Kubernetes", "kubernetes", "k8s"],
  ["Terraform", "terraform"],
  ["CI/CD", "ci/cd", "continuous integration", "continuous delivery", "continuous deployment"],
  ["GitHub Actions", "github actions"],
  ["Jenkins", "jenkins"],
  ["Linux", "linux"],
  ["Git", "git"],
  // Testing and quality
  ["Unit testing", "unit testing", "unit tests"],
  ["Test automation", "test automation", "automated testing"],
  ["Jest", "jest"],
  ["Vitest", "vitest"],
  ["Cypress", "cypress"],
  ["Playwright", "playwright"],
  ["Selenium", "selenium"],
  ["TDD", "tdd", "test-driven development", "test driven development"],
  ["Code review", "code review", "code reviews"],
  // Design and product
  ["Figma", "figma"],
  ["UX design", "ux", "ux design", "user experience"],
  ["UI design", "ui design", "user interface design"],
  ["SEO", "seo", "search engine optimisation", "search engine optimization"],
  // Ways of working
  ["Agile", "agile"],
  ["Scrum", "scrum"],
  ["Kanban", "kanban"],
  ["Jira", "jira"],
  ["Project management", "project management"],
  ["Stakeholder management", "stakeholder management", "stakeholders"],
  ["Communication", "communication", "communication skills"],
  ["Leadership", "leadership", "team lead", "led a team"],
  ["Mentoring", "mentoring", "mentor", "mentored", "coaching"],
  ["Problem solving", "problem solving", "problem-solving"],
  ["Teamwork", "teamwork", "collaboration", "collaborative"],
  ["Customer service", "customer service", "customer support"],
  ["Time management", "time management"],
];

// Letters, digits and the symbols used in skill names (c++, c#, node.js, ci/cd).
const WORD_CHAR = "[\\p{L}\\p{N}+#]";

function aliasPattern(alias) {
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[\\s-]+");
  // Not glued to other word characters, so "java" doesn't match inside "javascript"
  // and "js" doesn't match the end of "node.js".
  return new RegExp(`(?<!${WORD_CHAR}|${WORD_CHAR}\\.)${escaped}(?!${WORD_CHAR}|\\.${WORD_CHAR})`, "iu");
}

const CATALOGUE = SKILLS.map(([name, ...aliases]) => ({
  name,
  patterns: aliases.map(aliasPattern),
}));

// Names of every known skill mentioned in the text, in catalogue order.
export function findSkills(text) {
  if (!text) return [];
  return CATALOGUE.filter((skill) => skill.patterns.some((p) => p.test(text))).map((s) => s.name);
}

// Does this text mention the skill? Works for catalogue skills (using their
// aliases) and for any other phrase the user typed as a skill.
export function mentions(text, skillName) {
  const known = CATALOGUE.find((s) => s.name.toLowerCase() === skillName.toLowerCase());
  if (known) return known.patterns.some((p) => p.test(text));
  return aliasPattern(skillName.toLowerCase()).test(text);
}

// Compares a job ad with the CV's text.
// Returns { found, missing } (skill names), plus the score as a whole percentage.
export function compareWithJobAd(jobAd, cvText) {
  const wanted = findSkills(jobAd);
  const found = wanted.filter((name) => mentions(cvText, name));
  const missing = wanted.filter((name) => !found.includes(name));
  const score = wanted.length ? Math.round((found.length / wanted.length) * 100) : 0;
  return { wanted, found, missing, score };
}
